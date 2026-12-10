#!/usr/bin/env python3
"""Exercise the actual packaged launcher/Unix socket, including relocation.
Qualification evidence only. No readiness manifest or rights approval is created.
"""
import argparse
import array
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit, parse_qs

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(REPO/"maintenance"))
from ai_music_runtime import verify, digest, TRANSPORT

class UnixHTTP(http.client.HTTPConnection):
    def __init__(self, endpoint):
        super().__init__("localhost",timeout=15)
        self.endpoint=str(endpoint)
    def connect(self):
        self.sock=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect(self.endpoint)

def atomic_json(path, value):
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value,indent=2)+"\n")
    tmp.replace(path)

def terminate(proc):
    if proc.poll() is None:
        try:
            os.killpg(proc.pid,signal.SIGTERM)
        except ProcessLookupError:
            pass
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(proc.pid,signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait(timeout=10)

def check_song(root, mode, ffmpeg, lib, evidence, seconds):
    with tempfile.TemporaryDirectory(prefix="dkmusic-") as td:
        private=Path(td)
        endpoint=private/"api.sock"
        token=secrets.token_hex(32)
        env={"PATH":str(root/"bin"),"HOME":str(private),"TMPDIR":str(private),
             "LANG":"C.UTF-8","DK_MUSIC_JOB":str(private),"DK_MUSIC_SOCKET":str(endpoint),
             "DK_MUSIC_HOST_NETNS":os.readlink("/proc/self/ns/net"),
             "ACESTEP_API_KEY":token,"ACESTEP_TMPDIR":str(private/"tmp"),
             "ACESTEP_CONFIG_PATH":"acestep-v15-turbo","ACESTEP_LM_MODEL_PATH":"acestep-5Hz-lm-1.7B",
             "ACESTEP_INIT_LLM":"true" if mode=="automatic" else "false",
             "ACESTEP_API_WORKERS":"1","OMP_NUM_THREADS":"4","MKL_NUM_THREADS":"4",
             "OPENBLAS_NUM_THREADS":"4","TOKENIZERS_PARALLELISM":"false"}
        def request(route,payload=None,auth=True):
            c=UnixHTTP(endpoint)
            try:
                c.request("GET" if payload is None else "POST",route,
                    None if payload is None else json.dumps(payload),
                    {"Content-Type":"application/json",**({"Authorization":"Bearer "+token} if auth else {})})
                response=c.getresponse()
                raw=response.read(4*1024*1024+1)
                if len(raw)>4*1024*1024 or response.status!=200:
                    raise RuntimeError("Engine HTTP "+str(response.status))
                return json.loads(raw)
            finally:
                c.close()
        def rpc(route,payload):
            r=request(route,payload)
            if r.get("code")!=200 or r.get("error"):
                raise RuntimeError("Engine rejected "+route)
            return r["data"]
        report={"mode":mode,"songGenerated":False,"decoded":False,"phase":"starting"}
        record=evidence/(mode+".json")
        log=evidence/(mode+".log")
        atomic_json(record,report)
        with log.open("wb") as output:
            proc=subprocess.Popen([str(root/"bin/dk-ace-step-offline")],cwd=root,env=env,
                stdin=subprocess.DEVNULL,stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
            try:
                deadline=time.monotonic()+120
                while time.monotonic()<deadline:
                    if proc.poll() is not None:
                        raise RuntimeError("Packaged launcher exited")
                    try:
                        health=request("/health")
                        if health.get("status")=="ok" or health.get("data",{}).get("status")=="ok":
                            break
                    except (OSError,ValueError):
                        pass
                    time.sleep(1)
                else:
                    raise RuntimeError("Packaged API startup timed out")
                if "DK offline network namespace verified" not in log.read_text(errors="replace"):
                    raise RuntimeError("Namespace evidence missing")
                payload={"thinking":mode=="automatic","task_type":"text2music","batch_size":1,
                         "audio_duration":10,"audio_format":"wav","vocal_language":"en","lm_backend":"pt",
                         "inference_steps":8,"seed":42,"use_random_seed":False,"use_cot_caption":False,"use_cot_language":False}
                if mode=="automatic":
                    payload.update(sample_mode=True,sample_query="Original ten-second folk jingle with gentle singing, one short couplet, acoustic guitar, no long intro")
                else:
                    payload.update(prompt="Original ten-second folk jingle, acoustic guitar and piano",
                       lyrics="[Instrumental]" if mode=="instrumental" else "[Verse]\nMorning light across the hill\nA quiet song, the world is still")
                task=rpc("/release_task",payload)["task_id"]
                report.update(phase="generating",taskId=task,networkIsolated=True)
                atomic_json(record,report)
                deadline=time.monotonic()+seconds
                last_heartbeat=0
                while time.monotonic()<deadline:
                    if time.monotonic()-last_heartbeat>=30:
                        report.update(engineLogBytes=log.stat().st_size,secondsRemaining=max(0,int(deadline-time.monotonic())))
                        atomic_json(record,report)
                        print(mode,"seconds remaining:",report["secondsRemaining"],flush=True)
                        last_heartbeat=time.monotonic()
                    if proc.poll() is not None:
                        raise RuntimeError("Engine exited during generation")
                    rows=rpc("/query_result",{"task_id_list":[task]})
                    if len(rows)!=1 or rows[0]["task_id"]!=task:
                        raise RuntimeError("Wrong task")
                    row=rows[0]
                    if row["status"]==2:
                        raise RuntimeError("Inference failed")
                    if row["status"]==1:
                        items=json.loads(row["result"])
                        if len(items)!=1 or items[0].get("status")!=1:
                            raise RuntimeError("Invalid engine output")
                        item=items[0]
                        lyrics=item.get("lyrics","")
                        if mode=="automatic" and (not isinstance(lyrics,str) or len(lyrics.strip())<10 or lyrics.strip().lower()=="[instrumental]"):
                            raise RuntimeError("Missing automatic lyrics")
                        url=urlsplit(item["file"])
                        qs=parse_qs(url.query,strict_parsing=True)
                        if url.scheme or url.netloc or url.path!="/v1/audio" or url.fragment or set(qs)!={"path"} or len(qs["path"])!=1:
                            raise RuntimeError("Invalid audio reference")
                        audio=Path(qs["path"][0]).resolve(strict=True)
                        if not audio.is_relative_to(private/"tmp/api_audio") or audio.suffix!=".wav" or not audio.is_file() or not 128<=audio.stat().st_size<=512*1024*1024:
                            raise RuntimeError("Invalid private output")
                        # Decode actual audio with DK's bundled FFmpeg. Mono
                        # float PCM at 16kHz is a bounded QC stream, not export.
                        pcm=subprocess.run([str(ffmpeg),"-v","error","-nostdin","-protocol_whitelist","file","-i",str(audio),"-t","181","-vn","-ac","1","-ar","16000","-f","f32le","pipe:1"],env={"LD_LIBRARY_PATH":str(lib),"LANG":"C.UTF-8"},capture_output=True,check=True,timeout=120).stdout
                        samples=array.array("f");samples.frombytes(pcm)
                        if sys.byteorder!="little":
                            samples.byteswap()
                        duration=len(samples)/16000
                        if not 5<=duration<=(180 if mode=="automatic" else 30) or not all(math.isfinite(x) for x in samples):
                            raise RuntimeError("Invalid decoded audio")
                        rms=math.sqrt(sum(x*x for x in samples)/len(samples))
                        if rms<0.0001:
                            raise RuntimeError("Silent recording")
                        out=evidence/("generated-"+mode+".wav")
                        shutil.copy2(audio,out)
                        report.update(phase="complete",songGenerated=True,decoded=True,durationSeconds=duration,rms=rms,audioSha256=digest(out),lyricsReported=bool(lyrics))
                        atomic_json(record,report)
                        return report
                    time.sleep(3)
                raise RuntimeError("Packaged generation timed out")
            except BaseException as error:
                report.update(phase="failed",error=str(error)[:1000])
                atomic_json(record,report)
                raise
            finally:
                terminate(proc)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("payload",type=Path)
    p.add_argument("app",type=Path,help="Existing DK runtime resources/app containing bundled FFmpeg")
    p.add_argument("evidence",type=Path)
    p.add_argument("--seconds",type=int,default=900)
    p.add_argument("--review-decoder",type=Path,help="Maintainer candidate review only: external FFmpeg; cannot seal runtime")
    p.add_argument("--modes",nargs="+",choices=("instrumental","custom","automatic"),default=["instrumental","custom","automatic"])
    a=p.parse_args()
    root=a.payload.resolve(strict=True);app=a.app.resolve(strict=True);evidence=a.evidence.resolve()
    if evidence.is_relative_to(root) or not 30<=a.seconds<=3600:
        p.error("Evidence must be outside payload; bounded generation duration required")
    if (root/"READY.json").exists():
        p.error("Qualify an unpublished candidate")
    evidence.mkdir(parents=True,exist_ok=False)
    identity=verify(root,ready=False)
    ffmpeg=a.review_decoder.resolve(strict=True) if a.review_decoder else app/"bin/ffmpeg"
    lib=Path("/nonexistent") if a.review_decoder else app/"lib"
    if not ffmpeg.is_file():
        raise RuntimeError("Bundled DK FFmpeg is required")
    with tempfile.TemporaryDirectory(prefix=".dk-music-relocation-",dir=root.parent) as td:
        relocated=Path(td)/"relocated runtime"
        root.rename(relocated)
        try:
            if verify(relocated,ready=False)!=identity:
                raise RuntimeError("Relocation inventory mismatch")
            tests={}
            failures={}
            modes=list(dict.fromkeys(a.modes))
            def report_progress(verified=False):
                passed={mode for mode,row in tests.items()
                        if row.get("songGenerated") is True and row.get("decoded") is True}
                complete=(verified and passed=={"instrumental","custom","automatic"}
                          and not failures and not a.review_decoder)
                report={"inventorySha256":identity,"transport":TRANSPORT,
                        "networkIsolated":bool(tests) and all(row.get("networkIsolated") is True for row in tests.values()),
                        "relocationVerified":verified,"tests":tests,"failures":failures,
                        "requestedModes":modes,"passedModes":sorted(passed),
                        "releaseQualification":complete,
                        "decoder":"DK bundled FFmpeg" if not a.review_decoder else "maintainer review FFmpeg"}
                atomic_json(evidence/"candidate-qualification.json",report)
                if complete:
                    atomic_json(evidence/"qualification.json",report)
            report_progress()
            for mode in modes:
                print("Qualifying packaged mode:",mode,flush=True)
                try:
                    tests[mode]=check_song(relocated,mode,ffmpeg,lib,evidence,a.seconds)
                except Exception as error:
                    failures[mode]=str(error)[:1000]
                    record=evidence/(mode+".json")
                    if record.is_file():
                        tests[mode]=json.loads(record.read_text())
                    else:
                        tests[mode]={"mode":mode,"songGenerated":False,"decoded":False,
                                     "phase":"failed","error":failures[mode]}
                    print("Mode failed:",mode,failures[mode],flush=True)
                report_progress()
            if verify(relocated,ready=False)!=identity:
                raise RuntimeError("Runtime changed during inference")
            report_progress(verified=True)
            if failures:
                raise RuntimeError("Packaged inference failed in: "+", ".join(failures))
        finally:
            relocated.rename(root)
    print("Packaged inference qualification evidence written. Redistribution review remains separate.",flush=True)

if __name__=="__main__":
    main()
