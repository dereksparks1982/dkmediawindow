#!/usr/bin/env python3
"""Exercise upstream mpv's native queue and compare lossless PCM boundaries.

Maintainer-only, synthetic fixtures, no physical audio output or user media.
This does not establish real-time output continuity or Player integration.
"""
import argparse
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import wave

RATE = 48000
LENGTHS = (48017, 57311, 36209)

def fixtures(root):
    files = []
    expected = bytearray()
    for track, count in enumerate(LENGTHS):
        # Distinct, nonzero deterministic samples; unequal non-block-aligned lengths.
        samples = [((i * 131 + track * 7919) % 24001) - 12000 or 1
                   for i in range(count)]
        pcm = struct.pack("<" + "h" * count, *samples)
        file = root / ("track-%d.wav" % track)
        with wave.open(str(file), "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(RATE)
            wav.writeframes(pcm)
        expected.extend(pcm)
        files.append(file)
    return files, bytes(expected)

def compare(expected, actual):
    first = next((i for i, (a,b) in enumerate(zip(expected, actual))
                  if a != b), None)
    if first is None and len(expected) != len(actual):
        first = min(len(expected), len(actual))
    return {"exact": expected == actual, "expected_samples": len(expected)//2,
            "actual_samples": len(actual)//2, "partial_sample": bool(len(actual)%2),
            "first_differing_sample": None if first is None else first//2}

def run(mpv, env, files, expected, root, mode):
    output = root / ("output-" + mode + ".pcm")
    args = [str(mpv), "--no-config", "--load-scripts=no", "--ytdl=no",
            "--autoload-files=no", "--access-references=no", "--no-video",
            "--audio-display=no", "--no-terminal", "--idle=no",
            "--audio-fallback-to-null=no", "--gapless-audio=" + mode,
            "--audio-samplerate=" + str(RATE), "--audio-channels=mono",
            "--audio-format=s16", "--ao=pcm", "--ao-pcm-waveheader=no",
            "--ao-pcm-append=yes", "--ao-pcm-file=" + str(output),
            "--", *map(str, files)]
    result = subprocess.run(args, cwd=root, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                            timeout=30, check=False)
    if result.returncode or not output.is_file():
        return {"mode": mode, "exact": False, "returncode": result.returncode,
                "error": "mpv PCM route failed"}
    if output.stat().st_size > 16 * 1024 * 1024:
        return {"mode": mode, "exact": False, "error": "Unexpected output size"}
    return {"mode": mode, **compare(expected, output.read_bytes())}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--mpv", required=True, type=Path)
    p.add_argument("--libdir", type=Path)
    args = p.parse_args()
    mpv = args.mpv.resolve(strict=True)
    if not mpv.is_file() or not os.access(mpv, os.X_OK):
        p.error("Choose a trusted executable mpv candidate")
    env = dict(os.environ, LC_ALL="C")
    for key in ("LD_PRELOAD", "LD_AUDIT", "LD_LIBRARY_PATH"):
        env.pop(key, None)
    if args.libdir:
        env["LD_LIBRARY_PATH"] = str(args.libdir.resolve(strict=True))
    with tempfile.TemporaryDirectory(prefix="dk-gapless-") as tmp:
        root = Path(tmp)
        files, expected = fixtures(root)
        results = [run(mpv, env, files, expected, root, mode)
                   for mode in ("yes", "no")]
    print(json.dumps({"fixture": "three mono s16 WAVs", "rate": RATE,
                      "boundaries": [LENGTHS[0], sum(LENGTHS[:2])],
                      "results": results,
                      "note": "Exact PCM is not evidence of real-time device continuity."},
                     indent=2))
    return 0 if results[0]["exact"] else 1

if __name__ == "__main__":
    raise SystemExit(main())
