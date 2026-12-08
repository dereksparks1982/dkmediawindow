#!/usr/bin/env python3
"""Audit the tracked launcher/runtime without touching an installed programme."""
import hashlib
import io
import re
import tarfile
import sys
from pathlib import Path

def verify(root):
    parts = sorted((root / "_internal").glob("runtime.tar.gz.*"))
    if len(parts) < 2 or [p.name for p in parts] != [f"runtime.tar.gz.{i:03d}" for i in range(len(parts))]:
        raise RuntimeError("Missing or noncontiguous runtime parts")
    digest = hashlib.sha256()
    # Spooled file keeps the full archive off the Python heap.
    import tempfile
    with tempfile.TemporaryFile(dir=root.parent) as packed:
        for part in parts:
            with part.open("rb") as src:
                while chunk := src.read(1024 * 1024):
                    packed.write(chunk)
                    digest.update(chunk)
        launcher = root / "DK Kinehall"
        if digest.hexdigest().encode("ascii") not in launcher.read_bytes():
            raise RuntimeError("Launcher does not identify the repository archive")
        packed.seek(0)
        with tarfile.open(fileobj=packed, mode="r:gz") as archive:
            members = {m.name.removeprefix("./"): m for m in archive.getmembers()}
            problems = []
            # The shipped runtime, not an existing user's machine, must supply
            # these engines. A missing engine is a release-blocking defect.
            for name in ("electron", "resources/app/bin/ffmpeg", "resources/app/bin/ffprobe",
                         "resources/app/bin/yt-dlp", "resources/app/bin/dk-kinehall-p2p",
                         "resources/app/bin/dk-atsc", "resources/app/bin/dk-scte35",
                         "resources/app/bin/bsdtar", "resources/app/bin/python3",
                         "resources/app/jellyfin/runtime/jellyfin",
                         "resources/app/digital-audio/bin/mpv"):
                member = members.get(name)
                if not member or not member.isfile() or not member.mode & 0o111 or archive.extractfile(member).read(4) != b"\x7fELF":
                    problems.append("missing or invalid executable: " + name)
            for rel in ("docs/index.html", "docs/player.js", "docs/player.css", "docs/player-smoked-glass.css",
                        "docs/library.html", "docs/library-home.js", "docs/library-home.css", "docs/library-store.js",
                        "docs/appearance.css", "docs/appearance.js", "docs/live-tv.js", "docs/live-tv-sources.js",
                        "docs/live-tile-engine.js", "docs/experimental.js", "docs/metro-sidebar.js",
                        "desktop/library-host.cjs", "desktop/codec-host.cjs", "desktop/codec-policy.cjs"):
                member = members.get("resources/app/" + rel)
                src = root / rel
                if not src.is_file() or not member or not member.isfile() or archive.extractfile(member).read() != src.read_bytes():
                    problems.append("missing or stale packed source: " + rel)
            import json
            manifest = json.loads((root / "docs/assets/channel_logos/manifest.json").read_text())
            for row in manifest["files"]:
                name = "resources/app/docs/assets/channel_logos/builtin/" + row["name"]
                member = members.get(name)
                if not member or not member.isfile() or member.size != row["size"]:
                    problems.append("missing bundled artwork: " + name)
                    continue
                data = archive.extractfile(member).read()
                if hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest() != row["sha"]:
                    problems.append("invalid bundled artwork: " + name)
            if problems:
                raise RuntimeError("\n".join(problems))
    print("Repository archive identity, required executable inventory, artwork and selected source parity passed.")
    print("Clean-machine graphical launch and full feature acceptance still required.")

if __name__ == "__main__":
    try:
        verify(Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve())
    except (OSError, RuntimeError, tarfile.TarError) as error:
        sys.exit("Repository runtime audit failed: " + str(error))
