#!/usr/bin/env python3
"""Assemble a private review candidate from the official VLC build artifact.
This does not install, publish, or approve redistribution of the runtime.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile

REVISION = "6de05adcbaf2e8b85fe86aad4169393098628119"
HOST_ABI = {"ld-linux-x86-64.so.2", "libc.so.6", "libm.so.6",
            "libpthread.so.0", "libdl.so.2", "librt.so.1", "libresolv.so.2",
            "libanl.so.1", "libutil.so.1"}
FIXTURES = (("mkv","mpeg4","pcm_s16le"),("mp4","mpeg4","aac"),
            ("avi","mpeg4","pcm_s16le"),("ts","mpeg2video","mp2"),
            ("mpg","mpeg2video","mp2"),("webm","libvpx","libvorbis"),
            ("ogv","libtheora","libvorbis"),("wmv","wmv2","wmav2"),
            ("flv","flv","aac"))

def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def run(args, env=None, timeout=60):
    r = subprocess.run(args, env=env, timeout=timeout, text=True, capture_output=True)
    if r.returncode:
        raise RuntimeError(f"{args[0]} failed: {r.stderr[-3000:]}")
    return r.stdout

def linked(p, env):
    for line in run(["ldd",str(p)],env).splitlines():
        if "not found" in line:
            raise RuntimeError(f"{p}: {line}")
        m = re.match(r"\s*(\S+)\s+=>\s+(/\S+)\s+\(",line)
        if m:
            yield m[1],Path(m[2])
        else:
            m = re.match(r"\s*(/\S+)\s+\(",line)
            if m:
                loc=Path(m[1])
                yield loc.name,loc
            elif "=>" in line:
                raise RuntimeError("Unexpected linkage: "+line)

def libraries(root):
    return sorted(p for p in root.rglob("*") if p.is_file()
                  and (p.name.endswith(".so") or ".so." in p.name))

def copy(src,dst):
    src=src.resolve(strict=True)
    if not src.is_file():
        raise RuntimeError("Not a regular file: "+str(src))
    dst.parent.mkdir(parents=True,exist_ok=True)
    if dst.exists():
        if digest(src)!=digest(dst):
            raise RuntimeError("Conflicting library: "+str(dst))
    else:
        shutil.copyfile(src,dst)

def package_info(path, original):
    resolved=path.resolve(strict=True)
    names=[str(path),str(resolved)]
    for n in tuple(names):
        if n.startswith("/usr/lib/"):
            names.append(n.removeprefix("/usr"))
        elif n.startswith("/lib/"):
            names.append("/usr"+n)
    for n in dict.fromkeys(names):
        result=subprocess.run(["dpkg-query","-S",n],text=True,capture_output=True)
        if result.returncode:
            continue
        owners={line.split(": ",1)[0] for line in result.stdout.splitlines()
                if ": " in line and not line.startswith("diversion")}
        if len(owners)!=1:
            continue
        fmt="\t".join("$"+"{"+x+"}" for x in
                      ("binary:Package","Version","source:Package","source:Version"))
        row=run(["dpkg-query","-W","-f="+fmt,owners.pop()]).split("\t")
        if len(row)!=4 or not all(row):
            raise RuntimeError("Missing package provenance")
        package,version,source,source_version=row
        if original.get(package)!=version:
            raise RuntimeError("Build/qualification package version mismatch: "+package)
        return dict(package=package,version=version,sourcePackage=source,
                    sourceVersion=source_version,originalPath=str(resolved))
    raise RuntimeError("No package provenance: "+str(path))

def assemble(artifact,root):
    artifact=artifact.resolve(strict=True)
    root=root.absolute()
    if (artifact/"upstream-commit.txt").read_text().strip()!=REVISION:
        raise RuntimeError("Unexpected upstream revision")
    hashes={}
    for line in (artifact/"SHA256SUMS").read_text().splitlines():
        sha,name=line.split()
        if name not in ("vlc-source.tar.xz","vlc-candidate.tar.gz") or name in hashes:
            raise RuntimeError("Unexpected artifact inventory")
        if digest(artifact/name)!=sha:
            raise RuntimeError("Artifact hash mismatch: "+name)
        hashes[name]=sha
    if len(hashes)!=2:
        raise RuntimeError("Incomplete artifact")
    original=dict(line.split("\t",1) for line in
                  (artifact/"build-host-packages.txt").read_text().splitlines())
    root.mkdir(parents=True)
    with tempfile.TemporaryDirectory(prefix="dk-vlc-upstream-") as temp:
        prefix=Path(temp)
        with tarfile.open(artifact/"vlc-candidate.tar.gz") as archive:
            archive.extractall(prefix,filter="data")
        for name in ("libvlc.so.5","libvlccore.so.9"):
            p=prefix/"lib"/name
            if not p.resolve(strict=True).is_relative_to(prefix):
                raise RuntimeError("Core alias escapes candidate")
            copy(p,root/"lib"/name)
        plugins=prefix/"lib/vlc/plugins"
        # VideoLAN installs shared support libraries (for example
        # libvlc_pulse.so.0) in lib/vlc, separate from the plugin tree.
        # Preserve their SONAME aliases as regular private files before ldd.
        for p in libraries(prefix/"lib"):
            if p.is_relative_to(plugins) or p.parent==prefix/"lib":
                continue
            if not p.resolve(strict=True).is_relative_to(prefix):
                raise RuntimeError("Support library escapes candidate: "+str(p))
            with p.open("rb") as stream:
                if stream.read(4)!=b"\x7fELF":
                    raise RuntimeError("Invalid support library: "+str(p))
            copy(p,root/"lib"/p.name)
        for p in sorted(plugins.rglob("*_plugin.so")):
            if not p.resolve(strict=True).is_relative_to(prefix):
                raise RuntimeError("Plugin escapes candidate")
            copy(p,root/"plugins"/p.relative_to(plugins))
        if not libraries(root/"plugins"):
            raise RuntimeError("No compiled plugins")
    env=dict(os.environ,LC_ALL="C",LD_LIBRARY_PATH=str(root/"lib"),
             VLC_PLUGIN_PATH=str(root/"plugins"))
    for key in ("LD_PRELOAD","LD_AUDIT","VLC_DATA_PATH","PYTHONPATH","PYTHONHOME",
                "PYTHON_VLC_LIB_PATH","PYTHON_VLC_MODULE_PATH"):
        env.pop(key,None)
    deps={}
    host=set()
    for p in libraries(root):
        for name,loc in linked(p,env):
            if not re.fullmatch(r"[A-Za-z0-9_+.-]+\.so(?:\.[A-Za-z0-9_.-]+)?",name):
                raise RuntimeError("Unexpected SONAME: "+name)
            if loc.resolve().is_relative_to(root):
                continue
            if name in HOST_ABI:
                host.add(name)
                continue
            if name.startswith(("libvlc.so","libvlccore.so")) or name.endswith("_plugin.so"):
                raise RuntimeError("Unexpected external VLC module: "+name)
            info=package_info(loc,original)
            dest=root/"lib"/name
            copy(loc,dest)
            info["sha256"]=digest(dest)
            if name in deps and deps[name]!=info:
                raise RuntimeError("Conflicting dependency: "+name)
            deps[name]=info
    for p in libraries(root):
        for name,loc in linked(p,env):
            if not loc.resolve().is_relative_to(root) and name not in HOST_ABI:
                raise RuntimeError("External linked dependency: "+name)
    review=root/"review"
    review.mkdir()
    for name in ("vlc-source.tar.xz","config.log","vlc-linkage.txt",
                 "build-host-packages.txt","upstream-commit.txt","SHA256SUMS","decode.c"):
        shutil.copyfile(artifact/name,review/name)
    notices=review/"dependency-notices"
    notices.mkdir()
    for package in sorted({v["package"] for v in deps.values()}):
        p=Path("/usr/share/doc")/package.split(":")[0]/"copyright"
        if not p.is_file():
            raise RuntimeError("Missing dependency copyright notice: "+package)
        shutil.copyfile(p,notices/(package.replace(":","_")+".txt"))
    report=dict(upstream="https://github.com/videolan/vlc",revision=REVISION,
                version="3.0.24",architecture="amd64",hostABI=sorted(host),
                dependencies=deps,artifactHashes=hashes,redistributionReviewed=False,
                standaloneAccepted=False,
                nativeHashes={p.relative_to(root).as_posix():digest(p) for p in libraries(root)})
    (review/"candidate.json").write_text(json.dumps(report,indent=2,sort_keys=True)+"\n")
    return env

def require_stream_information(result, audio_only=False):
    info=result.get("mediaInformation") or {}
    tracks=info.get("tracks") or []
    audio=any(t.get("type")=="audio" and t.get("channels",0) and t.get("sampleRate",0) and t.get("fourcc") for t in tracks)
    video=any(t.get("type")=="video" and t.get("width")==160 and t.get("height")==90 and t.get("fourcc") for t in tracks)
    if not audio or not audio_only and not video:
        raise RuntimeError("Missing native stream information: "+str(info))

def qualify(app,env,extended=False):
    app=app.resolve(strict=True)
    root=app/"vlc-runtime"
    env.update(PYTHON_VLC_LIB_PATH=str(root/"lib/libvlc.so.5"),
               PYTHON_VLC_MODULE_PATH=str(root/"plugins"))
    results={}
    with tempfile.TemporaryDirectory(prefix="dk-vlc-fixtures-") as temp:
        for suffix,video,audio in FIXTURES:
            sample=Path(temp)/("sample."+suffix)
            run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error",
                 "-f","lavfi","-i","testsrc2=size=160x90:rate=24",
                 "-f","lavfi","-i","sine=frequency=440:sample_rate=48000",
                 "-t","3","-c:v",video,"-c:a",audio,str(sample)])
            modes=("--verify-private","--verify-private-memory") if suffix=="mkv" else ("--verify-private",)
            for mode in modes:
                data=json.loads(run(["python3","-I",str(app/"docs/continuous-disc-vlc.py"),
                                     mode,str(sample)],env,30))
                result=data.get("result") or {}
                if (not data.get("ok") or not result.get("version","").startswith("3.0.24")
                    or result.get("input")!="inherited-file-descriptor"
                    or result.get("decodedVideo",0)<12 or result.get("decodedAudio",0)<1
                    or (mode.endswith("memory") and result.get("distinctMemoryFrames",0)<3)):
                    raise RuntimeError(f"{suffix} {mode}: {data}")
                require_stream_information(result)
                key=suffix+("-memory" if mode.endswith("memory") else "")
                results[key]=result
                print(key,json.dumps(result),flush=True)
        for suffix,codec in (("mp3","libmp3lame"),("flac","flac"),("wav","pcm_s16le"),("m4a","aac"),("opus","libopus")):
            sample=Path(temp)/("audio."+suffix)
            run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-f","lavfi","-i","sine=frequency=440:sample_rate=48000","-t","3","-vn","-c:a",codec,str(sample)])
            data=json.loads(run(["python3","-I",str(app/"docs/continuous-disc-vlc.py"),"--verify-private-audio",str(sample)],env,30))
            result=data.get("result") or {}
            if not data.get("ok") or not result.get("version","").startswith("3.0.24") or result.get("input")!="inherited-file-descriptor" or result.get("audioOnly") is not True or result.get("decodedAudio",0)<1 or result.get("decodedVideo")!=0:
                raise RuntimeError(f"{suffix} audio-only: {data}")
            require_stream_information(result,True)
            results[suffix+"-audio"]=result
            print(suffix+"-audio",json.dumps(result),flush=True)
    (root/"review/worker-decode.json").write_text(json.dumps(results,indent=2)+"\n")
    if extended:
        # Maintainer-only opt-in: never silently treat absent encoders or
        # decoding plugins as success. Keep original qualification intact.
        extra={}
        with tempfile.TemporaryDirectory(prefix="dk-vlc-silent-") as temp:
            for name,suffix,codec,muxer in (("vp8-ivf","ivf","libvpx","ivf"),("vp9-ivf","ivf","libvpx-vp9","ivf"),
                                          ("mpeg2-elementary","m2v","mpeg2video","mpeg2video"),
                                          ("nut","nut","mpeg4","nut"),("y4m","y4m","rawvideo","yuv4mpegpipe"),
                                          ("h264","mp4","libx264","mp4"),("hevc","mp4","libx265","mp4"),
                                          ("av1","ivf","libaom-av1","ivf")):
                sample=Path(temp)/(name+"."+suffix)
                run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-f","lavfi","-i","testsrc2=size=160x90:rate=24",
                     "-t","3","-an","-c:v",codec,"-f",muxer,str(sample)],timeout=90)
                data=json.loads(run(["python3","-I",str(app/"docs/continuous-disc-vlc.py"),"--verify-private-video",str(sample)],env,30))
                result=data.get("result") or {}
                tracks=result.get("mediaInformation",{}).get("tracks",[])
                if (not data.get("ok") or not result.get("version","").startswith("3.0.24") or result.get("input")!="inherited-file-descriptor"
                    or result.get("videoOnly") is not True or result.get("decodedVideo",0)<12 or result.get("decodedAudio")!=0
                    or not any(t.get("type")=="video" and t.get("width")==160 and t.get("height")==90 and t.get("fourcc") for t in tracks)):
                    raise RuntimeError(f"{name} silent video: {data}")
                extra[name]=result
                print(name,json.dumps(result),flush=True)
        (root/"review/extended-video-decode.json").write_text(json.dumps(extra,indent=2)+"\n")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--artifact",type=Path,required=True)
    parser.add_argument("--app",type=Path,required=True)
    parser.add_argument("--extended",action="store_true",help="Also require additional silent-video decoder fixtures")
    args=parser.parse_args()
    env=assemble(args.artifact,args.app/"vlc-runtime")
    qualify(args.app,env,args.extended)
    print("Private review candidate assembled and worker decode passed; not a standalone release.")
