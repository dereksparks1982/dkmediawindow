#!/usr/bin/env python3
"""Synchronise tracked programme files to an explicit GitHub main commit.
Never upload local files, delete untracked files, reset user data or rebuild.
"""
import base64, fcntl, hashlib, json, os, re, runpy, shutil, stat, subprocess, sys, tempfile, time, urllib.parse, urllib.request
from pathlib import Path, PurePosixPath

REPO="dereksparks1982/dkmediawindow"
API="https://api.github.com/repos/"+REPO
RAW="https://raw.githubusercontent.com/"+REPO
EXPECTED_PARENT="5689dfb83279de30875825f2a3729d7ca75c99ae"
SELF="maintenance/synchronise_github_20261209.py"

def request(url):
    return urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"DK-Media-Window-Synchroniser","Accept-Encoding":"identity","Cache-Control":"no-cache"}),timeout=120)

def metadata(url):
    with request(url) as f: return json.load(f)

def digest(p):
    h=hashlib.sha1(("blob %d\0"%p.stat().st_size).encode())
    with p.open("rb") as f:
        while b:=f.read(1024*1024): h.update(b)
    return h.hexdigest()

def main():
    if len(sys.argv)!=2 or not re.fullmatch("[0-9a-f]{40}",sys.argv[1]): raise RuntimeError("An exact GitHub commit is required.")
    revision=sys.argv[1]
    root=Path(os.environ.get("DK_KINEHALL_DIR",str(Path.home()/"DKLab/Projects/DK Media Window"))).resolve(strict=True)
    if not (root/"DK Kinehall").is_file(): raise RuntimeError("Existing programme not found.")
    commit=metadata(API+"/git/commits/"+revision)
    if commit.get("sha")!=revision or [p["sha"] for p in commit.get("parents",[])]!=[EXPECTED_PARENT]: raise RuntimeError("Unexpected sync commit.")
    tree_sha=commit["tree"]["sha"]
    tree=metadata(API+"/git/trees/"+tree_sha+"?recursive=1")
    if tree.get("truncated") or tree.get("sha")!=tree_sha: raise RuntimeError("Incomplete repository inventory.")
    files={x["path"]:x for x in tree["tree"] if x["type"]=="blob"}
    if len(files)!=835 or SELF not in files or any(x["mode"] not in ("100644","100755") for x in files.values()): raise RuntimeError("Unexpected repository inventory.")
    def local(rel):
        p=PurePosixPath(rel)
        if p.is_absolute() or any(x in ("",".","..",".git") for x in p.parts): raise RuntimeError("Unsafe path: "+rel)
        dst=root/rel
        if dst.resolve()!=dst or dst.is_symlink() or (dst.exists() and not dst.is_file()): raise RuntimeError("Unsafe local path: "+rel)
        return dst
    def matches(p,item):
        return p.is_file() and p.stat().st_size==item["size"] and digest(p)==item["sha"]
    def download(rel,item,out):
        out.parent.mkdir(parents=True,exist_ok=True)
        try:
            with request(RAW+"/"+revision+"/"+urllib.parse.quote(rel,safe="/")+"?blob="+item["sha"]) as f,out.open("wb") as o:
                shutil.copyfileobj(f,o,1024*1024)
            if matches(out,item): return
        except (OSError,ValueError): pass
        # Raw delivery has returned incorrect bytes before. Fall back to the
        # immutable Git object itself, and never accept a mismatched download.
        print("  Raw delivery failed verification; using Git blob API.",flush=True)
        b=metadata(API+"/git/blobs/"+item["sha"])
        if b.get("sha")!=item["sha"] or b.get("encoding")!="base64": raise RuntimeError("Unexpected Git blob: "+rel)
        out.write_bytes(base64.b64decode(b["content"]))
        if not matches(out,item): raise RuntimeError("Git blob integrity failure: "+rel)
    def replace(src,dst,mode):
        dst.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dst.parent,delete=False) as f: temp=Path(f.name)
        try:
            shutil.copyfile(src,temp);temp.chmod(mode);os.replace(temp,dst)
        finally: temp.unlink(missing_ok=True)
    with (root/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        print("Authoritative GitHub commit:",revision,flush=True)
        print("Comparing all tracked files...",flush=True)
        changed=[]; modes=[]; missing=[]
        for rel,item in files.items():
            dst=local(rel);mode=int(item["mode"][-3:],8)
            if not matches(dst,item):
                changed.append(rel)
                if not dst.exists(): missing.append(rel)
            elif stat.S_IMODE(dst.stat().st_mode)!=mode: modes.append(rel)
        print("Identical content:",len(files)-len(changed),"Missing:",len(missing),"Different:",len(changed)-len(missing),flush=True)
        if not changed and not modes:
            print("SYNC VERIFIED:",len(files),"of",len(files),"tracked files identical; no update needed.");return
        with tempfile.TemporaryDirectory(prefix="dk-github-sync-") as td:
            stage=Path(td)
            for i,rel in enumerate(changed,1):
                print(f"Verifying download {i}/{len(changed)}: {rel}",flush=True)
                download(rel,files[rel],stage/rel)
            def candidate(rel): return stage/rel if rel in changed else local(rel)
            report=json.loads(candidate("BUILD_REPORT.json").read_text())
            if report.get("missing")!=[]: raise RuntimeError("Incomplete published runtime.")
            manifest=json.loads(candidate("runtime-overrides.json").read_text())
            if manifest.get("schema")!=1 or not isinstance(manifest.get("files"),list) or any(p not in files or not p.startswith(("docs/","desktop/")) for p in manifest["files"]): raise RuntimeError("Invalid published runtime overrides.")
            parts=sorted(p for p in files if p.startswith("_internal/runtime.tar.gz."))
            if len(parts)<2 or parts!=["_internal/runtime.tar.gz.%03d"%i for i in range(len(parts))]: raise RuntimeError("Incomplete runtime archive.")
            h=hashlib.sha256()
            for rel in parts:
                with candidate(rel).open("rb") as f:
                    while b:=f.read(1024*1024): h.update(b)
            launcher=report.get("runtime_launcher","DK Kinehall")
            if launcher not in ("DK Kinehall",".dk-runtime-launcher") or h.hexdigest()!=report["archive_sha256"] or h.hexdigest().encode() not in candidate(launcher).read_bytes(): raise RuntimeError("Runtime checksum mismatch.")
            archive=Path.home()/"DKLab/Archives/DK Media Window"
            archive.mkdir(parents=True,exist_ok=True)
            backup=Path(tempfile.mkdtemp(prefix="github-sync-rollback-",dir=archive))
            old={}
            for rel in changed+modes:
                dst=local(rel)
                old[rel]={"exists":dst.exists(),"mode":stat.S_IMODE(dst.stat().st_mode) if dst.exists() else None}
                if dst.exists():
                    b=backup/"files"/rel;b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,b)
            (backup/"rollback.json").write_text(json.dumps({"commit":revision,"originals":old},indent=2)+"\n")
            print("Rollback backup:",backup,flush=True)
            stop=runpy.run_path(str(candidate("maintenance/accept_local_standalone.py")))["stop"]
            print("Stopping programme and private server...",flush=True)
            stop(root)
            installed=[]
            try:
                for rel in changed+modes:
                    dst=local(rel);installed.append(rel);mode=int(files[rel]["mode"][-3:],8)
                    if rel in changed: replace(stage/rel,dst,mode)
                    else: dst.chmod(mode)
                print("Performing final full integrity audit...",flush=True)
                bad=[rel for rel,item in files.items() if not matches(local(rel),item) or stat.S_IMODE(local(rel).stat().st_mode)!=int(item["mode"][-3:],8)]
                if bad: raise RuntimeError("Final verification failed: "+", ".join(bad))
            except BaseException:
                for rel in reversed(installed):
                    dst=local(rel)
                    if old[rel]["exists"]: replace(backup/"files"/rel,dst,old[rel]["mode"])
                    else: dst.unlink(missing_ok=True)
                raise
            print("SYNC VERIFIED:",len(files),"of",len(files),"tracked files identical to",revision,flush=True)
            print("No untracked files or personal data changed.",flush=True)
            log=Path(os.environ.get("XDG_STATE_HOME",str(Path.home()/".local/state")))/"dk-media-window/startup.log"
            log.parent.mkdir(parents=True,exist_ok=True)
            with log.open("ab") as f:
                p=subprocess.Popen([str(root/"DK Kinehall"),"--class=org.dksoftworks.dkmediawindow"],cwd=root,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},stdin=subprocess.DEVNULL,stdout=f,stderr=f,start_new_session=True)
            time.sleep(2)
            if p.poll() not in (None,0): raise RuntimeError("Files synchronised, but launch failed; see "+str(log))
            print("Programme restart requested.",flush=True)

if __name__=="__main__":
    try: main()
    except Exception as e: sys.exit("Synchronisation failed: "+str(e))
