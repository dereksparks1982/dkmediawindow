#!/usr/bin/env python3
"""Stage complete immutable candidate source from a maintainer submodule checkout.
No installs or weights acquired. Never run during normal application launch.
"""
import argparse
import hashlib
import json
from pathlib import Path,PurePosixPath
import subprocess
import tempfile

REPO=Path(__file__).resolve().parents[2]
def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args])
def stage(item,checkout,destination):
    if git(checkout,"rev-parse","HEAD").decode().strip()!=item["commit"] or git(checkout,"rev-parse","HEAD^{tree}").decode().strip()!=item["tree"]:
        raise RuntimeError("Incorrect pinned candidate: "+item["name"])
    inventory={}
    rows=git(checkout,"ls-tree","-rz",item["commit"]).split(b"\0")
    for row in rows:
        if not row:continue
        meta,name=row.split(b"\t",1)
        mode,kind,sha=meta.decode().split()
        rel=name.decode("utf-8");p=PurePosixPath(rel)
        if kind!="blob" or mode not in ("100644","100755") or p.is_absolute() or ".." in p.parts or ".git" in p.parts:
            raise RuntimeError("Unsupported source tree member: "+rel)
        data=git(checkout,"cat-file","blob",sha)
        if hashlib.sha1(("blob %d\0"%len(data)).encode()+data).hexdigest()!=sha:
            raise RuntimeError("Source blob mismatch")
        target=destination/p;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);target.chmod(int(mode[-3:],8))
        inventory[rel]=hashlib.sha256(data).hexdigest()
    if len(inventory)!=item["files"] or "LICENSE" not in inventory:
        raise RuntimeError("Incomplete candidate inventory")
    return {"name":item["name"],"repo":item["repo"],"commit":item["commit"],"tree":item["tree"],"files":len(inventory),"sha256":inventory,"runtimeReady":False,"redistributionApproved":False}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("checkout",type=Path)
    p.add_argument("destination",type=Path)
    p.add_argument("candidate",choices=["HeartMuLa","DiffRhythm2","YuE-v1","Demucs","pyloudnorm"])
    a=p.parse_args()
    lock=json.loads((REPO/"studio/upstream-lock.json").read_text())
    item=next(x for x in lock["projects"] if x["name"]==a.candidate)
    src=a.checkout.resolve(strict=True);dest=a.destination.resolve()
    if dest.exists() or dest.is_relative_to(src):
        raise RuntimeError("Choose a new destination outside checkout")
    dest.parent.mkdir(parents=True,exist_ok=True)
    receipt=dest.with_name(dest.name+".source-receipt.json")
    if receipt.exists():raise RuntimeError("Receipt already exists")
    with tempfile.TemporaryDirectory(prefix=".dk-candidate-",dir=dest.parent) as td:
        root=Path(td)/"source";root.mkdir()
        result=stage(item,src,root)
        root.rename(dest)
        with receipt.open("x") as f:json.dump(result,f,indent=2,sort_keys=True);f.write("\n")
    print("Verified complete candidate source:",dest)
if __name__=="__main__":main()
