#!/usr/bin/env python3
"""Assemble the entire internal ACE-Step payload from verified maintainer inputs.
No user downloads, venv fallback, model substitution, or fabricated readiness.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import sys
import tempfile

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "maintenance"))
from ai_music_runtime import verify, digest

def copy_verified(root, relative, target, expected):
    rel = PurePosixPath(relative)
    if rel.is_absolute() or ".." in rel.parts or not rel.parts:
        raise RuntimeError("Unsafe receipt path")
    source = root / rel
    if source.is_symlink() or source.resolve(strict=True) != source or not source.is_file():
        raise RuntimeError("Unsafe receipt file: " + relative)
    out = target / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, out)
    if digest(out) != expected:
        raise RuntimeError("Receipt hash mismatch: " + relative)

def portable_tree(source, target):
    # Python distributions use internal executable/library aliases. Flatten
    # regular-file aliases, never copy host links or recurse through dir links.
    for p in source.rglob("*"):
        dest = target / p.relative_to(source)
        if p.is_symlink():
            actual = p.resolve(strict=True)
            if not actual.is_relative_to(source) or not actual.is_file():
                raise RuntimeError("External or directory interpreter link: " + str(p))
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(actual, dest)
        elif p.is_dir():
            dest.mkdir(parents=True, exist_ok=True)
        elif p.is_file():
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, dest)
        else:
            raise RuntimeError("Unexpected interpreter object: " + str(p))

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ("source", "source_receipt", "model_inventory", "python", "sandbox_bin", "native_libs", "notices", "output"):
        p.add_argument(arg, type=Path)
    p.add_argument("--dependency-evidence",type=Path,required=True)
    p.add_argument("--dependency-freeze",type=Path,required=True)
    a = p.parse_args()
    source = a.source.resolve(strict=True)
    interpreter = a.python.resolve(strict=True)
    if (interpreter / "pyvenv.cfg").exists():
        raise RuntimeError("Supply complete portable Python with installed locked dependencies, not a host venv")
    dest = a.output.resolve()
    if dest.exists() or dest.is_relative_to(source) or dest.is_relative_to(interpreter):
        raise RuntimeError("Choose a new payload directory outside source/interpreter")
    dep = json.loads(a.dependency_evidence.read_text())
    if dep.get("sourceCommit")!="ca1e85fe9430179831e6bc6be790c332190a3866" or dep.get("dependencyLockSha256")!=digest(source/"uv.lock") or dep.get("dependenciesSha256")!=digest(a.dependency_freeze) or dep.get("sandboxSha256")!=digest(a.sandbox_bin):
        raise RuntimeError("Dependency build evidence does not match inputs")
    receipt = json.loads(a.source_receipt.read_text())
    models = json.loads(a.model_inventory.read_text())
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".dk-music-assembly-", dir=dest.parent) as work:
        root = Path(work) / "payload"
        root.mkdir()
        for rel, sha in receipt["sha256"].items():
            copy_verified(source, rel, root/"source", sha)
        for rel, record in models["files"].items():
            copy_verified(source/"checkpoints", rel, root/"source/checkpoints", record["sha256"])
        (root/"source/.cache").mkdir(exist_ok=True)
        (root/"source/gradio_outputs").mkdir(exist_ok=True)
        portable_tree(interpreter, root/"python")
        portable_tree(a.native_libs.resolve(strict=True), root/"lib")
        (root/"bin").mkdir()
        shutil.copy2(a.sandbox_bin.resolve(strict=True), root/"bin/bwrap")
        shutil.copy2(REPO/"studio/ai-music/runtime/bin/dk-ace-step-offline", root/"bin/dk-ace-step-offline")
        (root/"bin/dk-ace-step-offline").chmod(0o755)
        shutil.copy2(REPO/"studio/ai-music/runtime/serve-offline.py", root/"serve-offline.py")
        shutil.copy2(a.source_receipt, root/"source-receipt.json")
        shutil.copy2(a.model_inventory, root/"model-inventory.json")
        shutil.copy2(a.notices, root/"THIRD_PARTY_NOTICES.txt")
        shutil.copy2(a.dependency_evidence,root/"dependency-build-evidence.json")
        shutil.copy2(a.dependency_freeze,root/"python-dependencies.txt")
        identity = verify(root, ready=False)
        root.rename(dest)
    print("Complete payload candidate assembled:", dest, flush=True)
    print("Inventory SHA256:", identity, flush=True)
    print("Not enabled. Run relocated inference qualification and redistribution review.", flush=True)

if __name__ == "__main__":
    main()
