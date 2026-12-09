#!/usr/bin/env python3
"""Pinned server power-light visibility and button contrast correction."""
import difflib
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile
import urllib.request

BASE="ec18a63a20f900685f87ff54a8cc4add025edc05"
TARGET="e48491be13851660283c31bfc40a6da610f12580"
URL="https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/"
PATCHES={
 "docs/experimental.js":("867b809fd606f719f1d1003d0edbd4ceafc7c43b","2f9a1bfb8ed4bde8666382f8e78847e98cc2c87b"),
 "docs/metro-sidebar.js":("06211c4a2b59b335ff9939e9c8d0e5a8a63a513f","3d87082e208fc60902466b5ef18096b755115530"),
 "docs/experimental.css":("e553be45691dfb788f5ccab09440e038e035f5fc","874e8f356a617e4fdb56fe30dcc6d209b0a77e4b"),
 "docs/metro-sidebar.css":("3b5e99ac9d62d204b84e8074f7d5183aa49a2e42","7ea9f9acb08ea1df752f4a62b66d9c1093cffb66")
}
ASSETS={}
MANIFEST="runtime-overrides.json"
def blob(data):
    return hashlib.sha1(("blob %d\0"%len(data)).encode()+data).hexdigest()
def fetch(ref,name,expected):
    with urllib.request.urlopen(URL+ref+"/"+name,timeout=60) as r:
        data=r.read(8*1024*1024+1)
    if len(data)>8*1024*1024 or blob(data)!=expected:
        raise RuntimeError("Integrity failure: "+name)
    return data
def local_bytes(app,name):
    p=app/name
    if p.resolve()!=p or p.is_symlink():
        raise RuntimeError("Unsafe local path: "+name)
    if not p.exists(): return None
    if not p.is_file(): raise RuntimeError("Not a regular file: "+name)
    return p.read_bytes()
def atomic(source,dest):
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as tmp:
        temp=Path(tmp.name)
    try:
        shutil.copy2(source,temp)
        os.replace(temp,dest)
    finally:
        temp.unlink(missing_ok=True)
def launch(app):
    subprocess.Popen([str(app/"DK Kinehall"),"--class=org.dksoftworks.dkmediawindow"],
        cwd=app,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},
        stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
        start_new_session=True)
def main():
    app=Path(os.environ.get("DK_KINEHALL_DIR",str(Path.home()/"DKLab/Projects/DK Media Window"))).resolve(strict=True)
    if not os.access(app/"DK Kinehall",os.X_OK): raise RuntimeError("Existing programme not found")
    with (app/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        raw=local_bytes(app,MANIFEST)
        m=json.loads(raw)
        files=m.get("files")
        if m.get("schema")!=1 or not isinstance(files,list) or any(
            not isinstance(x,str) or not re.fullmatch(r"(?:docs|desktop)/[A-Za-z0-9_. /-]+",x)
            or any(p in ("",".","..") for p in x.split("/")) for x in files
        ) or len(set(files))!=len(files):
            raise RuntimeError("Incompatible local override manifest; no changes made")
        with tempfile.TemporaryDirectory(prefix="dk-server-light-update-") as tmp:
            stage=Path(tmp)
            originals={}
            def prepare(name,data):
                current=local_bytes(app,name)
                if current==data:return
                originals[name]=current
                dst=stage/name
                dst.parent.mkdir(parents=True,exist_ok=True)
                if current is not None:shutil.copy2(app/name,dst)
                dst.write_bytes(data)
            for name,(old,new) in PATCHES.items():
                current=local_bytes(app,name)
                if current is None:raise RuntimeError("Existing source missing: "+name)
                if blob(current)==new:continue
                print("Checking "+name,flush=True)
                target=fetch(TARGET,name,new)
                if blob(current)==old:
                    prepare(name,target)
                else:
                    before=fetch(BASE,name,old)
                    dst=stage/name
                    dst.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copy2(app/name,dst)
                    diff=b"".join(difflib.diff_bytes(difflib.unified_diff,
                        before.splitlines(keepends=True),target.splitlines(keepends=True),
                        fromfile=("a/"+name).encode(),tofile=("b/"+name).encode()))
                    subprocess.run(["git","apply","--check","-"],input=diff,cwd=stage,check=True)
                    subprocess.run(["git","apply","-"],input=diff,cwd=stage,check=True)
                    originals[name]=current
            for name,sha in ASSETS.items():
                current=local_bytes(app,name)
                if current is not None and blob(current)!=sha:
                    raise RuntimeError("Different existing artwork: "+name)
                if current is None:prepare(name,fetch(TARGET,name,sha))
            for name in PATCHES:
                if name not in files:files.append(name)
            for name in files:
                if name not in originals and local_bytes(app,name) is None:
                    raise RuntimeError("Existing override missing: "+name)
            if json.loads(raw)!=m:
                prepare(MANIFEST,(json.dumps(m,indent=2)+"\n").encode())
            if not originals:
                print("Server light update already installed.")
                return
            stop=runpy.run_path(str(app/"maintenance/accept_local_standalone.py"))["stop"]
            archive=Path.home()/"DKLab/Archives/DK Media Window"
            archive.mkdir(parents=True,exist_ok=True)
            backup=Path(tempfile.mkdtemp(prefix="server-light-rollback-",dir=archive))
            created=[]
            for name,current in originals.items():
                if local_bytes(app,name)!=current:raise RuntimeError("Concurrent modification: "+name)
                if current is None:created.append(name)
                else:
                    dst=backup/"files"/name
                    dst.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copy2(app/name,dst)
            (backup/"rollback.json").write_text(json.dumps({"created":created,"files":[n for n in originals if n not in created]},indent=2)+"\n")
            print("Rollback:",backup,flush=True)
            stop(app)
            installed=[]
            try:
                for name,current in originals.items():
                    if local_bytes(app,name)!=current:raise RuntimeError("Concurrent modification: "+name)
                    atomic(stage/name,app/name)
                    installed.append(name)
                launch(app)
            except BaseException:
                for name in reversed(installed):
                    if name in created:(app/name).unlink(missing_ok=True)
                    else:atomic(backup/"files"/name,app/name)
                raise
            print("Server light update installed; launch requested.")
            print("Changed:",", ".join(installed))
            print("No runtime archive, launcher, home layout or profile data replaced.")
if __name__=="__main__":main()
