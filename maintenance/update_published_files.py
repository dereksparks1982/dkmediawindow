#!/usr/bin/env python3
"""Update existing project from public GitHub main; no login, full ZIP or local build."""
import base64, hashlib, json, os, shutil, stat, subprocess, sys, tempfile, urllib.request, urllib.parse, fcntl, runpy, time
from pathlib import Path, PurePosixPath

root=Path(sys.argv[1]).expanduser().resolve(strict=True)
repo="dereksparks1982/dkmediawindow"
api="https://api.github.com/repos/"+repo
raw="https://raw.githubusercontent.com/"+repo

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"DK-Media-Window-Updater"}),timeout=120)
def metadata(url):
    with get(url) as f: return json.load(f)
def digest(path):
    h=hashlib.sha1()
    h.update(("blob %d\0"%path.stat().st_size).encode())
    with path.open("rb") as f:
        while b:=f.read(1024*1024): h.update(b)
    return h.hexdigest()
def target(rel):
    p=PurePosixPath(rel)
    if p.is_absolute() or not p.parts or any(x in ("..",".git") for x in p.parts): raise RuntimeError("Unsafe path")
    dst=root/rel
    for parent in dst.parents:
        if parent==root: break
        if parent.is_symlink(): raise RuntimeError("Symlink parent: "+str(parent))
    if dst.is_symlink() or (dst.exists() and not dst.is_file()): raise RuntimeError("Unexpected path: "+rel)
    return dst
last_progress=None
def progress(percent, message):
    global last_progress
    percent=max(0,min(100,int(percent)))
    key=(percent,message)
    if key!=last_progress:
        print(f"[{percent:3d}%] {message}",flush=True)
        last_progress=key

def main():
    if not (root/"DK Kinehall").is_file(): raise RuntimeError("Existing programme not found")
    progress(0,"Checking GitHub main")
    head=metadata(api+"/branches/main")["commit"]
    revision=head["sha"]
    tree=metadata(api+"/git/trees/"+head["commit"]["tree"]["sha"]+"?recursive=1")
    if tree.get("truncated"): raise RuntimeError("Incomplete remote inventory")
    files={x["path"]:x for x in tree["tree"] if x["type"]=="blob"}
    if any(x["mode"] not in ("100644","100755") for x in files.values()): raise RuntimeError("Unexpected file mode")
    print("GitHub main:",revision,flush=True)
    with (root/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        with tempfile.TemporaryDirectory(prefix=".dk-update-",dir=root.parent) as td:
            stage=Path(td)/"incoming"; back=Path(td)/"rollback"
            changed=[]; modes=[]
            inventory=list(files.items())
            progress(2,"Comparing local files with GitHub")
            for i,(rel,item) in enumerate(inventory,1):
                dst=target(rel); mode=int(item["mode"][-3:],8)
                if dst.is_file() and dst.stat().st_size==item["size"] and digest(dst)==item["sha"]:
                    if stat.S_IMODE(dst.stat().st_mode)!=mode: modes.append((rel,mode))
                else: changed.append(rel)
                progress(2+13*i/max(1,len(inventory)),"Comparing local files with GitHub")
            total=sum(files[p]["size"] for p in changed)
            received=0
            progress(15,"Downloading changed files")
            for rel in changed:
                item=files[rel]; mode=int(item["mode"][-3:],8)
                out=stage/rel; out.parent.mkdir(parents=True,exist_ok=True)
                try:
                    with get(raw+"/"+revision+"/"+urllib.parse.quote(rel,safe="/")+"?blob="+item["sha"]) as f,out.open("wb") as o:
                        while block:=f.read(1024*1024):
                            o.write(block); received+=len(block)
                            progress(15+60*received/max(1,total),"Downloading changed files")
                except OSError:
                    pass
                if not out.is_file() or out.stat().st_size!=item["size"] or digest(out)!=item["sha"]:
                    print("Raw delivery failed verification; fetching immutable blob:",rel,flush=True)
                    blob=metadata(api+"/git/blobs/"+item["sha"])
                    if blob.get("sha")!=item["sha"] or blob.get("encoding")!="base64": raise RuntimeError("Unexpected blob: "+rel)
                    out.write_bytes(base64.b64decode(blob["content"]))
                    if out.stat().st_size!=item["size"] or digest(out)!=item["sha"]: raise RuntimeError("Blob mismatch: "+rel)
                out.chmod(mode)
            progress(75,"Verifying published runtime and changed files")
            def candidate(rel): return stage/rel if rel in changed else root/rel
            report=json.loads(candidate("BUILD_REPORT.json").read_text())
            if report.get("missing")!=[]: raise RuntimeError("Missing published components")
            parts=sorted(p for p in files if p.startswith("_internal/runtime.tar.gz."))
            if len(parts)<2 or parts!=["_internal/runtime.tar.gz.%03d"%i for i in range(len(parts))]: raise RuntimeError("Incomplete runtime")
            h=hashlib.sha256()
            for rel in parts:
                with candidate(rel).open("rb") as f:
                    while b:=f.read(1024*1024): h.update(b)
            runtime_launcher=report.get("runtime_launcher","DK Kinehall")
            if runtime_launcher not in ("DK Kinehall",".dk-runtime-launcher") or runtime_launcher not in files: raise RuntimeError("Invalid runtime launcher")
            if h.hexdigest()!=report["archive_sha256"] or h.hexdigest().encode() not in candidate(runtime_launcher).read_bytes(): raise RuntimeError("Runtime checksum mismatch")
            if report.get("runtime_overlay_schema")==1:
                manifest=json.loads(candidate("runtime-overrides.json").read_text())
                if manifest.get("schema")!=1 or not all(p in files and p.startswith(("docs/","desktop/")) for p in manifest.get("files",[])): raise RuntimeError("Incomplete published override files")
            obsolete=[str(p.relative_to(root)) for p in (root/"_internal").glob("runtime.tar.gz.*") if str(p.relative_to(root)) not in files]
            for rel in ("DK Media Window",".hidden"):
                # Retire only the abandoned launcher experiment's exact known files.
                if rel not in files and (root/rel).is_file():
                    if rel=="DK Media Window" and (root/rel).stat().st_size==592: obsolete.append(rel)
                    if rel==".hidden" and (root/rel).read_text()=="DK Kinehall\nStart DK Media Window.sh\nDK Kinehall.desktop\n": obsolete.append(rel)
            print("Changed files:",len(changed),"downloaded bytes:",sum(files[p]["size"] for p in changed),flush=True)
            # The one-time engine relocation is independent of Git-tracked files.
            xdg=Path(os.environ.get("XDG_DATA_HOME", ""))
            music_bases=[xdg if xdg.is_absolute() else Path.home()/".local/share",Path.home()/".local/share"]
            relocate_music=not (root/"ai-music-runtime").exists() and any((b/"dk-kinehall/private-ai-music-v1/runtime").is_dir() for b in music_bases)
            if not (changed or modes or obsolete or relocate_music):
                progress(100,"Already up to date (tracked files)."); return
            stop=runpy.run_path(str(candidate("maintenance/accept_local_standalone.py")))["stop"]
            progress(85,"Stopping DK Media Window and private Jellyfin")
            stop(root)
            progress(88,"Both stopped; installing verified files")
            moved=[]; installed=[]; oldmodes=[]
            try:
                install_count=len(changed)+len(obsolete)+len(modes)
                finished=0
                for rel in changed+obsolete:
                    dst=target(rel)
                    if dst.exists():
                        b=back/rel; b.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(dst,b); moved.append(rel)
                    if rel in changed:
                        dst.parent.mkdir(parents=True,exist_ok=True); installed.append(rel)
                        # Preserve the existing executable inode and icon metadata.
                        shutil.copy2(stage/rel,dst)
                    else: dst.unlink()
                    finished+=1
                    progress(88+8*finished/max(1,install_count),"Installing verified files")
                for rel,mode in modes:
                    dst=target(rel); oldmodes.append((rel,stat.S_IMODE(dst.stat().st_mode))); dst.chmod(mode)
                progress(96,"Verifying all installed tracked files")
                for rel,item in files.items():
                    dst=target(rel)
                    if not dst.is_file() or dst.stat().st_size!=item["size"] or digest(dst)!=item["sha"] or stat.S_IMODE(dst.stat().st_mode)!=int(item["mode"][-3:],8):
                        raise RuntimeError("Installed file verification failed: "+rel)
                if relocate_music:
                    progress(96,"Relocating existing AI Music engine into project")
                    subprocess.run([sys.executable,str(root/"maintenance/relocate_private_music.py"),str(root)],check=True)
                print("SYNC VERIFIED:",len(files),"of",len(files),"tracked files identical to",revision,flush=True)
            except BaseException:
                for rel,mode in reversed(oldmodes): (root/rel).chmod(mode)
                for rel in reversed(installed):
                    if rel not in moved: (root/rel).unlink(missing_ok=True)
                for rel in reversed(moved): shutil.copy2(back/rel,root/rel)
                raise
            progress(96,"Preserving rollback outside project")
            if moved:
                archives=Path.home()/"DKLab/Archives/DK Media Window"
                archives.mkdir(parents=True,exist_ok=True)
                dest=Path(tempfile.mkdtemp(prefix="update-rollback-",dir=archives))
                shutil.move(str(back),str(dest/"files"))
            log=Path(os.environ.get("XDG_STATE_HOME",str(Path.home()/".local/state")))/"dk-media-window/startup.log"
            log.parent.mkdir(parents=True,exist_ok=True)
            progress(98,"Reopening DK Media Window; private Jellyfin starts with programme if enabled")
            with log.open("ab") as f:
                process=subprocess.Popen([str(root/"DK Kinehall"),"--class=org.dksoftworks.dkmediawindow"],cwd=root,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop","DK_PROGRAMME_ROOT":str(root)},stdin=subprocess.DEVNULL,stdout=f,stderr=f,start_new_session=True)
            time.sleep(2)
            if process.poll() not in (None,0): raise RuntimeError("Files updated but launcher exited unsuccessfully; see "+str(log))
            progress(100,"Update installed; programme launch requested")
            print("Local tracked files synchronised to GitHub:",revision,flush=True)
            if (root/"ai-music-private-ready.json").is_file():
                print("Private AI runtime is in the project; GitHub binary mirror is a separate verification.",flush=True)
            print("Programme launch requested; log:",log,flush=True)
if __name__=="__main__":
    try: main()
    except Exception as e: sys.exit("Update failed: "+str(e))
