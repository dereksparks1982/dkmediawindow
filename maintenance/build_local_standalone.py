#!/usr/bin/env python3
"""Maintainer-only: build a portable candidate from the working Linux installation.
Never copy the user's library, credentials, preferences or media. Never overwrite it.
"""
import hashlib, json, os, re, shutil, subprocess, sys, sysconfig, tarfile, tempfile
from pathlib import Path
from vlc_runtime import stage_runtime, verify_runtime
from ai_music_runtime import stage_music_runtime, verify_music_runtime

def run(*args, **kwargs):
    return subprocess.run([str(a) for a in args], check=True, **kwargs)

def digest(file):
    with file.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def copy(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)

def main():
    local = Path(sys.argv[1]).expanduser().resolve()
    out = Path(sys.argv[2]).expanduser().resolve()
    if out.exists():
        raise SystemExit("Candidate destination already exists: " + str(out))
    launcher = local / "DK Kinehall"
    parts = sorted((local / "_internal").glob("runtime.tar.gz.*"))
    if not launcher.is_file() or not parts:
        raise SystemExit("Working local launcher/runtime not found")
    data = Path(os.environ.get("XDG_DATA_HOME", str(Path.home()/".local/share"))) / "dk-kinehall"
    missing = []
    out.parent.mkdir(parents=True,exist_ok=True)
    # Stage on the destination filesystem, not the quota-limited /tmp.
    # All temporary data is disposable; the working installation is read-only.
    print("Build filesystem:",out.parent,flush=True)
    print("Free space: %.2f GiB"%(shutil.disk_usage(out.parent).free/1024**3),flush=True)
    os.environ["TMPDIR"]=str(out.parent)
    tempfile.tempdir=str(out.parent)
    with tempfile.TemporaryDirectory(prefix=".dk-standalone-",dir=out.parent) as temp:
        work = Path(temp)
        repo = work / "source"
        run("git","clone","--quiet","--depth","1","--filter=blob:none","--sparse","--branch","main",
            "https://github.com/dereksparks1982/dkmediawindow.git",repo)
        run("git","-C",repo,"sparse-checkout","set","docs","desktop","maintenance","assets/images")
        stage = work/"stage"
        stage.mkdir()
        copy(launcher,stage/"DK Kinehall")
        for part in parts:
            copy(part,stage/"_internal"/part.name)
        shutil.copytree(repo/"docs",stage/"docs")
        # The installed local artwork is a legitimate input, not user media.
        for dest in (stage/"docs/assets/channel_logos/builtin",):
            src=local/"docs/assets/channel_logos/builtin"
            if src.is_dir():
                shutil.copytree(src,dest,dirs_exist_ok=True)
        # Synchronise current source into a disposable copy of the working archive.
        run(sys.executable,repo/"maintenance/sync_original_runtime.py",stage,repo)
        packed=work/"original.tar.gz"
        with packed.open("wb") as f:
            for part in sorted((stage/"_internal").glob("runtime.tar.gz.*")):
                with part.open("rb") as src: shutil.copyfileobj(src,f)
        oldsha=digest(packed)
        runtime=work/"runtime"
        runtime.mkdir()
        run("tar","-xzf",packed,"-C",runtime)
        packed.unlink()
        for part in (stage/"_internal").glob("runtime.tar.gz.*"):
            part.unlink()
        app=runtime/"resources/app"
        bin=app/"bin"
        lib=app/"lib"
        bin.mkdir(exist_ok=True)
        lib.mkdir(exist_ok=True)
        def binary(name, candidates):
            target=bin/name
            if not target.is_file():
                src=next((Path(p) for p in candidates if p and Path(p).is_file()),None)
                if src is None:
                    missing.append(name)
                    return
                copy(src,target)
            target.chmod(0o755)
        for name in ("yt-dlp","dk-kinehall-p2p"):
            binary(name,[data/"tools"/name,shutil.which(name)])
        for name in ("bsdtar","tshark"):
            binary(name,[shutil.which(name)])
        # Private CPython and standard library, not a link back to /usr/bin.
        pyver="python%d.%d"%sys.version_info[:2]
        binary("python3",[sys.executable])
        stdlib=Path(sysconfig.get_path("stdlib"))
        shutil.copytree(stdlib,lib/pyver,dirs_exist_ok=True,symlinks=False,
                        ignore=shutil.ignore_patterns("__pycache__","site-packages","dist-packages","test","tests"))
        # Copy only dedicated distributed runtime assets, never server data/config.
        def subtree(source,dest):
            if source.is_dir():
                shutil.copytree(source,dest,dirs_exist_ok=True,symlinks=False,
                                ignore=shutil.ignore_patterns("__pycache__","*.pyc"))
            elif not dest.is_dir():
                missing.append(str(source))
        for sub in ("runtime","source","licenses"):
            subtree(data/"jellyfin"/sub,app/"jellyfin"/sub)
        subtree(data/"speech-runtime",app/"speech-runtime")
        tr=data/"translation-runtime"
        for sub in ("models","diarization"):
            subtree(tr/sub,app/"translation-runtime"/sub)
        for name in ("READY.json","THIRD_PARTY_NOTICES.txt"):
            if (tr/name).is_file(): copy(tr/name,app/"translation-runtime"/name)
            elif not (app/"translation-runtime"/name).is_file(): missing.append(str(tr/name))
        for site in (tr/"lib").glob("python*/site-packages"):
            if site.parent.name != pyver:
                missing.append("Translation Python ABI mismatch: "+site.parent.name+" vs "+pyver)
                continue
            shutil.copytree(site,lib/pyver/"site-packages",dirs_exist_ok=True,symlinks=False,
                            ignore=shutil.ignore_patterns("__pycache__","*.pyc"))
        # Debian/Ubuntu Python looks in dist-packages by default, whereas
        # the pip wheels were staged in site-packages. Load that private
        # directory explicitly even under Python -I, which ignores PYTHONPATH.
        private_site=lib/pyver/"site-packages"
        if not private_site.is_dir():
            raise RuntimeError("No private translation wheels staged")
        (lib/pyver/"sitecustomize.py").write_text(
            "import site, sys\nfrom pathlib import Path\n"
            "_private = Path(__file__).resolve().parent / 'site-packages'\n"
            "if _private.is_dir():\n"
            "    sys.path.insert(0, str(_private))\n"
            "    site.addsitedir(str(_private))\n",
            encoding="utf-8")
        # Require a reviewed complete private upstream runtime for a new build.
        vlc_input = Path(os.environ.get("DK_VLC_RUNTIME", str(data / "vlc-runtime")))
        if not vlc_input.is_dir():
            raise RuntimeError("Missing reviewed private LibVLC payload: " + str(vlc_input))
        vlc_manifest = stage_runtime(vlc_input, app)
        # Gather linked native libraries (except host glibc/loader and drivers).
        # Existing private codecs are never overwritten.
        skip=re.compile(r"^(ld-linux|lib(?:c|m|pthread|dl|rt|resolv|util|nss_[^.]+)\.so(?:\.|$))")
        def elf(path):
            try:
                with path.open("rb") as f: return f.read(4)==b"\x7fELF"
            except OSError: return False
        queue=[p for p in app.rglob("*") if p.is_file() and not p.is_relative_to(app/"vlc-runtime") and elf(p)]
        seen=set()
        env={**os.environ,"LD_LIBRARY_PATH":str(lib)}
        while queue:
            p=queue.pop()
            if p in seen: continue
            seen.add(p)
            result=subprocess.run(["ldd",str(p)],env=env,capture_output=True,text=True)
            for line in result.stdout.splitlines():
                match=re.search(r"^\s*(\S+)\s+=>\s+(/\S+)",line)
                if not match:
                    if "=> not found" in line: missing.append(p.name+": "+line.strip())
                    continue
                name,source=match.groups()
                if skip.match(name) or Path(source).is_relative_to(runtime): continue
                target=lib/name
                if not target.exists():
                    copy(Path(source),target)
                    queue.append(target)
        # Update the actual packed native bridges, not merely the loose sources.
        desktop=app/"desktop"
        host=desktop/"library-host.cjs"
        codec=desktop/"codec-host.cjs"
        dvr=desktop/"dvr-center.cjs"
        h=host.read_text()
        h=h.replace('const isoTool="/usr/bin/bsdtar";','const isoTool=path.join(app.getAppPath(),"bin","bsdtar");')
        h=h.replace('ISO engine unavailable: install Ubuntu libarchive-tools','Bundled ISO engine unavailable')
        for name in ("speech-runtime","translation-runtime"):
            h=h.replace('path.join(process.env.XDG_DATA_HOME||path.join(app.getPath("home"),".local","share"),"dk-kinehall","'+name+'")',
                        'path.join(app.getAppPath(),"'+name+'")')
        h=h.replace('path.join(root,"bin","python3")','path.join(app.getAppPath(),"bin","python3")')
        h=h.replace('path.join(base,"bin","python3")','path.join(app.getAppPath(),"bin","python3")')
        h=h.replace('path.join(app.getPath("home"),".local","share","dk-kinehall","jellyfin","runtime","jellyfin")',
                    'path.join(app.getAppPath(),"jellyfin","runtime","jellyfin")')
        h=h.replace('"/usr/bin/python3"','path.join(app.getAppPath(),"bin","python3")')
        h=h.replace(',"/usr/bin/tshark","/usr/local/bin/tshark"','')
        h=h.replace('env:{...process.env,LD_LIBRARY_PATH:"",PYTHONNOUSERSITE','env:{...process.env,LD_LIBRARY_PATH:path.join(app.getAppPath(),"lib"),PYTHONNOUSERSITE')
        h=h.replace('spawn(isoTool,args,{shell:false,','spawn(isoTool,args,{env:{...process.env,LD_LIBRARY_PATH:path.join(app.getAppPath(),"lib")},shell:false,')
        host.write_text(h)
        codec_source=codec.read_text().replace('"/usr/bin/python3"','binary("python3")')
        codec_source=codec_source.replace(' return env;\n}\nlet opticalProbe=', ' env.LD_LIBRARY_PATH=path.join(app.getAppPath(),"lib");\n return env;\n}\nlet opticalProbe=')
        codec.write_text(codec_source)
        d=dvr.read_text()
        d=d.replace('[path.join(this.app.getAppPath(),"bin","yt-dlp"),path.join(this.toolDir,"yt-dlp"),binaryFromPath("yt-dlp")]','[path.join(this.app.getAppPath(),"bin","yt-dlp")]')
        d=d.replace('[path.join(this.app.getAppPath(),"bin","dk-kinehall-p2p"),path.join(this.toolDir,"dk-kinehall-p2p")]','[path.join(this.app.getAppPath(),"bin","dk-kinehall-p2p")]')
        dvr.write_text(d)
        for name in ("ffmpeg","ffprobe","dk-atsc","dk-scte35","yt-dlp","dk-kinehall-p2p","bsdtar","python3"):
            if not (bin/name).is_file(): missing.append("packed bin/"+name)
        for path in ("jellyfin/runtime/jellyfin","digital-audio/bin/mpv","speech-runtime/bin/whisper-cli",
                     "speech-runtime/models/ggml-base.bin","translation-runtime/READY.json"):
            if not (app/path).is_file(): missing.append("packed "+path)
        for pair in ("en-ru","ru-en","en-ar","ar-en","ru-ar","ar-ru"):
            for name in ("model/model.bin","source.model","target.model"):
                if not (app/"translation-runtime"/"models"/pair/name).is_file():
                    missing.append("translation "+pair+"/"+name)
        for name in ("READY.json","segmentation.onnx","embedding.onnx"):
            if not (app/"translation-runtime"/"diarization"/name).is_file():
                missing.append("diarization "+name)
        manifest=json.loads((repo/"docs/assets/channel_logos/manifest.json").read_text())
        for row in manifest["files"]:
            p=app/"docs/assets/channel_logos/builtin"/row["name"]
            if not p.is_file(): missing.append("artwork "+row["name"]); continue
            content=p.read_bytes()
            if hashlib.sha1(b"blob "+str(len(content)).encode()+b"\0"+content).hexdigest()!=row["sha"]:
                missing.append("artwork hash "+row["name"])
        # Run the same isolated Python import and model checks before writing
        # a large archive. Check the paths to reject accidental host imports.
        if missing:
            raise RuntimeError("Missing runtime inputs:\n"+"\n".join(sorted(set(missing))))
        print("Validating private Python imports and all six translation models before compression...",flush=True)
        smoke_home=work/"smoke-home"
        smoke_home.mkdir()
        smoke_env={"HOME":str(smoke_home),"PATH":str(bin)+":/usr/bin:/bin",
                   "LD_LIBRARY_PATH":str(lib),"TMPDIR":str(work),"LC_ALL":"C.UTF-8",
                   "HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","OMP_NUM_THREADS":"2"}
        run(bin/"python3","-I","-c", """import sys,pathlib
app=pathlib.Path(sys.argv[1]).resolve()
assert pathlib.Path(sys.prefix).resolve()==app,(sys.prefix,sys.path)
import ctranslate2,sentencepiece,sherpa_onnx,numpy
for module in (ctranslate2,sentencepiece,sherpa_onnx,numpy):
    assert pathlib.Path(module.__file__).resolve().is_relative_to(app),module.__file__
for pair in ("en-ru","ru-en","en-ar","ar-en","ru-ar","ar-ru"):
    p=app/"translation-runtime/models"/pair
    sp=sentencepiece.SentencePieceProcessor(model_file=str(p/"source.model"))
    engine=ctranslate2.Translator(str(p/"model"),device="cpu",intra_threads=2)
    tokens=sp.encode("Hello" if pair.startswith("en") else ("Привет" if pair.startswith("ru") else "مرحبا"),out_type=str)
    if pair.endswith("-ar"): tokens.insert(0,">>ara<<")
    assert engine.translate_batch([tokens],max_decoding_length=64)[0].hypotheses[0],pair
    print("  "+pair+" OK",flush=True)
    del engine
p=app/"translation-runtime/diarization"
config=sherpa_onnx.OfflineSpeakerDiarizationConfig(
    segmentation=sherpa_onnx.OfflineSpeakerSegmentationModelConfig(
        pyannote=sherpa_onnx.OfflineSpeakerSegmentationPyannoteModelConfig(model=str(p/"segmentation.onnx"),window_shift_ratio=0.1),
        num_threads=2,provider="cpu"),
    embedding=sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=str(p/"embedding.onnx"),num_threads=2,provider="cpu"),
    clustering=sherpa_onnx.FastClusteringConfig(num_clusters=-1,threshold=0.5),
    min_duration_on=0.3,min_duration_off=0.5)
assert config.validate()
engine=sherpa_onnx.OfflineSpeakerDiarization(config)
assert engine.sample_rate==16000
print("  Speaker models OK",flush=True)
""",str(app),env=smoke_env,cwd=work,timeout=300)
        print("Validating bundled LibVLC direct MKV decode...",flush=True)
        vlc_evidence = verify_runtime(app, smoke_env)
        # Optional during development only: an enabled engine is never a partial payload.
        music_input = os.environ.get("DK_AI_MUSIC_RUNTIME")
        music_manifest = None
        if music_input:
            music_manifest = stage_music_runtime(Path(music_input), app)
        elif (app/"ai-music-runtime").exists():
            music_manifest = verify_music_runtime(app)
        if os.environ.get("DK_REQUIRE_AI_MUSIC") == "1" and not music_manifest:
            raise RuntimeError("Complete integrated AI Music runtime required for this release")
        # Repack and update the original executable's archive identity.
        payload=(stage/"DK Kinehall").read_bytes()
        if payload.count(oldsha.encode())!=1:
            raise RuntimeError("Launcher cache ID does not match working archive")
        candidate=work/"candidate"
        internal=candidate/"_internal"
        internal.mkdir(parents=True)
        # Stream compressed bytes directly to Git-compatible chunks; no
        # complete compressed intermediate file, and no partial output exposed.
        print("Compressing directly into runtime parts...",flush=True)
        sha=hashlib.sha256()
        limit=70*1024*1024
        index=0
        remaining=0
        part=None
        with subprocess.Popen(["tar","-czf","-","-C",str(runtime),"."],stdout=subprocess.PIPE) as proc:
            try:
                while chunk:=proc.stdout.read(1024*1024):
                    sha.update(chunk)
                    offset=0
                    while offset<len(chunk):
                        if remaining==0:
                            if part is not None: part.close()
                            part=(internal/("runtime.tar.gz.%03d"%index)).open("wb")
                            index+=1
                            remaining=limit
                        count=min(remaining,len(chunk)-offset)
                        part.write(chunk[offset:offset+count])
                        remaining-=count
                        offset+=count
            except BaseException:
                proc.kill()
                raise
            finally:
                if part is not None: part.close()
                proc.stdout.close()
            if proc.wait()!=0:
                raise RuntimeError("Runtime compression failed; no candidate published")
        if index<2:
            raise RuntimeError("Unexpected runtime archive size")
        newsha=sha.hexdigest()
        target=candidate/"DK Kinehall"
        target.write_bytes(payload.replace(oldsha.encode(),newsha.encode(),1))
        target.chmod(0o755)
        shutil.copytree(app/"docs",candidate/"docs")
        shutil.copytree(repo/"desktop",candidate/"desktop")
        for name in ("library-host.cjs","codec-host.cjs","dvr-center.cjs"):
            copy(desktop/name,candidate/"desktop"/name)
        report={"missing":sorted(set(missing)),"archive_sha256":newsha,
                "private_vlc":{"version":vlc_manifest["version"],"decode_evidence":vlc_evidence},
                "ai_music":music_manifest,
                "status":"candidate only; graphical acceptance and complete redistribution licence review required"}
        (candidate/"BUILD_REPORT.json").write_text(json.dumps(report,indent=2)+"\n")
        if out.exists(): raise RuntimeError("Candidate destination appeared during build")
        candidate.rename(out)
        print("Candidate built:",out)
        print("Archive SHA256:",newsha)
        print("Missing dependencies:",len(report["missing"]))
        for item in report["missing"][:35]: print(" -",item)
        if len(report["missing"])>35: print("Full list in BUILD_REPORT.json")
        print("Existing installation unchanged. Candidate not published.")
        return 1 if missing else 0

if __name__=="__main__":
    sys.exit(main())
