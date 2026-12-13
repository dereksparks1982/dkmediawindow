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

def track_lengths(decoded_samples, original_lengths=LENGTHS):
    """Reject compensated length errors even if total sample count matches."""
    return list(decoded_samples) == list(original_lengths)


def compare(expected, actual):
    first = next((i for i, (a,b) in enumerate(zip(expected, actual))
                  if a != b), None)
    if first is None and len(expected) != len(actual):
        first = min(len(expected), len(actual))
    return {"exact": expected == actual, "expected_samples": len(expected)//2,
            "actual_samples": len(actual)//2, "partial_sample": bool(len(actual)%2),
            "first_differing_sample": None if first is None else first//2}

def run(mpv, env, files, expected, root, mode, label=None):
    output = root / ("output-" + (label or mode) + ".pcm")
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

def encoded_cases(mpv, ffmpeg, env, files, root):
    """Compare encoded queues with separately decoded PCM and source lengths."""
    results = []
    for suffix, options in (("flac", ["-c:a", "flac"]),
                            ("mp3", ["-c:a", "libmp3lame", "-q:a", "2"]),
                            ("opus", ["-c:a", "libopus", "-b:a", "96k"]),
                            ("m4a", ["-c:a", "aac", "-b:a", "128k"])):
        encoded = []
        reference = bytearray()
        decoded_samples = []
        try:
            for i, file in enumerate(files):
                dest = root / ("%s-%d.%s" % (suffix, i, suffix))
                subprocess.run([str(ffmpeg), "-nostdin", "-v", "error", "-y",
                                "-i", str(file), *options, str(dest)],
                               cwd=root, env=env, check=True, timeout=30,
                               stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                pcm = subprocess.run([str(ffmpeg), "-nostdin", "-v", "error",
                                      "-i", str(dest), "-f", "s16le", "-ac", "1",
                                      "-ar", str(RATE), "-c:a", "pcm_s16le", "-"],
                                     cwd=root, env=env, check=True, timeout=30,
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout
                if len(pcm) > 16 * 1024 * 1024 or len(pcm) % 2:
                    raise ValueError("Invalid decoded PCM length")
                reference.extend(pcm)
                decoded_samples.append(len(pcm)//2)
                encoded.append(dest)
            result = run(mpv, env, encoded, bytes(reference), root, "yes", suffix)
            result["codec"] = suffix
            result["original_samples"] = sum(LENGTHS)
            result["decoded_track_samples"] = decoded_samples
            result["expected_track_samples"] = list(LENGTHS)
            result["decoded_boundaries"] = [sum(decoded_samples[:i]) for i in range(1, len(decoded_samples))]
            result["decoder_length_matches_source"] = track_lengths(decoded_samples)
            results.append(result)
        except (subprocess.SubprocessError, OSError, ValueError) as error:
            results.append({"codec": suffix, "exact": False,
                            "error": str(error)[:240]})
    return results


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--mpv", required=True, type=Path)
    p.add_argument("--libdir", type=Path)
    p.add_argument("--ffmpeg", type=Path, help="Trusted FFmpeg executable for FLAC/MP3/Opus/AAC fixtures")
    args = p.parse_args()
    mpv = args.mpv.resolve(strict=True)
    if not mpv.is_file() or not os.access(mpv, os.X_OK):
        p.error("Choose a trusted executable mpv candidate")
    ffmpeg = args.ffmpeg.resolve(strict=True) if args.ffmpeg else None
    if ffmpeg and (not ffmpeg.is_file() or not os.access(ffmpeg, os.X_OK)):
        p.error("Choose a trusted executable FFmpeg candidate")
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
        encoded = encoded_cases(mpv, ffmpeg, env, files, root) if ffmpeg else []
    print(json.dumps({"fixture": "three mono s16 WAVs", "rate": RATE,
                      "boundaries": [LENGTHS[0], sum(LENGTHS[:2])],
                      "results": results, "encoded_results": encoded,
                      "note": "Exact PCM is not evidence of real-time device continuity."},
                     indent=2))
    return 0 if results[0]["exact"] and all(r.get("exact") and r.get("decoder_length_matches_source") for r in encoded) else 1

if __name__ == "__main__":
    raise SystemExit(main())
