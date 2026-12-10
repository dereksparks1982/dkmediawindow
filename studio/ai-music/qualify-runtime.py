#!/usr/bin/env python3
"""Runner-only offline API and actual song inference qualification."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import secrets
import signal
import socket
import traceback
import subprocess
import sys
import time
import urllib.request
import urllib.parse
import wave

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("report",type=Path)
    parser.add_argument("--generate",action="store_true",help="Legacy automatic-mode qualification")
    parser.add_argument("--mode",choices=("health","instrumental","automatic","custom"),default="health")
    parser.add_argument("--seconds",type=int,default=480)
    parser.add_argument("--threads",type=int,default=4)
    a=parser.parse_args()
    source=a.source.resolve(strict=True)
    if a.generate:
        a.mode="automatic"
    if not 30<=a.seconds<=1200 or not 1<=a.threads<=8:
        parser.error("Invalid bounded test settings")
    a.report.parent.mkdir(parents=True,exist_ok=True)
    # Prove the build host network namespace has no external route.
    with socket.socket() as sock:
        sock.settimeout(2)
        try:
            sock.connect(("1.1.1.1",443))
        except OSError:
            pass
        else:
            raise RuntimeError("Qualification requires an isolated network namespace")
    with socket.socket() as listener:
        listener.bind(("127.0.0.1",0))
        port=listener.getsockname()[1]
    token=secrets.token_hex(32)
    tmp=a.report.parent / ("scratch-"+a.mode)
    tmp.mkdir(exist_ok=True)
    direct=a.mode in ("instrumental","custom")
    env={**os.environ,"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_DATASETS_OFFLINE":"1","HF_HUB_DISABLE_TELEMETRY":"1","ACESTEP_API_KEY":token,
         "ACESTEP_CONFIG_PATH":"acestep-v15-turbo","ACESTEP_LM_MODEL_PATH":"acestep-5Hz-lm-1.7B","ACESTEP_LM_BACKEND":"pt","ACESTEP_INIT_LLM":"false" if direct else "true","ACESTEP_NO_INIT":"true",
         "ACESTEP_DEVICE":"cpu","ACESTEP_USE_FLASH_ATTENTION":"false","ACESTEP_COMPILE_MODEL":"false","ACESTEP_OFFLOAD_TO_CPU":"false","ACESTEP_OFFLOAD_DIT_TO_CPU":"false","PYTHONNOUSERSITE":"1","PYTHONUNBUFFERED":"1",
         "ACESTEP_API_WORKERS":"1","ACESTEP_QUEUE_WORKERS":"1","ACESTEP_TMPDIR":str(tmp.resolve()),
         "OMP_NUM_THREADS":str(a.threads),"MKL_NUM_THREADS":str(a.threads),"OPENBLAS_NUM_THREADS":str(a.threads),"TOKENIZERS_PARALLELISM":"false"}
    for key in ("ACESTEP_CONFIG_PATH2","ACESTEP_CONFIG_PATH3","HTTP_PROXY","HTTPS_PROXY","ALL_PROXY","http_proxy","https_proxy","all_proxy"):
        env.pop(key,None)
    base="http://127.0.0.1:"+str(port)
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    def request(path,payload=None,limit=4*1024*1024):
        data=None if payload is None else json.dumps(payload).encode()
        req=urllib.request.Request(base+path,data=data,headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"})
        with opener.open(req,timeout=15) as response:
            result=response.read(limit+1)
        if len(result)>limit:
            raise RuntimeError("API response exceeds bound")
        return result
    def rpc(path,payload):
        msg=json.loads(request(path,payload))
        if msg.get("code")!=200 or msg.get("error"):
            raise RuntimeError("API rejected "+path)
        return msg["data"]
    result={"networkIsolated":True,"apiReady":False,"songGenerated":False,"runtimeReady":False,"device":"cpu","mode":a.mode,"phase":"launch","threads":a.threads}
    log=a.report.with_suffix(".log")
    started=time.monotonic()
    def checkpoint(phase,**fields):
        result.update(phase=phase,elapsedSeconds=round(time.monotonic()-started,2),**fields)
        part=a.report.with_suffix(".tmp")
        part.write_text(json.dumps(result,indent=2)+"\n")
        part.replace(a.report)
        print("Qualification:",phase,"elapsed:",result["elapsedSeconds"],flush=True)
    def stop_signal(signum,frame):
        raise InterruptedError("Qualification terminated by signal "+str(signum))
    signal.signal(signal.SIGTERM,stop_signal)
    checkpoint("launch")
    with log.open("wb") as output:
        proc=subprocess.Popen([sys.executable,"-m","acestep.api_server","--host","127.0.0.1","--port",str(port),"--no-init"],cwd=source,env=env,stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
        try:
            checkpoint("api-start",enginePid=proc.pid)
            deadline=time.monotonic()+120
            while time.monotonic()<deadline:
                if proc.poll() is not None:
                    raise RuntimeError("ACE-Step server exited")
                try:
                    health=json.loads(request("/health"))
                    if health.get("status")=="ok" or health.get("data",{}).get("status")=="ok":
                        break
                except (OSError,ValueError):
                    pass
                time.sleep(2)
            else:
                raise RuntimeError("ACE-Step offline API did not start")
            checkpoint("api-ready",apiReady=True)
            if a.mode=="health":
                checkpoint("health-complete")
                return
            payload={"thinking":not direct,"task_type":"text2music","batch_size":1,"audio_duration":10,"audio_format":"wav","vocal_language":"en","lm_backend":"pt","inference_steps":8,"use_random_seed":False,"seed":42,"use_cot_caption":False,"use_cot_language":False}
            if a.mode=="automatic":
                # Upstream sample mode replaces audio_duration with its own LM metadata.
                # Request a short original jingle explicitly; record actual duration.
                payload.update(sample_mode=True,sample_query="Create an original ten-second English folk jingle, one short couplet, gentle singing and acoustic guitar, no long intro or outro")
            else:
                payload.update(sample_mode=False,prompt="Original short acoustic guitar and piano folk jingle, steady tempo",lyrics="[Instrumental]" if a.mode=="instrumental" else "[Verse]\nMorning light across the hill\nA quiet song, the world is still")
            checkpoint("submit")
            job=rpc("/release_task",payload)
            task=job["task_id"]
            checkpoint("poll",taskId=task)
            deadline=time.monotonic()+a.seconds
            last_heartbeat=0
            while time.monotonic()<deadline:
                if proc.poll() is not None:
                    raise RuntimeError("ACE-Step process exited during generation")
                if time.monotonic()-last_heartbeat>=30:
                    checkpoint("poll",taskId=task,engineLogBytes=log.stat().st_size)
                    last_heartbeat=time.monotonic()
                rows=rpc("/query_result",{"task_id_list":[task]})
                if len(rows)!=1 or rows[0]["task_id"]!=task:
                    raise RuntimeError("Unexpected job response")
                row=rows[0]
                if row["status"]==2:
                    raise RuntimeError("ACE-Step reported failed generation")
                if row["status"]==1:
                    outputs=json.loads(row["result"])
                    if len(outputs)!=1 or outputs[0].get("status")!=1:
                        raise RuntimeError("Invalid generation output")
                    item=outputs[0]
                    lyrics=item.get("lyrics","")
                    if a.mode=="automatic" and (not isinstance(lyrics,str) or len(lyrics.strip())<10 or lyrics.strip().lower()=="[instrumental]"):
                        raise RuntimeError("Automatic lyrics not reported")
                    ref=item["file"]
                    url=urllib.parse.urlsplit(ref)
                    if url.scheme or url.netloc or url.path!="/v1/audio" or url.fragment:
                        raise RuntimeError("Unexpected output reference")
                    audio=request(ref,limit=64*1024*1024)
                    checkpoint("decode",taskId=task)
                    track=a.report.with_name("generated-"+a.mode+".wav")
                    track.write_bytes(audio)
                    import soundfile
                    import numpy as np
                    samples,rate=soundfile.read(track,always_2d=True)
                    duration=len(samples)/rate
                    rms=float(np.sqrt(np.mean(samples**2)))
                    max_duration=180 if a.mode=="automatic" else 30
                    if not 5<=duration<=max_duration or not np.isfinite(samples).all() or not math.isfinite(rms) or rms<0.0001:
                        raise RuntimeError("Invalid or silent generated audio")
                    checkpoint("generation-complete",songGenerated=True,decoded=True,lyricsReported=bool(isinstance(lyrics,str) and lyrics.strip()),durationSeconds=duration,sampleRate=rate,channels=samples.shape[1],rms=rms,audioSha256=hashlib.sha256(audio).hexdigest())
                    print("Actual offline generated waveform:",duration,"seconds",flush=True)
                    break
                time.sleep(5)
            else:
                raise RuntimeError("CPU song qualification timed out")
        except BaseException as error:
            checkpoint("failed",failedPhase=result["phase"],error=str(error)[:1000])
            traceback.print_exc()
            raise
        finally:
            # Kill the process group, not merely the Python parent. The outer
            # PID-namespace watchdog is a second independent hard deadline.
            try:
                os.killpg(proc.pid,signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                pass
            try:
                os.killpg(proc.pid,signal.SIGKILL)
            except ProcessLookupError:
                pass
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                print("Engine group requires outer watchdog",file=sys.stderr,flush=True)
            # Include the last lines in hosted logs even if artifact upload fails.
            with log.open("rb") as tail:
                tail.seek(max(0,log.stat().st_size-16000))
                print(tail.read().decode("utf-8",errors="replace"),flush=True)
if __name__=="__main__":
    main()
