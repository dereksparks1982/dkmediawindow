#!/usr/bin/env python3
"""Internal production worker: read-only song loudness and peak analysis.
Uses the actual pinned pyloudnorm package and the application's own FFmpeg.
No automatic gain changes, network requests or third-party services.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import os
import subprocess
import tempfile

MAX_DURATION = 660
MAX_RATE = 48000

def measure(samples, rate):
    import numpy as np
    import pyloudnorm
    from scipy.signal import resample_poly
    if samples.ndim!=2 or samples.shape[1] not in (1,2):
        raise ValueError("Mono or stereo input required")
    if rate<8000 or rate>MAX_RATE or len(samples)<math.ceil(.4*rate) or len(samples)>MAX_DURATION*rate:
        raise ValueError("Unsupported recording duration or sample rate")
    if not np.isfinite(samples).all():
        raise ValueError("Invalid audio samples")
    peak=float(np.max(np.abs(samples)))
    rms=float(np.sqrt(np.mean(samples.astype(np.float64)**2)))
    loudness=float(pyloudnorm.Meter(rate).integrated_loudness(samples))
    if not math.isfinite(loudness) or peak<=0:
        raise ValueError("Silent or below-gate recording")
    # Four-times oversampled estimate. This is not a certified true-peak meter.
    # Process channels separately to limit memory on low-memory workstations.
    over_peak=peak
    for ch in range(samples.shape[1]):
        channel=resample_poly(samples[:,ch],4,1)
        over_peak=max(over_peak,float(np.max(np.abs(channel))))
        del channel
    peak_db=20*math.log10(peak)
    estimated_true=20*math.log10(over_peak)
    return {"schema":1,"algorithm":"ITU-R BS.1770-4 / pyloudnorm",
        "durationSeconds":len(samples)/rate,"sampleRate":rate,"channels":samples.shape[1],
        "integratedLufs":round(loudness,3),"samplePeakDbfs":round(peak_db,3),
        "estimatedTruePeakDbtp":round(estimated_true,3),"truePeakCertified":False,
        "rmsDbfs":round(20*math.log10(rms),3),
        "samplesAtOrAboveFullScale":int(np.count_nonzero(np.abs(samples)>=1)),
        "gainToMinus14LufsDb":round(-14-loudness,3),
        "maximumGainToEstimatedMinus1Dbtp":round(-1-estimated_true,3),
        "originalUnmodified":True}

def analyse(app,source,report):
    import numpy as np
    app=app.resolve(strict=True)
    source=source.resolve(strict=True)
    report=report.absolute()
    if not source.is_file() or source==report or report.exists() or report.is_symlink():
        raise ValueError("Require existing audio and a new report path")
    ffmpeg=app/"bin/ffmpeg";ffprobe=app/"bin/ffprobe"
    if not ffmpeg.is_file() or not ffprobe.is_file():
        raise RuntimeError("Bundled DK audio tools required")
    env={"LD_LIBRARY_PATH":str(app/"lib"),"LANG":"C.UTF-8"}
    probe=subprocess.run([str(ffprobe),"-v","error","-protocol_whitelist","file","-select_streams","a:0","-show_entries","stream=channels,sample_rate:format=duration","-of","json",str(source)],env=env,capture_output=True,check=True,timeout=30)
    info=json.loads(probe.stdout)
    stream=info["streams"][0];channels=int(stream["channels"])
    duration=float(info["format"]["duration"])
    if channels not in (1,2) or not math.isfinite(duration) or not .4<=duration<=MAX_DURATION:
        raise ValueError("Unsupported source")
    # 48 kHz is a useful analysis rate; never modify or replace the source.
    rate=min(MAX_RATE,int(stream["sample_rate"]))
    if rate<8000:raise ValueError("Unsupported source rate")
    with tempfile.TemporaryDirectory(prefix="dkmusic-qc-") as td:
        raw=Path(td)/"audio.f32"
        subprocess.run([str(ffmpeg),"-v","error","-nostdin","-protocol_whitelist","file","-i",str(source),"-map","0:a:0","-vn","-sn","-dn","-ar",str(rate),"-ac",str(channels),"-t",str(MAX_DURATION+1),"-f","f32le",str(raw)],env=env,check=True,timeout=180)
        if raw.stat().st_size>MAX_DURATION*rate*channels*4 or raw.stat().st_size%(channels*4):
            raise ValueError("Invalid decoded audio size")
        data=np.memmap(raw,dtype="<f4",mode="r").reshape(-1,channels)
        result=measure(data,rate)
        del data
    with source.open("rb") as f:
        result["sourceSha256"]=hashlib.file_digest(f,"sha256").hexdigest()
    with report.open("x",encoding="utf-8") as f:
        json.dump(result,f,indent=2,allow_nan=False);f.write("\n")
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("app","source","report"):p.add_argument(name,type=Path)
    a=p.parse_args()
    analyse(a.app,a.source,a.report)

if __name__=="__main__":main()
