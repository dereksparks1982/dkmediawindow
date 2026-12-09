#!/usr/bin/env python3
"""Private LibVLC 3 runtime staging and offline acceptance (maintainer only).

Input is an explicitly reviewed, complete Linux runtime, not a host install
or a downloaded-at-startup dependency. No acquisition is performed here.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def inspect_runtime(root):
    root = Path(root).resolve(strict=True)
    if not root.is_dir():
        raise RuntimeError("Private VLC runtime directory required")
    manifest = json.loads((root / "MANIFEST.json").read_text(encoding="utf-8"))
    version = manifest.get("version", "")
    if not re.fullmatch(r"3\.0\.\d+", version):
        raise RuntimeError("Expected pinned LibVLC 3.0 release")
    if not isinstance(manifest.get("source"), str) or not manifest["source"].startswith("https://"):
        raise RuntimeError("Missing VLC source provenance")
    if not isinstance(manifest.get("sourceRevision"), str) or not manifest["sourceRevision"].strip():
        raise RuntimeError("Missing exact upstream source revision")
    files = manifest.get("files")
    if not isinstance(files, dict) or not files:
        raise RuntimeError("Missing private runtime file inventory")
    actual = set()
    for p in root.rglob("*"):
        if p.is_symlink():
            raise RuntimeError("Resolve runtime symlinks before staging: " + str(p))
        if p.is_file() and p != root / "MANIFEST.json":
            actual.add(p.relative_to(root).as_posix())
    if actual != set(files):
        raise RuntimeError("Private VLC inventory does not match payload")
    required = {"lib/libvlc.so.5", "lib/libvlccore.so.9"}
    if not required <= actual or not any(x.startswith("plugins/") and x.endswith("_plugin.so") for x in actual):
        raise RuntimeError("Private VLC core or plugin tree missing")
    if not any(x.startswith("licenses/") for x in actual) or not any(x.startswith("source/") for x in actual):
        raise RuntimeError("Retain licence notices and corresponding source/build materials")
    elf = []
    for name in sorted(actual):
        p = root / name
        entry = files[name]
        if not isinstance(entry, dict) or sha256(p) != entry.get("sha256"):
            raise RuntimeError("Private VLC hash mismatch: " + name)
        with p.open("rb") as stream:
            native = stream.read(4) == b"\x7fELF"
        if native:
            if not all(isinstance(entry.get(k), str) and entry[k].strip() for k in ("license", "source")):
                raise RuntimeError("Missing component licence/source: " + name)
            if "GPL" in entry["license"].upper().replace("LGPL", "") and not entry.get("reviewReference"):
                raise RuntimeError("GPL component requires specific recorded review: " + name)
            elf.append(p)
    return manifest, elf

def private_env(app, base=None):
    app = Path(app).resolve()
    root = app / "vlc-runtime"
    env = dict(os.environ if base is None else base)
    for k in ("LD_PRELOAD", "LD_AUDIT", "LD_LIBRARY_PATH", "VLC_PLUGIN_PATH",
              "VLC_DATA_PATH", "PYTHON_VLC_LIB_PATH", "PYTHON_VLC_MODULE_PATH",
              "PYTHONPATH", "PYTHONHOME"):
        env.pop(k, None)
    env.update({"LD_LIBRARY_PATH": str(root / "lib") + ":" + str(app / "lib"),
                "PYTHON_VLC_LIB_PATH": str(root / "lib/libvlc.so.5"),
                "PYTHON_VLC_MODULE_PATH": str(root / "plugins"),
                "VLC_PLUGIN_PATH": str(root / "plugins"), "LC_ALL": "C"})
    return env

def stage_runtime(source, app):
    source, app = Path(source), Path(app)
    manifest, _ = inspect_runtime(source)
    target = app / "vlc-runtime"
    if source.resolve() != target.resolve():
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(source, target)
    inspect_runtime(target)
    return manifest

def verify_runtime(app, base=None):
    app = Path(app).resolve()
    manifest, elf = inspect_runtime(app / "vlc-runtime")
    env = private_env(app, base)
    # Inspect every ELF, not just the core. Host ABI and driver libraries
    # may be present on a supported Linux system; missing dependencies fail.
    for file in elf:
        result = subprocess.run(["ldd", str(file)], env=env, capture_output=True,
                                text=True, timeout=20)
        if "not found" in result.stdout or "not found" in result.stderr:
            raise RuntimeError("Unresolved VLC dependency: " + str(file))
    # Generate a deterministic local MKV with video and audio using the
    # existing private FFmpeg, then decode it directly with upstream LibVLC.
    with tempfile.TemporaryDirectory(prefix="dk-vlc-test-") as temp:
        sample = Path(temp) / "direct.mkv"
        subprocess.run([str(app / "bin/ffmpeg"), "-nostdin", "-hide_banner",
                        "-loglevel", "error", "-f", "lavfi", "-i",
                        "testsrc2=size=160x90:rate=24", "-f", "lavfi", "-i",
                        "sine=frequency=440:sample_rate=48000", "-t", "3",
                        "-c:v", "mpeg4", "-c:a", "pcm_s16le", str(sample)],
                       env={**env, "LD_LIBRARY_PATH": str(app / "lib")},
                       check=True, timeout=30)
        result = subprocess.run([str(app / "bin/python3"), "-I",
                                 str(app / "docs/continuous-disc-vlc.py"),
                                 "--verify-private", str(sample)],
                                env=env, capture_output=True, text=True,
                                timeout=25, check=True)
        data = json.loads(result.stdout)
        if not data.get("ok"):
            raise RuntimeError("Private direct decode failed: " + str(data.get("error")))
        evidence = data["result"]
        if not evidence.get("version", "").startswith(manifest["version"] + " ") and evidence.get("version") != manifest["version"]:
            raise RuntimeError("Loaded LibVLC version does not match manifest")
        return evidence
