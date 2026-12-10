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
    if manifest.get("schema") != 2:
        raise RuntimeError("Private VLC requires a reviewed schema-2 import manifest")
    if manifest.get("architecture") not in ("amd64", "arm64") or not isinstance(manifest.get("reviewReference"), str) or not manifest["reviewReference"].strip():
        raise RuntimeError("Missing architecture or redistribution review")
    allowed = manifest.get("allowedHostLibraries")
    if not isinstance(allowed, dict) or any(
        not re.fullmatch(r"[A-Za-z0-9_+.-]+\.so(?:\.[A-Za-z0-9_.-]+)?", name)
        or name.startswith(("libvlc.so", "libvlccore.so"))
        or not isinstance(reason, str) or not reason.strip()
        for name, reason in allowed.items()
    ):
        raise RuntimeError("Invalid reviewed host library exceptions")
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
            for key, prefix in (("licenseFile", "licenses/"), ("sourceFile", "source/")):
                evidence = entry.get(key)
                if not isinstance(evidence, str) or not evidence.startswith(prefix) or evidence not in actual:
                    raise RuntimeError("Missing retained review material: " + name + " " + key)
            with p.open("rb") as stream:
                header = stream.read(20)
            expected_machine = {"amd64": 62, "arm64": 183}[manifest["architecture"]]
            if len(header) != 20 or header[4:6] != b"\x02\x01" or int.from_bytes(header[18:20], "little") != expected_machine:
                raise RuntimeError("Wrong ELF architecture: " + name)
            elf.append(p)
    if not all(root / name in elf for name in required):
        raise RuntimeError("Required LibVLC core is not a native ELF")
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
        # Validate a complete sibling copy before touching the existing core.
        # On failure the previous reviewed runtime remains in place.
        with tempfile.TemporaryDirectory(prefix=".vlc-stage-", dir=app) as temp:
            staged = Path(temp) / "candidate"
            previous = Path(temp) / "previous"
            shutil.copytree(source, staged)
            inspect_runtime(staged)
            if target.is_symlink():
                raise RuntimeError("Unsafe existing runtime path")
            had_previous = target.exists()
            if had_previous:
                target.rename(previous)
            try:
                staged.rename(target)
                inspect_runtime(target)
            except BaseException:
                if target.exists():
                    shutil.rmtree(target)
                if had_previous:
                    previous.rename(target)
                raise
    inspect_runtime(target)
    return manifest

def verify_stream_information(evidence, audio_only=False):
    info=evidence.get("mediaInformation") or {}
    tracks=info.get("tracks") or []
    audio=any(t.get("type")=="audio" and t.get("channels") and t.get("sampleRate") and t.get("fourcc") for t in tracks)
    video=any(t.get("type")=="video" and t.get("width")==160 and t.get("height")==90 and t.get("fourcc") for t in tracks)
    if not audio or not audio_only and not video:
        raise RuntimeError("Private VLC track information missing")

def verify_runtime(app, base=None):
    app = Path(app).resolve()
    manifest, elf = inspect_runtime(app / "vlc-runtime")
    env = private_env(app, base)
    # Every resolved linked library must be private, already bundled in the
    # standalone app, or individually reviewed as part of the host ABI.
    # A working system VLC or unreviewed host codec cannot satisfy this gate.
    private = app / "vlc-runtime"
    bundled = app / "lib"
    host_dependencies = {}
    architecture = {"x86_64": "amd64", "aarch64": "arm64"}.get(os.uname().machine)
    if manifest["architecture"] != architecture:
        raise RuntimeError("Private VLC architecture does not match target host")
    for file in elf:
        result = subprocess.run(["ldd", str(file)], env=env, capture_output=True,
                                text=True, timeout=20)
        if result.returncode != 0 or "not found" in result.stdout or "not found" in result.stderr:
            raise RuntimeError("Unresolved VLC dependency: " + str(file))
        for line in result.stdout.splitlines():
            match = re.match(r"\s*(\S+)\s+=>\s+(/\S+)\s+\(", line)
            if match:
                soname, location = match.groups()
            else:
                direct = re.match(r"\s*(/\S+)\s+\(", line)
                if not direct:
                    if "=>" in line:
                        raise RuntimeError("Unrecognised dependency resolution: " + line.strip())
                    continue
                location = direct.group(1)
                soname = Path(location).name
            resolved = Path(location).resolve(strict=True)
            if resolved.is_relative_to(private):
                continue
            if soname.startswith(("libvlc.so", "libvlccore.so")) or resolved.name.endswith("_plugin.so"):
                raise RuntimeError("Non-private VLC module: " + str(resolved))
            if resolved.is_relative_to(bundled):
                continue
            if soname not in manifest["allowedHostLibraries"]:
                raise RuntimeError("Unreviewed host dependency: " + soname + " (" + str(resolved) + ")")
            host_dependencies[soname] = str(resolved)
    # Exercise independent demuxers and codecs through the same FD input
    # used by direct native playback. Never silently skip a declared fixture.
    fixtures = (
        ("matroska", "mkv", "mpeg4", "pcm_s16le", []),
        ("mp4", "mp4", "mpeg4", "aac", []),
        ("avi", "avi", "mpeg4", "pcm_s16le", []),
        ("mpegts", "ts", "mpeg2video", "mp2", []),
        ("mpeg", "mpg", "mpeg2video", "mp2", []),
        ("webm", "webm", "libvpx", "libvorbis", []),
        ("ogg", "ogv", "libtheora", "libvorbis", []),
        ("asf", "wmv", "wmv2", "wmav2", []),
        ("flv", "flv", "flv", "aac", []),
    )
    results = {}
    with tempfile.TemporaryDirectory(prefix="dk-vlc-test-") as temp:
        for demux, suffix, video, audio, extra in fixtures:
            sample = Path(temp) / ("direct." + suffix)
            try:
                subprocess.run([str(app / "bin/ffmpeg"), "-nostdin", "-hide_banner",
                                "-loglevel", "error", "-f", "lavfi", "-i",
                                "testsrc2=size=160x90:rate=24", "-f", "lavfi", "-i",
                                "sine=frequency=440:sample_rate=48000", "-t", "3",
                                "-c:v", video, "-c:a", audio, *extra, str(sample)],
                               env={**env, "LD_LIBRARY_PATH": str(app / "lib")},
                               check=True, timeout=30)
                result = subprocess.run([str(app / "bin/python3"), "-I",
                                         str(app / "docs/continuous-disc-vlc.py"),
                                         "--verify-private", str(sample)],
                                        env=env, capture_output=True, text=True,
                                        timeout=25, check=True)
                data = json.loads(result.stdout)
                if not data.get("ok"):
                    raise RuntimeError(str(data.get("error")))
                evidence = data["result"]
                version = evidence.get("version", "")
                if version != manifest["version"] and not version.startswith(manifest["version"] + " "):
                    raise RuntimeError("Loaded LibVLC version does not match manifest")
                if evidence.get("input") != "inherited-file-descriptor":
                    raise RuntimeError("Direct descriptor decode evidence missing")
                verify_stream_information(evidence)
                results[demux] = evidence
            except Exception as exc:
                raise RuntimeError("Private LibVLC fixture failed (" + demux + "): " + str(exc)) from exc
        audio_results = {}
        for suffix, codec in (("mp3","libmp3lame"),("flac","flac"),("wav","pcm_s16le"),("m4a","aac"),("opus","libopus")):
            sample = Path(temp) / ("audio." + suffix)
            subprocess.run([str(app / "bin/ffmpeg"), "-nostdin", "-hide_banner", "-loglevel", "error",
                            "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000", "-t", "3",
                            "-vn", "-c:a", codec, str(sample)], env={**env, "LD_LIBRARY_PATH": str(app / "lib")}, check=True, timeout=30)
            proc = subprocess.run([str(app / "bin/python3"), "-I", str(app / "docs/continuous-disc-vlc.py"),
                                   "--verify-private-audio", str(sample)], env=env, capture_output=True,
                                  text=True, timeout=25, check=True)
            payload = json.loads(proc.stdout)
            result = payload.get("result") or {}
            version = result.get("version", "")
            if (not payload.get("ok") or not (version == manifest["version"] or version.startswith(manifest["version"] + " "))
                    or result.get("input") != "inherited-file-descriptor" or result.get("audioOnly") is not True
                    or result.get("decodedAudio", 0) < 1 or result.get("decodedVideo") != 0):
                raise RuntimeError("Private VLC audio-only fixture failed: " + suffix + " " + str(payload.get("error")))
            verify_stream_information(result,True)
            audio_results[suffix] = result
        result = subprocess.run([str(app / "bin/python3"), "-I",
                                 str(app / "docs/continuous-disc-vlc.py"),
                                 "--verify-private-memory", str(Path(temp) / "direct.mkv")],
                                env=env, capture_output=True, text=True,
                                timeout=25, check=True)
        memory = json.loads(result.stdout)
        if not memory.get("ok") or memory.get("result", {}).get("distinctMemoryFrames", 0) < 3:
            raise RuntimeError("Private VLC memory rendering failed: " + str(memory.get("error")))
        verify_stream_information(memory["result"])
        return {**results["matroska"], "formats": results, "audioOnlyFormats": audio_results, "memory": memory["result"],
                "reviewedHostDependencies": host_dependencies}

