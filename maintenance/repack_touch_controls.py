#!/usr/bin/env python3
"""Replace only the specified web assets inside the existing runtime."""
import copy, hashlib, io, json, shutil, subprocess, tarfile, tempfile
from pathlib import Path
root = Path(__file__).resolve().parent.parent
internal = root / "_internal"
parts = sorted(internal.glob("runtime.tar.gz.*"))
report_path = root / "BUILD_REPORT.json"
report = json.loads(report_path.read_text())
launcher = root / "DK Kinehall"
payload = launcher.read_bytes()
oldhash = report["archive_sha256"]
assert payload.count(oldhash.encode()) == 1
assert len(parts)>=2 and [p.name for p in parts] == ["runtime.tar.gz.%03d" % i for i in range(len(parts))]
targets = {"resources/app/docs/player-smoked-glass.css": root/"maintenance/pending-touch-controls.css",
           "resources/app/docs/index.html": root/"maintenance/pending-touch-index.html",
           "resources/app/docs/episode-metadata.js": root/"maintenance/pending-episode-metadata.js",
           "resources/app/docs/library-store.js": root/"maintenance/pending-library-store.js",
           "resources/app/docs/library-home.js": root/"maintenance/pending-library-home.js",
           "resources/app/docs/library.html": root/"maintenance/pending-library.html",
           "resources/app/desktop/library-host.cjs": root/"maintenance/pending-library-host.cjs"}
with tempfile.TemporaryDirectory(dir=root.parent) as td:
    d = Path(td)
    archive = d/"old.tar.gz"
    sha = hashlib.sha256()
    with archive.open("wb") as dst:
        for p in parts:
            with p.open("rb") as src:
                while block := src.read(1024*1024):
                    sha.update(block); dst.write(block)
    assert sha.hexdigest() == oldhash, "Input runtime checksum mismatch"
    out = d/"new.tar.gz"
    found = set()
    compressor = ["pigz","-6","-c"] if shutil.which("pigz") else ["gzip","-6","-c"]
    with out.open("wb") as dst, subprocess.Popen(compressor, stdin=subprocess.PIPE, stdout=dst) as proc:
        with tarfile.open(archive, "r|gz") as src, tarfile.open(fileobj=proc.stdin, mode="w|", format=tarfile.PAX_FORMAT) as tar:
            for entry in src:
                name = entry.name.removeprefix("./")
                if name in targets:
                    assert entry.isfile() and name not in found
                    data=targets[name].read_bytes()
                    entry=copy.copy(entry); entry.pax_headers=dict(entry.pax_headers)
                    entry.pax_headers.pop("size",None); entry.size=len(data)
                    tar.addfile(entry,io.BytesIO(data)); found.add(name)
                else:
                    tar.addfile(entry,src.extractfile(entry) if entry.isfile() else None)
        proc.stdin.close()
        assert proc.wait()==0, "Compression failed"
    assert found == set(targets), "Required packed web files missing"
    with tarfile.open(out,"r|gz") as src:
        verified=set()
        for entry in src:
            name=entry.name.removeprefix("./")
            if name in targets:
                assert src.extractfile(entry).read()==targets[name].read_bytes()
                verified.add(name)
        assert verified==set(targets)
    archive.unlink()
    h=hashlib.sha256()
    chunks=[]
    with out.open("rb") as src:
        while block:=src.read(70*1024*1024):
            h.update(block)
            part=d/("runtime.tar.gz.%03d"%len(chunks)); part.write_bytes(block); chunks.append(part)
    newhash=h.hexdigest()
    for p in parts: p.unlink()
    for p in chunks: p.rename(internal/p.name)
    launcher.write_bytes(payload.replace(oldhash.encode(),newhash.encode(),1))
    launcher.chmod(0o755)
    report["archive_sha256"]=newhash
    report["status"]="Published development build; local graphical acceptance and redistribution review pending"
    report["distribution_approved"]=False
    report_path.write_text(json.dumps(report,indent=2)+"\n")
    for packed,source in targets.items():
        shutil.copyfile(source,root/packed.removeprefix("resources/app/"))
    print("Updated packed player assets; native runtime preserved:",newhash,flush=True)
