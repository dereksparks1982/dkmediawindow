#!/usr/bin/env python3
"""Targeted, pinned player-only update. Never updates the library or launcher."""
import difflib
import fcntl
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile
import urllib.request

BASE="6cf68477907d6fda1a34b75e81c1a733af5acffb"
TARGET="acffeafccecde3d61629372fca7b8d1bd1b9376e"
URL="https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/"
FILES={
 "docs/player.js": (
  "5fe2322d8c0b174e1b571c876f848fd01a93ca6b",
  "9fd8ef986bb173f461844e33d79a9ab3f28b8499",
  ("67879e40de69d46044a761bb05e381d849cd1822",)),
 "docs/player-smoked-glass.css": (
  "c73ddf596d14d652439131cd6aed06fc4e21e59e",
  "02b8661623b7065dec7ebbe98d88314559080236",
  ("ab3fde407fda344b363ce6b34ea3dde784d13d06",))
}

def blob(data):
    return hashlib.sha1(("blob %d\0" % len(data)).encode()+data).hexdigest()

def fetch(revision, name, expected):
    with urllib.request.urlopen(URL+revision+"/"+name, timeout=60) as response:
        data=response.read(8*1024*1024+1)
    if len(data)>8*1024*1024 or blob(data)!=expected:
        raise RuntimeError("Download integrity failure: "+name)
    return data

def install(source, dest):
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        path=Path(tmp.name)
    try:
        shutil.copy2(source,path)
        os.replace(path,dest)
    finally:
        path.unlink(missing_ok=True)

def main():
    app=Path(os.environ.get("DK_KINEHALL_DIR",str(Path.home()/"DKLab/Projects/DK Media Window"))).resolve(strict=True)
    launcher=app/"DK Kinehall"
    if not launcher.is_file() or not os.access(launcher,os.X_OK):
        raise RuntimeError("Existing executable not found")
    manifest=json.loads((app/"runtime-overrides.json").read_text())
    if manifest.get("schema")!=1 or not set(FILES)<=set(manifest.get("files",[])):
        raise RuntimeError("Existing runtime does not expose the two required overrides; unchanged")
    with (app/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        with tempfile.TemporaryDirectory(prefix="dk-player-patch-") as tmp:
            stage=Path(tmp)
            changed=[]
            original={}
            for name,(old,new,intermediate) in FILES.items():
                local=app/name
                if not local.is_file() or local.is_symlink() or local.resolve()!=local:
                    raise RuntimeError("Unexpected local path: "+name)
                current=local.read_bytes()
                original[name]=blob(current)
                if original[name]==new:
                    continue
                target=fetch(TARGET,name,new)
                dst=stage/name
                dst.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(local,dst)
                if original[name] in (old,*intermediate):
                    dst.write_bytes(target)
                else:
                    before=fetch(BASE,name,old)
                    diff=b"".join(difflib.diff_bytes(
                        difflib.unified_diff,before.splitlines(keepends=True),
                        target.splitlines(keepends=True),
                        fromfile=("a/"+name).encode(),tofile=("b/"+name).encode()))
                    subprocess.run(["git","apply","--check","-"],input=diff,cwd=stage,check=True)
                    subprocess.run(["git","apply","-"],input=diff,cwd=stage,check=True)
                changed.append(name)
            if not changed:
                print("Player update already installed.")
                return
            stop=runpy.run_path(str(app/"maintenance/accept_local_standalone.py"))["stop"]
            archive=Path.home()/"DKLab/Archives/DK Media Window"
            archive.mkdir(parents=True,exist_ok=True)
            backup=Path(tempfile.mkdtemp(prefix="player-rollback-",dir=archive))
            for name in changed:
                if blob((app/name).read_bytes())!=original[name]:
                    raise RuntimeError("Local file changed during staging: "+name)
                dst=backup/name
                dst.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(app/name,dst)
            print("Rollback:",backup,flush=True)
            stop(app)
            installed=[]
            try:
                for name in changed:
                    if blob((app/name).read_bytes())!=original[name]:
                        raise RuntimeError("Local file changed before installation: "+name)
                    install(stage/name,app/name)
                    installed.append(name)
                subprocess.Popen([str(launcher),"--class=org.dksoftworks.dkmediawindow"],
                    cwd=app,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},
                    stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                    start_new_session=True)
            except BaseException:
                for name in reversed(installed):
                    install(backup/name,app/name)
                raise
            print("Player-only update installed and launch requested:",TARGET)
            print("Changed:",", ".join(changed))
            print("Home screen, library, launcher and runtime archive not modified.")

if __name__=="__main__":
    main()
