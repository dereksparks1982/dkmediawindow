#!/usr/bin/env python3
"""Finalise a genuinely qualified and separately rights-reviewed payload.
No generation checks or legal decisions are fabricated by this tool.
"""
import argparse
import json
import os
import platform
from pathlib import Path
import re
import shutil
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"maintenance"))
from ai_music_runtime import verify, digest, PIN, TRANSPORT

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("payload","qualification_directory","redistribution_review"):
        p.add_argument(name,type=Path)
    a=p.parse_args()
    root=a.payload.resolve(strict=True)
    evidence=a.qualification_directory.resolve(strict=True)
    rights_path=a.redistribution_review.resolve(strict=True)
    if evidence.is_relative_to(root) or rights_path.is_relative_to(root):
        raise RuntimeError("Independent qualification and review records required")
    paths=[root/"qualification.json",root/"redistribution.json",root/"READY.json"]
    if any(x.exists() or x.is_symlink() for x in paths):
        raise RuntimeError("Refusing to overwrite existing readiness records")
    identity=verify(root,ready=False)
    qualification=json.loads((evidence/"qualification.json").read_text())
    rights=json.loads(rights_path.read_text())
    if (qualification.get("inventorySha256")!=identity or qualification.get("transport")!=TRANSPORT
            or qualification.get("networkIsolated") is not True or qualification.get("relocationVerified") is not True
            or qualification.get("releaseQualification") is not True or qualification.get("decoder")!="DK bundled FFmpeg"
            or qualification.get("failures")):
        raise RuntimeError("Packaged qualification is missing or belongs to a different payload")
    for mode in ("instrumental","custom","automatic"):
        row=qualification.get("tests",{}).get(mode,{})
        recording=evidence/("generated-"+mode+".wav")
        if row.get("songGenerated") is not True or row.get("decoded") is not True or not recording.is_file() or digest(recording)!=row.get("audioSha256"):
            raise RuntimeError("Missing verified recording evidence: "+mode)
    if rights.get("inventorySha256")!=identity or rights.get("redistributionApproved") is not True or not str(rights.get("reviewReference","")).strip():
        raise RuntimeError("Independent redistribution approval does not match this payload")
    manifest={"schema":2,"sourceCommit":PIN,"transport":TRANSPORT,"runtimeReady":True,
              "redistributionApproved":True,"offlineGenerationVerified":True,"platform":"linux",
              "arch":{"x86_64":"x64","aarch64":"arm64"}.get(platform.machine(),platform.machine()),"inventorySha256":identity}
    created=[]
    try:
        for path,record in zip(paths,(qualification,rights,manifest)):
            with path.open("x",encoding="utf-8") as f:
                created.append(path)
                json.dump(record,f,indent=2,sort_keys=True);f.write("\n")
                f.flush();os.fsync(f.fileno())
        verify(root)
    except BaseException:
        for path in reversed(created):
            path.unlink(missing_ok=True)
        raise
    print("Qualified integrated payload sealed; normal DK application packaging still required.",flush=True)

if __name__=="__main__":
    main()
