#!/usr/bin/env python3
"""Stage the complete pinned ACE-Step source offline; never install or execute it."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import subprocess
import tarfile
import tempfile

PIN = "ca1e85fe9430179831e6bc6be790c332190a3866"
TREE = "26db7af2913e7cc4fcfab7a1e020a8e08e5185a6"
COUNT = 1222

def git(source, *args):
    return subprocess.check_output(["git", "-C", str(source), *args])

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    source = args.source.resolve(strict=True)
    dest = args.destination.expanduser().resolve()
    if dest.exists() or dest == source or source in dest.parents:
        raise SystemExit("Choose a new destination outside the upstream checkout")
    receipt = dest.with_name(dest.name + ".source-receipt.json")
    if receipt.exists():
        raise SystemExit("Source receipt already exists")
    if git(source, "rev-parse", "HEAD").decode().strip() != PIN:
        raise SystemExit("Unexpected ACE-Step commit")
    if git(source, "rev-parse", PIN + "^{tree}").decode().strip() != TREE:
        raise SystemExit("Unexpected ACE-Step source tree")
    entries = git(source, "ls-tree", "-r", "-z", PIN).split(b"\0")
    expected = {}
    for row in entries:
        if not row:
            continue
        info, name = row.split(b"\t", 1)
        mode, kind, sha = info.decode().split()
        rel = name.decode("utf-8")
        p = PurePosixPath(rel)
        if kind != "blob" or mode not in ("100644", "100755") or p.is_absolute() or ".." in p.parts or ".git" in p.parts:
            raise SystemExit("Unexpected upstream entry: " + rel)
        expected[rel] = (mode, sha)
    if len(expected) != COUNT:
        raise SystemExit("Incomplete upstream source inventory")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".dk-ace-source-", dir=dest.parent) as temp:
        stage = Path(temp) / "source"
        stage.mkdir()
        # Copy each immutable Git object, not working-tree files or a filtered
        # git archive (export-ignore could omit part of the upstream tree).
        inventory = {}
        for rel, (mode, sha) in expected.items():
            data = git(source, "cat-file", "blob", sha)
            actual = hashlib.sha1(("blob %d\0" % len(data)).encode() + data).hexdigest()
            if actual != sha:
                raise SystemExit("Git blob integrity failure: " + rel)
            out = stage / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(data)
            out.chmod(int(mode[-3:], 8))
            inventory[rel] = hashlib.sha256(data).hexdigest()
        for rel in ("LICENSE", "pyproject.toml", "uv.lock", "acestep/api_server.py"):
            if rel not in inventory:
                raise SystemExit("Missing upstream component: " + rel)
        canonical = json.dumps(inventory, sort_keys=True, separators=(",", ":")).encode()
        result = {"source": "https://github.com/ACE-Music/ACE-Step-1.5",
                  "commit": PIN, "tree": TREE, "files": len(inventory),
                  "inventorySha256": hashlib.sha256(canonical).hexdigest(),
                  "sha256": inventory, "runtimeReady": False}
        stage.rename(dest)
        try:
            with receipt.open("x", encoding="utf-8") as out:
                json.dump(result, out, indent=2, sort_keys=True)
                out.write("\n")
        except BaseException:
            shutil.rmtree(dest)
            raise
    print("ACE-Step complete source staged:", dest, "files:", COUNT)
    print("Receipt:", receipt, "(source only; models and runtime not installed)")

if __name__ == "__main__":
    main()
