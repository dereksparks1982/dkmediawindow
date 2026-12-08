#!/usr/bin/env python3
"""Import the exact owner-uploaded ZIP; never execute its contents."""
import hashlib, json, os, shutil, stat, sys, zipfile, tempfile
from pathlib import Path, PurePosixPath

root = Path(__file__).resolve().parent.parent
expected = "8974155ca2608a751aa567448802abb4e9b95c635e20edca57ae6617ef90a938"
with zipfile.ZipFile(sys.argv[1]) as z, tempfile.TemporaryDirectory() as td:
    stage = Path(td)
    entries = {}
    launchers = [i for i in z.infolist() if PurePosixPath(i.filename).name == "DK Kinehall" and not i.is_dir()]
    assert len(launchers) == 1, "Expected one launcher"
    prefix = PurePosixPath(launchers[0].filename).parent
    for info in z.infolist():
        path = PurePosixPath(info.filename)
        assert not path.is_absolute() and ".." not in path.parts, "Unsafe ZIP member"
        if info.is_dir() or not path.is_relative_to(prefix):
            continue
        rel = path.relative_to(prefix)
        if not rel.parts or any(p.startswith(".") for p in rel.parts):
            continue
        if str(rel) not in ("DK Kinehall", "BUILD_REPORT.json") and rel.parts[0] not in ("_internal", "docs", "desktop"):
            continue
        if rel.parts[0] == "_internal" and (len(rel.parts) != 2 or not rel.name.startswith("runtime.tar.gz.")):
            continue
        assert not stat.S_ISLNK(info.external_attr >> 16), "Unexpected symlink"
        assert rel not in entries, "Duplicate ZIP entry"
        entries[rel] = info
    parts = [PurePosixPath("_internal", f"runtime.tar.gz.{i:03d}") for i in range(15)]
    assert set(p for p in entries if p.parts[0] == "_internal") == set(parts), "Incomplete or unexpected runtime parts"
    digest = hashlib.sha256()
    for rel in parts:
        info = entries[rel]
        assert 0 < info.file_size < 100 * 1024**2, "GitHub file size limit"
        dest = stage / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        with z.open(info) as src, dest.open("wb") as dst:
            while chunk := src.read(1024**2):
                digest.update(chunk)
                dst.write(chunk)
    assert digest.hexdigest() == expected, "Runtime hash mismatch"
    launcher = z.read(entries[PurePosixPath("DK Kinehall")])
    assert expected.encode() in launcher, "Launcher/runtime mismatch"
    report = json.loads(z.read(entries[PurePosixPath("BUILD_REPORT.json")]))
    assert report.get("missing") == [] and report.get("archive_sha256") == expected, "Build inventory mismatch"
    for rel, info in entries.items():
        if rel.parts[0] == "_internal":
            continue
        if rel.parts[0] == "docs" and rel.suffix.lower() == ".md" and (root / rel).exists():
            continue  # retain current repository policies and documentation
        dest = stage / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        with z.open(info) as src, dest.open("wb") as dst:
            shutil.copyfileobj(src, dst)
        assert dest.stat().st_size < 100 * 1024**2, "GitHub file size limit"
    for old in (root / "_internal").glob("runtime.tar.gz.*"):
        old.unlink()
    shutil.copytree(stage, root, dirs_exist_ok=True)
    (root / "DK Kinehall").chmod(0o755)
    note = root / "docs/NEXT_THREAD.md"
    old = note.read_text()
    marker = "## Current checkpoint"
    status = "\n- Owner-uploaded v12920 ZIP imported into main with matching 15-part runtime and launcher SHA-256. Local clean-machine validation and redistribution review remain outstanding; do not stall VLC implementation solely for local testing.\n"
    if status.strip() not in old:
        note.write_text(old.replace(marker, marker + status, 1))
    print("Imported exact owner runtime:", expected)
