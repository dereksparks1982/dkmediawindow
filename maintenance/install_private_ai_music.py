#!/usr/bin/env python3
"""Install an already qualified private candidate, never a release or a download."""
import argparse
import json
import os
from pathlib import Path
import platform
import shutil
import tempfile

from ai_music_runtime import verify, digest, PIN, TRANSPORT

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("payload", type=Path)
    parser.add_argument("evidence", type=Path, nargs="+")
    args = parser.parse_args()
    source = args.payload.resolve(strict=True)
    if (source/"READY.json").exists():
        raise RuntimeError("Use normal standalone builder for a release runtime")
    if not (source/"source/gradio_outputs").is_dir():
        raise RuntimeError("Missing verified output mount point")
    identity = verify(source, ready=False)
    modes = set()
    for directory in args.evidence:
        directory = directory.resolve(strict=True)
        if directory.is_relative_to(source):
            raise RuntimeError("Evidence must be separate from the payload")
        record = json.loads((directory/"candidate-qualification.json").read_text())
        if (record.get("inventorySha256") != identity or record.get("transport") != TRANSPORT
                or record.get("networkIsolated") is not True or record.get("relocationVerified") is not True
                or record.get("decoder") != "DK bundled FFmpeg"):
            raise RuntimeError("Qualification does not match this engine and decoder")
        for mode in ("instrumental", "custom", "automatic"):
            if mode not in record.get("passedModes", []) or mode in record.get("failures", {}):
                continue
            row = record.get("tests", {}).get(mode, {})
            wav = directory/("generated-"+mode+".wav")
            if (row.get("songGenerated") is not True or row.get("decoded") is not True
                    or row.get("networkIsolated") is not True or not wav.is_file()
                    or digest(wav) != row.get("audioSha256")):
                raise RuntimeError("Invalid recording evidence: "+mode)
            modes.add(mode)
    if not modes:
        raise RuntimeError("At least one actual generation mode must pass")
    parent = Path(__file__).resolve().parent.parent
    destination = parent/"ai-music-runtime"
    ready = parent/"ai-music-private-ready.json"
    if not (parent/"BUILD_REPORT.json").is_file():
        raise RuntimeError("Run the installer from DK Media Window's project")
    manifest = {"schema":1,"privateUse":True,"platform":"linux",
                "arch":{"x86_64":"x64","aarch64":"arm64"}.get(platform.machine(),platform.machine()),
                "sourceCommit":PIN,"transport":TRANSPORT,"offlineGenerationVerified":True,
                "inventorySha256":identity,"launcherSha256":digest(source/"bin/dk-ace-step-offline"),
                "modes":sorted(modes),"formats":["wav"]}
    if destination.exists() or destination.is_symlink() or ready.exists() or ready.is_symlink():
        raise RuntimeError("Private install exists; review before replacing it")
    if shutil.disk_usage(parent).free < sum(p.stat().st_size for p in source.rglob("*") if p.is_file()) + 1024**3:
        raise RuntimeError("Not enough space for a verified copy")
    with tempfile.TemporaryDirectory(prefix=".dk-private-music-",dir=parent) as td:
        stage = Path(td)/"install"
        stage.mkdir(mode=0o700)
        shutil.copytree(source, stage/"runtime", symlinks=True)
        if verify(stage/"runtime", ready=False) != identity:
            raise RuntimeError("Copied engine does not match verified payload")
        with (stage/"PRIVATE_READY.json").open("x") as stream:
            os.chmod(stream.name,0o600)
            json.dump(manifest,stream,indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        if destination.exists() or destination.is_symlink() or ready.exists() or ready.is_symlink():
            raise RuntimeError("Installation destination appeared")
        (stage/"runtime").chmod(0o700)
        (stage/"runtime").rename(destination)
        try:
            (stage/"PRIVATE_READY.json").rename(ready)
        except BaseException:
            destination.rename(stage/"runtime")
            raise
    print("Private AI Music installed:", destination)
    print("Verified modes:", ", ".join(sorted(modes)), "| WAV")
    print("Original build retained. No public release approval declared.")

if __name__ == "__main__":
    main()
