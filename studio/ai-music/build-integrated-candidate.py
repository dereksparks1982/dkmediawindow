#!/usr/bin/env python3
"""Maintainer-only acquisition and assembly entry point, never run on first launch."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]

def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()

def run(args, **kwargs):
    subprocess.run([str(x) for x in args],check=True,**kwargs)

def acquire_python(work):
    lock=json.loads((HERE/"portable-python-lock.json").read_text())
    if lock["schema"]!=1 or lock["platform"]!="linux-x86_64":
        raise RuntimeError("Unsupported portable CPython lock")
    archive=work/"cpython.tar.gz"
    with urllib.request.urlopen(lock["url"],timeout=120) as response, archive.open("xb") as output:
        remaining=lock["bytes"]
        while block:=response.read(1024*1024):
            remaining-=len(block)
            if remaining<0:
                raise RuntimeError("Portable Python exceeds expected size")
            output.write(block)
    if remaining or sha(archive)!=lock["sha256"]:
        raise RuntimeError("Portable Python archive hash or size mismatch")
    with tarfile.open(archive,"r:gz") as tar:
        for m in tar.getmembers():
            rel=PurePosixPath(m.name)
            if rel.is_absolute() or ".." in rel.parts or not rel.parts or rel.parts[0]!="python" or not (m.isfile() or m.isdir() or m.issym() or m.islnk()):
                raise RuntimeError("Unsafe portable Python archive member")
        tar.extractall(work,filter="data")
    python=(work/"python").resolve(strict=True)
    if not (python/"bin/python3").is_file():
        raise RuntimeError("Incomplete portable CPython archive")
    return python

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("source","receipt","uv","bubblewrap","notices","output","evidence"):
        p.add_argument(name,type=Path)
    a=p.parse_args()
    src=a.source.resolve(strict=True);receipt=a.receipt.resolve(strict=True)
    uv=a.uv.resolve(strict=True);bwrap=a.bubblewrap.resolve(strict=True)
    notices=a.notices.resolve(strict=True);out=a.output.resolve();evidence=a.evidence.resolve()
    if out.exists() or evidence.exists() or out.is_relative_to(src) or evidence.is_relative_to(src):
        p.error("New output and evidence directories outside upstream source required")
    out.parent.mkdir(parents=True,exist_ok=True)
    evidence.mkdir(parents=True)
    phase={"stage":"start","assembled":False,"redistributionApproved":False}
    def checkpoint(stage,**fields):
        phase.update(stage=stage,**fields)
        tmp=evidence/"build-state.tmp";tmp.write_text(json.dumps(phase,indent=2)+"\n");tmp.replace(evidence/"build-state.json")
        print("AI Music build:",stage,flush=True)
    try:
        with tempfile.TemporaryDirectory(prefix=".dk-music-build-",dir=out.parent) as td:
            work=Path(td)
            checkpoint("portable-python")
            portable=acquire_python(work)
            checkpoint("locked-dependencies")
            dep=work/"dependencies"
            run([sys.executable,HERE/"build-portable-dependencies.py",src,receipt,portable,uv,bwrap,dep])
            shutil.copy2(dep/"build-evidence.json",evidence/"dependency-build-evidence.json")
            shutil.copy2(dep/"dependencies.txt",evidence/"python-dependencies.txt")
            # This private interpreter already has the locked Hugging Face
            # client and safetensors dependency set, no second venv.
            checkpoint("verified-model-acquisition")
            model=evidence/"model-inventory.json"
            if (src/"checkpoints").exists():
                raise RuntimeError("Use a fresh verified source checkout, not unreviewed existing checkpoints")
            env={**os.environ,"HF_HOME":str(work/"hf-cache"),"HF_HUB_DISABLE_TELEMETRY":"1","HF_HUB_DISABLE_XET":"1"}
            run([dep/"python/bin/python3",HERE/"acquire-models.py",src,HERE/"model-lock.json",model],env=env)
            checkpoint("payload-assembly")
            run([sys.executable,HERE/"prepare-integrated-runtime.py",src,receipt,model,dep/"python",dep/"bwrap",dep/"lib",notices,out,
                 "--dependency-evidence",dep/"build-evidence.json","--dependency-freeze",dep/"dependencies.txt"])
            sys.path.insert(0,str(REPO/"maintenance"))
            from ai_music_runtime import verify
            identity=verify(out,ready=False)
            shutil.copy2(HERE/"portable-python-lock.json",evidence/"portable-python-lock.json")
            checkpoint("assembled",assembled=True,inventorySha256=identity)
    except BaseException as error:
        checkpoint("failed",failedStage=phase["stage"],error=str(error)[:2000])
        raise
    print("Complete candidate exists; no READY.json until qualification and rights approval.",flush=True)

if __name__=="__main__":
    main()
