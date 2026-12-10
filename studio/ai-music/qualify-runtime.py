#!/usr/bin/env python3
"""Runner-only offline API and actual song inference qualification."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import secrets
import socket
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
    parser.add_argument("--generate",action="store_true")
    a=parser.parse_args()
    source=a.source.resolve(strict=True)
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
    env={**os.environ,"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_DATASETS_OFFLINE":"1","HF_HUB_DISABLE_TELEMETRY":"1","ACESTEP_API_KEY":token,
         "ACESTEP_CONFIG_PATH":"acestep-v15-turbo","ACESTEP_LM_MODEL_PATH":"acestep-5Hz-lm-1.7B","ACESTEP_LM_BACKEND":"pt","ACESTEP_INIT_LLM":"true","ACESTEP_NO_INIT":"true",
         "ACESTEP_DEVICE":"cpu","ACESTEP_USE_FLASH_ATTENTION":"false","ACESTEP_COMPILE_MODEL":"false","ACESTEP_OFFLOAD_TO_CPU":"false","ACESTEP_OFFLOAD_DIT_TO_CPU":"false","PYTHONNOUSERSITE":"1"}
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
    result={"networkIsolated":True,"apiReady":False,"songGenerated":False,"runtimeReady":False,"device":"cpu"}
    log=a.report.with_suffix(".log")
    a.report.write_text(json.dumps(result,indent=2)+"\n")
    with log.open("wb") as output:
        proc=subprocess.Popen([sys.executable,"-m","acestep.api_server","--host","127.0.0.1","--port",str(port),"--no-init"],cwd=source,env=env,stdout=output,stderr=subprocess.STDOUT)
        try:
            deadline=time.monotonic()+180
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
            result["apiReady"]=True
            a.report.write_text(json.dumps(result,indent=2)+"\n")
            print("Offline authenticated API health passed (no model inference yet)",flush=True)
            if not a.generate:
                return
            job=rpc("/release_task",{"sample_mode":True,"sample_query":"Original English folk song about a quiet morning, gentle singing and acoustic guitar, piano and light drums","thinking":True,"task_type":"text2music","batch_size":1,"audio_duration":10,"audio_format":"wav","vocal_language":"en","lm_backend":"pt","inference_steps":8})
            task=job["task_id"]
            deadline=time.monotonic()+1200
            while time.monotonic()<deadline:
                if proc.poll() is not None:
                    raise RuntimeError("ACE-Step process exited during generation")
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
                    if not isinstance(lyrics,str) or len(lyrics.strip())<10 or lyrics.strip().lower()=="[instrumental]":
                        raise RuntimeError("Automatic lyrics not reported")
                    ref=item["file"]
                    url=urllib.parse.urlsplit(ref)
                    if url.scheme or url.netloc or url.path!="/v1/audio" or url.fragment:
                        raise RuntimeError("Unexpected output reference")
                    audio=request(ref,limit=64*1024*1024)
                    track=a.report.with_name("generated-song.wav")
                    track.write_bytes(audio)
                    import soundfile
                    import numpy as np
                    samples,rate=soundfile.read(track,always_2d=True)
                    duration=len(samples)/rate
                    rms=float(np.sqrt(np.mean(samples**2)))
                    if not 5<=duration<=30 or not np.isfinite(samples).all() or not math.isfinite(rms) or rms<0.0001:
                        raise RuntimeError("Invalid or silent generated audio")
                    result.update(songGenerated=True,lyricsReported=True,durationSeconds=duration,sampleRate=rate,channels=samples.shape[1],rms=rms,audioSha256=hashlib.sha256(audio).hexdigest())
                    print("Actual offline generated waveform:",duration,"seconds",flush=True)
                    break
                time.sleep(5)
            else:
                raise RuntimeError("CPU song qualification timed out")
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=20)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
            a.report.write_text(json.dumps(result,indent=2)+"\n")
if __name__=="__main__":
    main()
