#!/usr/bin/env python3
"""Move the existing verified private engine into DK Media Window, without rebuilding.

The updater calls this after stopping the programme and verifying tracked files.
Only the engine and its readiness record are moved. Projects, recordings, settings,
and the original maintainer build are not touched. No network or authentication.
"""
import errno
import json
import os
from pathlib import Path
import shutil
import stat
import sys
import tempfile
from ai_music_runtime import verify, digest, PIN, TRANSPORT

def validate(runtime, ready):
    for p, kind in ((runtime, stat.S_ISDIR), (ready, stat.S_ISREG)):
        st = p.lstat()
        if not kind(st.st_mode) or st.st_uid != os.getuid() or p.resolve() != p:
            raise RuntimeError("Invalid engine path: " + str(p))
    record = json.loads(ready.read_text())
    identity = verify(runtime, ready=False)
    if (record.get("schema") != 1 or record.get("privateUse") is not True
            or record.get("sourceCommit") != PIN or record.get("transport") != TRANSPORT
            or record.get("offlineGenerationVerified") is not True
            or record.get("inventorySha256") != identity
            or record.get("launcherSha256") != digest(runtime/"bin/dk-ace-step-offline")
            or not record.get("modes") or any(m not in ("instrumental","automatic","custom") for m in record["modes"])
            or record.get("formats") != ["wav"]):
        raise RuntimeError("Private readiness record does not match the installed engine")
    return identity

def main(project):
    project = project.resolve(strict=True)
    if not (project/"BUILD_REPORT.json").is_file():
        raise RuntimeError("Not a DK Media Window project")
    dst = project/"ai-music-runtime"
    ready = project/"ai-music-private-ready.json"
    if dst.exists() or dst.is_symlink() or ready.exists() or ready.is_symlink():
        # A public qualified engine uses its own manifest and is never overwritten.
        if (dst/"READY.json").is_file() and not ready.exists():
            print("Bundled release engine retained.", flush=True)
            return
        identity = validate(dst, ready)
        if stat.S_IMODE(dst.stat().st_mode) & 0o077 or stat.S_IMODE(ready.stat().st_mode) & 0o077:
            raise RuntimeError("Invalid private engine permissions")
        print("PROJECT AI RUNTIME VERIFIED:", dst, identity, flush=True)
        return
    xdg = Path(os.environ.get("XDG_DATA_HOME", ""))
    bases = list(dict.fromkeys([xdg if xdg.is_absolute() else Path.home()/".local/share", Path.home()/".local/share"]))
    # Historical path is used by this one-time migration only, never by playback.
    candidates = [b/"dk-kinehall/private-ai-music-v1" for b in bases]
    old = next((p for p in candidates if (p/"runtime").is_dir()), None)
    if old is None:
        print("No existing private engine to relocate; optional AI Music unchanged.", flush=True)
        return
    if old.resolve() != old:
        raise RuntimeError("Legacy engine directory is a symlink")
    source, previous = old/"runtime", old/"PRIVATE_READY.json"
    print("Checking existing engine before relocation...", flush=True)
    identity = validate(source, previous)
    with tempfile.TemporaryDirectory(prefix=".dk-music-relocation-",dir=project) as tmp:
        stage = Path(tmp)/"runtime"
        record = Path(tmp)/"ready"
        shutil.copy2(previous, record)
        record.chmod(0o600)
        moved = False
        original_mode = stat.S_IMODE(source.stat().st_mode)
        try:
            try:
                source.rename(stage)
                moved = True
            except OSError as exc:
                if exc.errno != errno.EXDEV:
                    raise
                print("Different filesystems: making a verified copy; original retained.",flush=True)
                shutil.copytree(source,stage,symlinks=True)
            stage.chmod(0o700)
            if validate(stage,record) != identity:
                raise RuntimeError("Relocated engine verification failed")
            if dst.exists() or dst.is_symlink() or ready.exists() or ready.is_symlink():
                raise RuntimeError("Engine destination appeared during relocation")
            stage.rename(dst)
            try:
                record.rename(ready)
            except BaseException:
                dst.rename(stage)
                raise
        except BaseException:
            if moved and stage.exists():
                stage.chmod(original_mode)
                stage.rename(source)
            raise
    # The previous small readiness file and original build are retained as evidence.
    # No runtime dependency points at them.
    print("PROJECT AI RUNTIME VERIFIED:",dst,identity,flush=True)
    print("Readiness record:",ready,flush=True)
    print("Runtime moved into DK Media Window." if moved else "Runtime copied into DK Media Window; original retained.",flush=True)
    print("No model downloads or authentication. In-app generation after relocation still needs verification.",flush=True)

if __name__ == "__main__":
    main(Path(sys.argv[1]))
