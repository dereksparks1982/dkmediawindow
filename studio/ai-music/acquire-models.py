#!/usr/bin/env python3
"""Maintainer-only exact model acquisition and integrity audit; never a user download."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
from huggingface_hub import HfApi, hf_hub_download, snapshot_download
from safetensors import safe_open

def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream,"sha256").hexdigest()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("source",type=Path)
    p.add_argument("lock",type=Path)
    p.add_argument("report",type=Path)
    a=p.parse_args()
    source=a.source.resolve(strict=True)
    lock=json.loads(a.lock.read_text())
    if lock["schema"]!=1 or lock["redistributionApproved"] is not False:
        raise RuntimeError("Unexpected model review policy")
    dest=source/"checkpoints"
    if dest.is_symlink():
        raise RuntimeError("Unsafe checkpoint directory")
    dest.mkdir(exist_ok=True)
    if any(p.is_symlink() for p in dest.rglob("*")):
        raise RuntimeError("Unexpected checkpoint symlink")
    api=HfApi()
    inventory={}
    licence_evidence=[]
    for item in lock["repositories"]:
        revision=item["revision"]
        if not re.fullmatch("[0-9a-f]{40}",revision):
            raise RuntimeError("Immutable model revision required")
        info=api.model_info(item["repo"],revision=revision,files_metadata=True)
        if info.sha!=revision or info.gated or info.private:
            raise RuntimeError("Model identity or access differs")
        card=info.card_data
        declared=str(card.get("license") or "").strip().lower() if card is not None else ""
        if declared and declared!=item["licence"]:
            raise RuntimeError("Model licence differs from reviewed metadata: "+declared)
        # The reviewed historical model card has no YAML licence field.
        # Accept its exact explicit declaration only for this pinned revision.
        # Never treat missing metadata by itself as permission.
        evidence={"repo":item["repo"],"revision":revision,"metadataLicence":declared or None}
        if not declared:
            legacy=item.get("licenceEvidence",{})
            if legacy.get("path")!="README.md" or legacy.get("line")!="- **License:** [MIT]" or item["licence"]!="mit":
                raise RuntimeError("Model licence metadata absent and no reviewed historical declaration")
            card_path=Path(hf_hub_download(item["repo"],"README.md",revision=revision))
            if legacy["line"] not in card_path.read_text(encoding="utf-8").splitlines():
                raise RuntimeError("Reviewed licence declaration missing from pinned model card")
            evidence.update(source="pinned-card-body",declaration=legacy["line"],sha256=sha256(card_path))
        else:
            evidence.update(source="model-card-metadata")
        licence_evidence.append(evidence)
        print("Verified licence declaration:",evidence["source"],item["repo"],flush=True)
        expected={}
        for file in info.siblings:
            rel=PurePosixPath(file.rfilename)
            if rel.is_absolute() or ".." in rel.parts or ".cache" in rel.parts or any(part.startswith(".git") and part!=".gitattributes" for part in rel.parts):
                raise RuntimeError("Unsafe model repository path")
            if file.size is None:
                raise RuntimeError("Missing remote size: "+str(rel))
            expected[str(rel)]=file
        snapshot_download(item["repo"],revision=revision,local_dir=dest,max_workers=4)
        for rel,entry in sorted(expected.items()):
            path=dest/rel
            if path.is_symlink() or not path.is_file() or path.stat().st_size!=entry.size:
                raise RuntimeError("Model file mismatch: "+rel)
            digest=sha256(path)
            if entry.lfs and digest!=entry.lfs.sha256:
                raise RuntimeError("Model LFS SHA-256 mismatch: "+rel)
            if not entry.lfs and not entry.blob_id:
                raise RuntimeError("Missing immutable remote file identity: "+rel)
            if not entry.lfs and entry.blob_id:
                h=hashlib.sha1()
                h.update(("blob %d\0"%entry.size).encode())
                with path.open("rb") as stream:
                    while block:=stream.read(1024*1024):
                        h.update(block)
                if h.hexdigest()!=entry.blob_id:
                    raise RuntimeError("Model Git blob mismatch: "+rel)
            if path.suffix==".safetensors":
                with safe_open(str(path),framework="pt",device="cpu") as handle:
                    if not list(handle.keys()):
                        raise RuntimeError("Empty weight file: "+rel)
            inventory[rel]={"bytes":entry.size,"sha256":digest}
        for name in item["components"]:
            if not any(rel.startswith(name+"/") and rel.endswith(".safetensors") for rel in expected):
                raise RuntimeError("Missing model tensors: "+name)
            if not (dest/name/"config.json").is_file():
                raise RuntimeError("Missing component config: "+name)
    for path in dest.rglob("*"):
        if path.is_symlink():
            raise RuntimeError("Unexpected symlink in checkpoint tree")
        if path.is_file() and ".cache" not in path.relative_to(dest).parts and str(path.relative_to(dest)) not in inventory:
            raise RuntimeError("Uninventoried model file: "+str(path))
    report={"licenceEvidence":licence_evidence,"sourceCommit":lock["sourceCommit"],"profile":lock["profile"],"repositories":lock["repositories"],"files":inventory,"bytes":sum(x["bytes"] for x in inventory.values()),"modelAcquisitionVerified":True,"redistributionApproved":False,"runtimeReady":False}
    a.report.write_text(json.dumps(report,indent=2,sort_keys=True)+"\n")
    print("Verified model files:",len(inventory),"bytes:",report["bytes"],flush=True)
if __name__=="__main__":
    main()
