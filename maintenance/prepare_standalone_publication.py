#!/usr/bin/env python3
"""Prepare the successful local runtime for publication without pushing it.
Review redistribution obligations and clean-machine acceptance before approval.
"""
import hashlib,json,os,shutil,subprocess,sys
from pathlib import Path
def run(*args,**kwargs):
    return subprocess.run([str(x) for x in args],check=True,**kwargs)
def main():
    candidate=Path(sys.argv[1]).expanduser().resolve(strict=True)
    destination=Path(sys.argv[2]).expanduser().resolve()
    if destination.exists(): raise SystemExit("Publication workspace already exists")
    report=json.loads((candidate/"BUILD_REPORT.json").read_text())
    if report.get("missing")!=[]: raise SystemExit("Missing dependencies")
    parts=sorted((candidate/"_internal").glob("runtime.tar.gz.*"))
    if [p.name for p in parts]!=["runtime.tar.gz.%03d"%i for i in range(len(parts))] or len(parts)<2:
        raise SystemExit("Incomplete runtime")
    digest=hashlib.sha256()
    size=0
    for part in parts:
        if part.stat().st_size>100*1024*1024: raise SystemExit("GitHub file limit exceeded")
        size+=part.stat().st_size
        with part.open("rb") as f:
            while chunk:=f.read(1024*1024): digest.update(chunk)
    if report["archive_sha256"]!=digest.hexdigest() or digest.hexdigest().encode() not in (candidate/"DK Kinehall").read_bytes():
        raise SystemExit("Launcher/runtime checksum mismatch")
    print("Verified local runtime:",digest.hexdigest(),flush=True)
    print("Compressed runtime size: %.2f GiB"%(size/1024**3),flush=True)
    if size>1800*1024**2:
        print("WARNING: publication may exceed GitHub's 2 GiB push limit; no push attempted.",flush=True)
    destination.parent.mkdir(parents=True,exist_ok=True)
    run("git","clone","--quiet","--depth","1","--filter=blob:none","--sparse","--branch","main",
        "https://github.com/dereksparks1982/dkmediawindow.git",destination)
    run("git","-C",destination,"sparse-checkout","set","_internal","docs","desktop","maintenance")
    for old in (destination/"_internal").glob("runtime.tar.gz.*"): old.unlink()
    for part in parts: shutil.copy2(part,destination/"_internal"/part.name)
    shutil.copy2(candidate/"DK Kinehall",destination/"DK Kinehall")
    shutil.copytree(candidate/"docs",destination/"docs",dirs_exist_ok=True)
    for name in ("library-host.cjs","codec-host.cjs","dvr-center.cjs"):
        shutil.copy2(candidate/"desktop"/name,destination/"desktop"/name)
    report["distribution_approved"]=False
    report["publication_blockers"]=["Clean supported Linux installation with no previously installed optional engines",
        "Redistribution and corresponding-source review of native libraries, models and artwork"]
    (destination/"BUILD_REPORT.json").write_text(json.dumps(report,indent=2)+"\n")
    # No personal directories or hidden backups enter the Git index.
    run("git","-C",destination,"add","--","DK Kinehall","_internal","docs","desktop","BUILD_REPORT.json")
    run("git","-C",destination,"diff","--cached","--stat","--","DK Kinehall","_internal","BUILD_REPORT.json")
    print("Publication workspace:",destination)
    print("Runtime staged on main in separate clone. No commit or push; review blockers before public distribution.")
if __name__=="__main__": main()
