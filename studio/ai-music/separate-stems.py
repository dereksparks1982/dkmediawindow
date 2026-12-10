#!/usr/bin/env python3
"""Internal Demucs worker. Offline, fixed local weights; no downloader."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import wave

PIN = "e976d93ecc3865e5757426930257e200846a520a"
WEIGHT = "955717e8-8726e21a.th"
STEMS = ("drums", "bass", "other", "vocals")
RATE = 44100
MAX_SECONDS = 360

def digest(file):
    h = hashlib.sha256()
    with file.open("rb") as f:
        for data in iter(lambda: f.read(1024 * 1024), b""):
            h.update(data)
    return h.hexdigest()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--app", required=True, type=Path)
    p.add_argument("--runtime", required=True, type=Path)
    p.add_argument("--job", required=True, type=Path)
    a = p.parse_args()
    app, runtime, job = (x.resolve(strict=True) for x in (a.app, a.runtime, a.job))
    if os.readlink("/proc/self/ns/net") == os.environ.get("DK_STEMS_HOST_NETNS") or not os.environ.get("DK_STEMS_HOST_NETNS"):
        raise RuntimeError("Stem worker requires an isolated network namespace")
    ready = json.loads((runtime / "READY.json").read_text())
    weight = runtime / "models" / WEIGHT
    if (ready.get("schema") != 1 or ready.get("sourceCommit") != PIN
            or ready.get("model") != "htdemucs" or ready.get("redistributionApproved") is not True
            or ready.get("offlineSeparationVerified") is not True
            or weight.resolve(strict=True) != weight
            or digest(weight) != ready.get("weightSha256")
            or not ready["weightSha256"].startswith("8726e21a")):
        raise RuntimeError("Qualified local Demucs weights unavailable")
    import numpy as np
    import torch
    from demucs.pretrained import get_model
    from demucs.apply import apply_model
    torch.set_num_threads(max(1, min(4, os.cpu_count() or 1)))
    source = job / "source.audio"
    if source.resolve(strict=True) != source or source.stat().st_size > 100 * 1024 * 1024:
        raise RuntimeError("Invalid source")
    # Decode a bounded amount using the bundled FFmpeg only, without network.
    decoded = job / "decoded.f32"
    ffmpeg = app / "bin" / "ffmpeg"
    if ffmpeg.resolve(strict=True) != ffmpeg:
        raise RuntimeError("Invalid bundled decoder")
    subprocess.run([str(ffmpeg), "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
                    "-i", str(source), "-map", "0:a:0", "-vn", "-ac", "2", "-ar", str(RATE),
                    "-t", str(MAX_SECONDS + 1), "-f", "f32le", "-n", str(decoded)],
                   check=True, timeout=180)
    size = decoded.stat().st_size
    if size % 8 or not 0 < size <= MAX_SECONDS * RATE * 8:
        raise RuntimeError("Source must be no longer than six minutes")
    mix = torch.from_numpy(np.fromfile(decoded, dtype="<f4").reshape(-1, 2).T.copy())
    decoded.unlink()
    if not torch.isfinite(mix).all():
        raise RuntimeError("Invalid audio samples")
    ref = mix.mean(0)
    mean, std = ref.mean(), ref.std()
    if not torch.isfinite(std) or float(std) < 1e-7:
        raise RuntimeError("Silent or unsupported source")
    # Use the exact local model signature; never call RemoteRepo.
    model = get_model("955717e8", repo=weight.parent)
    if set(model.sources) != set(STEMS) or model.samplerate != RATE or model.audio_channels != 2:
        raise RuntimeError("Unexpected Demucs model contract")
    with torch.inference_mode():
        result = apply_model(model, ((mix - mean) / std)[None], shifts=0,
                             split=True, overlap=.25, device="cpu", num_workers=0,
                             segment=6, progress=True)[0] * std + mean
    if result.shape != (4, 2, mix.shape[-1]) or not torch.isfinite(result).all():
        raise RuntimeError("Invalid separation result")
    rows = {name: result[model.sources.index(name)] for name in STEMS}
    rows["instrumental"] = rows["drums"] + rows["bass"] + rows["other"]
    # Preserve relative levels using one shared scale, including the backing mix.
    peak = max(float(x.abs().max()) for x in rows.values())
    gain = min(1.0, .98 / max(peak, 1e-12))
    for name, data in rows.items():
        target = job / (name + ".wav")
        pcm = (data.T.numpy() * gain * 32767).round().clip(-32768, 32767).astype("<i2")
        with target.open("xb") as f:
            with wave.open(f, "wb") as w:
                w.setnchannels(2)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes(pcm.tobytes())
    manifest = {"schema": 1, "sourceCommit": PIN, "model": "htdemucs",
                "weightSha256": ready["weightSha256"], "frames": mix.shape[-1],
                "sampleRate": RATE, "sharedGain": gain, "estimated": True,
                "outputs": {name: digest(job / (name + ".wav")) for name in rows}}
    with (job / "result.json").open("x") as f:
        json.dump(manifest, f)
if __name__ == "__main__":
    main()
