#!/usr/bin/env python3
"""Maintainer-only: verify a built candidate and optionally replace the local runtime.
No downloads, package installation, or publication. Personal data is untouched.
"""
import argparse, fcntl, hashlib, json, os, shutil, signal, subprocess, tempfile, time
from pathlib import Path

def stop(local):
    private=Path.home()/".local/share/dk-kinehall/jellyfin"
    def processes():
        found={}
        for p in Path("/proc").iterdir():
            if not p.name.isdigit(): continue
            try:
                if p.stat().st_uid!=os.getuid(): continue
                exe=os.readlink(p/"exe").removesuffix(" (deleted)")
                args=(p/"cmdline").read_bytes().split(b"\0")
                stat=(p/"stat").read_text().rsplit(")",1)[1].split()
                if stat[0]=="Z": continue
                command=b" ".join(args).decode(errors="replace").lower()
                player=exe in (str(local/"DK Kinehall"),str(local/".dk-runtime-launcher")) or (Path(exe).name.lower()=="electron" and any(
                    x in exe.lower() or x in command for x in ("dk-kinehall","dk kinehall","dk media window")))
                # The bundled server runs from Electron's extracted runtime, not
                # necessarily the historical ~/.local/share/jellyfin directory.
                argv=[os.fsdecode(a) for a in args if a]
                private_data=any(a=="--datadir" and i+1<len(argv) and
                    Path(argv[i+1]).parts[-2:]==("jellyfin-private","data") and
                    Path(argv[i+1]).is_absolute() and
                    Path(argv[i+1]).is_relative_to(Path.home())
                    for i,a in enumerate(argv))
                bundled=exe.endswith("/resources/app/jellyfin/runtime/jellyfin")
                server=Path(exe).name=="jellyfin" and (exe.startswith(str(private)+"/") or (bundled and private_data))
                if player or server: found[int(p.name)]=(stat[19], "server" if server else "player")
            except (OSError,IndexError): pass
        return found
    for group in ("player","server"):
        deadline=time.monotonic()+(180 if group=="server" else 30)
        sent=set()
        while True:
            current={pid:identity for pid,identity in processes().items() if identity[1]==group}
            if not current: break
            for pid,identity in current.items():
                if (pid,identity) in sent or processes().get(pid)!=identity: continue
                try: os.kill(pid,signal.SIGTERM)
                except ProcessLookupError: continue
                sent.add((pid,identity))
            if time.monotonic()>deadline: raise RuntimeError("Could not stop "+group+"; installation unchanged")
            time.sleep(.25)

def verify(candidate):
    report=json.loads((candidate/"BUILD_REPORT.json").read_text())
    if report["missing"]: raise RuntimeError("Candidate reports missing dependencies")
    parts=sorted((candidate/"_internal").glob("runtime.tar.gz.*"))
    if len(parts)<2 or [p.name for p in parts]!=["runtime.tar.gz.%03d"%i for i in range(len(parts))]:
        raise RuntimeError("Invalid runtime parts")
    sha=hashlib.sha256()
    for p in parts:
        with p.open("rb") as f:
            while chunk:=f.read(1024*1024): sha.update(chunk)
    digest=sha.hexdigest()
    if digest!=report["archive_sha256"] or digest.encode() not in (candidate/report.get("runtime_launcher","DK Kinehall")).read_bytes():
        raise RuntimeError("Candidate launcher/archive checksum mismatch")
    print("Archive identity verified:",digest,flush=True)
    with tempfile.TemporaryDirectory(dir=candidate.parent,prefix=".dk-check-") as tmp:
        root=Path(tmp)
        runtime=root/"runtime"; runtime.mkdir()
        # Stream split archive directly into extraction; no /tmp storage.
        with subprocess.Popen(["cat",*map(str,parts)],stdout=subprocess.PIPE) as cat:
            subprocess.run(["tar","-xzf","-","-C",str(runtime)],stdin=cat.stdout,check=True)
            cat.stdout.close()
            if cat.wait()!=0: raise RuntimeError("Runtime read failed")
        app=runtime/"resources/app"; bin=app/"bin"
        home=root/"home"; home.mkdir()
        env={"HOME":str(home),"PATH":str(bin)+":/usr/bin:/bin","TMPDIR":str(root),
             "XDG_CONFIG_HOME":str(home/"config"),"XDG_DATA_HOME":str(home/"data"),"XDG_CACHE_HOME":str(home/"cache"),
             "LD_LIBRARY_PATH":str(app/"lib"),"LC_ALL":"C.UTF-8","HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1",
             "PYTHONNOUSERSITE":"1","OMP_NUM_THREADS":"2"}
        failures=[]
        def check(name,exe,*args,extra=None,expected_version=None):
            print("Checking "+name+"...",flush=True)
            try:
                result=subprocess.run([str(exe),*args],env={**env,**(extra or {})},cwd=root,
                    stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,errors="replace",timeout=180)
                if expected_version is not None:
                    # Jellyfin 10.11.11 Program.cs maps the command parser's
                    # version request to ErrorParsingArguments (exit code 1).
                    # Require the exact pinned version output; do not ignore
                    # arbitrary nonzero exits or diagnostic output.
                    ok=result.returncode in (0,1) and result.stdout.strip()==expected_version
                else:
                    ok=result.returncode==0
                if not ok:
                    raise RuntimeError("exit "+str(result.returncode)+": "+result.stdout[-3000:])
                print("  OK",flush=True)
            except (OSError,RuntimeError,subprocess.TimeoutExpired) as exc:
                failures.append(name+": "+str(exc))
                print("  FAILED: "+str(exc),flush=True)
        check("FFmpeg",bin/"ffmpeg","-version")
        check("FFprobe",bin/"ffprobe","-version")
        check("yt-dlp",bin/"yt-dlp","--version")
        check("P2P",bin/"dk-kinehall-p2p","--version")
        check("ISO engine",bin/"bsdtar","--version")
        check("TShark",bin/"tshark","--version")
        digital=app/"digital-audio"
        check("mpv",digital/"bin/mpv","--version",extra={"LD_LIBRARY_PATH":str(digital/"lib")+":"+str(app/"lib")})
        check("Jellyfin version",app/"jellyfin/runtime/jellyfin","--version",expected_version="Jellyfin.Server 10.11.11.0")
        check("Whisper",app/"speech-runtime/bin/whisper-cli","--help")
        if "private_vlc" in report or (app/"vlc-runtime").exists():
            try:
                # Import only during candidate verification: the normal updater
                # also loads stop() via runpy from a different directory.
                import runpy
                verify_runtime=runpy.run_path(str(Path(__file__).resolve().with_name("vlc_runtime.py")))["verify_runtime"]
                evidence=verify_runtime(app,env)
                if evidence["version"] != report["private_vlc"]["decode_evidence"]["version"]:
                    raise RuntimeError("Private VLC acceptance version mismatch")
                print("Private LibVLC multi-format direct decode OK:", evidence, flush=True)
            except Exception as exc:
                failures.append("Private LibVLC: "+str(exc))
        if report.get("ai_music") or (app/"ai-music-runtime").exists():
            try:
                import runpy
                verify_music=runpy.run_path(str(Path(__file__).resolve().with_name("ai_music_runtime.py")))["verify_music_runtime"]
                if verify_music(app)!=report.get("ai_music"):
                    raise RuntimeError("Music runtime report mismatch")
                print("Integrated AI Music payload integrity verified",flush=True)
            except Exception as exc:
                failures.append("AI Music: "+str(exc))
        check("Private Python, wheels and six offline translation models",bin/"python3","-I","-c",
              """import sys,pathlib,ctranslate2,sentencepiece,sherpa_onnx,numpy
app=pathlib.Path(sys.argv[1]).resolve()
assert pathlib.Path(sys.prefix).resolve()==app,sys.prefix
for module in (ctranslate2,sentencepiece,sherpa_onnx,numpy):
    assert pathlib.Path(module.__file__).resolve().is_relative_to(app),module.__file__
for pair in ("en-ru","ru-en","en-ar","ar-en","ru-ar","ar-ru"):
    p=app/"translation-runtime/models"/pair
    sp=sentencepiece.SentencePieceProcessor(model_file=str(p/"source.model"))
    engine=ctranslate2.Translator(str(p/"model"),device="cpu",intra_threads=2)
    tokens=sp.encode("Hello" if pair.startswith("en") else ("Привет" if pair.startswith("ru") else "مرحبا"),out_type=str)
    if pair.endswith("-ar"): tokens.insert(0,">>ara<<")
    assert engine.translate_batch([tokens],max_decoding_length=64)[0].hypotheses[0],pair
""",str(app))
        if failures:
            raise RuntimeError("Standalone checks failed; local installation unchanged:\n"+"\n".join(failures))
    print("Standalone engine smoke checks passed. Full GUI and server startup acceptance are separate.",flush=True)

def install(candidate,local):
    backup=local/(".dk-standalone-backup-"+time.strftime("%Y%m%d-%H%M%S"))
    names=("docs","_internal","DK Kinehall")
    with (local/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        with tempfile.TemporaryDirectory(dir=local,prefix=".dk-install-") as tmp:
            stage=Path(tmp)
            for n in names:
                src=candidate/n
                if src.is_dir(): shutil.copytree(src,stage/n,symlinks=True)
                else: shutil.copy2(src,stage/n)
            stop(local)
            backup.mkdir()
            moved=[]; installed=[]
            try:
                for n in names:
                    if (local/n).exists():
                        (local/n).rename(backup/n);moved.append(n)
                    (stage/n).rename(local/n);installed.append(n)
            except BaseException:
                for n in reversed(installed):
                    (local/n).rename(stage/n)
                for n in reversed(moved): (backup/n).rename(local/n)
                raise
            print("Local program updated. Previous runtime:",backup,flush=True)
    log=Path(os.environ.get("XDG_STATE_HOME",str(Path.home()/".local/state")))/"dk-media-window/startup.log"
    log.parent.mkdir(parents=True,exist_ok=True)
    with log.open("ab") as f:
        subprocess.Popen([str(local/"DK Kinehall"),"--class=org.dksoftworks.dkmediawindow"],cwd=local,
                         env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},
                         stdin=subprocess.DEVNULL,stdout=f,stderr=f,start_new_session=True)
    print("Local launcher started; startup log:",log,flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("candidate",type=Path)
    p.add_argument("--install",type=Path)
    a=p.parse_args()
    candidate=a.candidate.expanduser().resolve(strict=True)
    verify(candidate)
    if a.install:
        local=a.install.expanduser().resolve(strict=True)
        if local==candidate or not (local/"DK Kinehall").is_file(): raise RuntimeError("Invalid local installation")
        install(candidate,local)
if __name__=="__main__":
    main()
