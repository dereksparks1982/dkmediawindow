#!/usr/bin/env python3
"""One-pixel volume endpoint correction only. No runtime or UI replacement."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile

NAME="docs/player-smoked-glass.css"
OLD="cb557ba89c61c188bda403f2889b37d3e2846470"
NEW="59c44eedcc4922c5eb344cb197d8c117e45bbca8"
def blob(data):
    return hashlib.sha1(("blob %d\0"%len(data)).encode()+data).hexdigest()
def atomic(dest,data,mode):
    with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as f:
        p=Path(f.name)
    try:
        p.write_bytes(data)
        p.chmod(mode & 0o777)
        os.replace(p,dest)
    finally:
        p.unlink(missing_ok=True)
def main():
    app=Path(os.environ.get("DK_KINEHALL_DIR",str(Path.home()/"DKLab/Projects/DK Media Window"))).resolve(strict=True)
    launcher=app/"DK Kinehall"
    target=app/NAME
    if not launcher.is_file() or not os.access(launcher,os.X_OK):
        raise RuntimeError("Existing programme not found")
    if not target.is_file() or target.resolve()!=target:
        raise RuntimeError("Unexpected player stylesheet path")
    with (app/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        manifest=json.loads((app/"runtime-overrides.json").read_text())
        if manifest.get("schema")!=1 or NAME not in manifest.get("files",[]):
            raise RuntimeError("Player override unavailable; no changes made")
        before=target.read_bytes()
        if blob(before)==NEW:
            print("Volume alignment correction already installed.")
            return
        if blob(before)!=OLD:
            raise RuntimeError("Different local stylesheet; no changes made. Do not run a full updater.")
        anchor=b"--dk-volume-end-extension:3px;"
        if before.count(anchor)!=1:raise RuntimeError("Unexpected slider rule")
        after=before.replace(anchor,b"--dk-volume-end-extension:2px;")
        if blob(after)!=NEW:raise RuntimeError("Target integrity check failed")
        stop=runpy.run_path(str(app/"maintenance/accept_local_standalone.py"))["stop"]
        archive=Path.home()/"DKLab/Archives/DK Media Window"
        archive.mkdir(parents=True,exist_ok=True)
        backup=Path(tempfile.mkdtemp(prefix="volume-alignment-rollback-",dir=archive))/NAME
        backup.parent.mkdir(parents=True)
        shutil.copy2(target,backup)
        mode=target.stat().st_mode
        print("Rollback:",backup,flush=True)
        stop(app)
        installed=False
        try:
            if target.read_bytes()!=before:raise RuntimeError("Concurrent stylesheet modification")
            atomic(target,after,mode)
            installed=True
            subprocess.Popen([str(launcher),"--class=org.dksoftworks.dkmediawindow"],
                cwd=app,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},
                stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                start_new_session=True)
        except BaseException:
            if installed:atomic(target,before,mode)
            raise
        print("Volume slider shortened by 1 px; restart requested. Only "+NAME+" changed.")
if __name__=="__main__":main()
