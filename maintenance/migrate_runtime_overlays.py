#!/usr/bin/env python3
"""One-time conversion: preserve native engines and add a stable override bootstrap."""
import copy,hashlib,io,json,shutil,subprocess,tarfile,tempfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
internal=root/"_internal"
report_path=root/"BUILD_REPORT.json"
report=json.loads(report_path.read_text())
assert report.get("runtime_overlay_schema")!=1,"Already migrated"
launcher=root/"DK Kinehall"
old=launcher.read_bytes()
oldhash=report["archive_sha256"]
assert old.count(oldhash.encode())==1
parts=sorted(internal.glob("runtime.tar.gz.*"))
assert [p.name for p in parts]==["runtime.tar.gz.%03d"%i for i in range(len(parts))]
boot=(root/"maintenance/runtime-overlay-main.cjs").read_bytes()
with tempfile.TemporaryDirectory(dir=root.parent) as td:
    d=Path(td); src=d/"base.tar.gz"; out=d/"next.tar.gz"
    h=hashlib.sha256()
    with src.open("wb") as f:
        for part in parts:
            with part.open("rb") as p:
                while block:=p.read(1024*1024):h.update(block);f.write(block)
    assert h.hexdigest()==oldhash
    compressor=["pigz","-3","-c"] if shutil.which("pigz") else ["gzip","-3","-c"]
    found=False
    with out.open("wb") as output,subprocess.Popen(compressor,stdin=subprocess.PIPE,stdout=output) as proc:
        with tarfile.open(src,"r|gz") as before,tarfile.open(fileobj=proc.stdin,mode="w|",format=tarfile.PAX_FORMAT) as after:
            for entry in before:
                name=entry.name.removeprefix("./")
                if name=="resources/app/package.json":
                    data=json.load(before.extractfile(entry))
                    assert data.get("main","main.cjs") in ("main.cjs","./main.cjs")
                    data["main"]="dk-overlay-main.cjs"
                    raw=json.dumps(data,indent=2).encode()
                    entry=copy.copy(entry);entry.pax_headers=dict(entry.pax_headers);entry.pax_headers.pop("size",None);entry.size=len(raw)
                    after.addfile(entry,io.BytesIO(raw));found=True
                else:after.addfile(entry,before.extractfile(entry) if entry.isfile() else None)
            assert found,"Missing Electron package entry"
            info=tarfile.TarInfo("./resources/app/dk-overlay-main.cjs");info.size=len(boot);info.mode=0o644
            after.addfile(info,io.BytesIO(boot))
        proc.stdin.close()
        assert proc.wait()==0,"Runtime compression failed"
    src.unlink()
    digest=hashlib.sha256();chunks=[]
    with out.open("rb") as f:
        while block:=f.read(70*1024*1024):
            digest.update(block);part=d/("runtime.tar.gz.%03d"%len(chunks));part.write_bytes(block);chunks.append(part)
    newhash=digest.hexdigest()
    hidden=root/".dk-runtime-launcher"
    hidden.write_bytes(old.replace(oldhash.encode(),newhash.encode(),1));hidden.chmod(0o755)
    subprocess.run(["cc","-O2","-static",str(root/"maintenance/runtime-entry.c"),"-o",str(launcher)],check=True)
    launcher.chmod(0o755)
    for part in parts:part.unlink()
    for part in chunks:part.rename(internal/part.name)
    report.update(archive_sha256=newhash,runtime_overlay_schema=1,runtime_launcher=".dk-runtime-launcher",status="Published stable runtime with individually updated programme files; local graphical validation pending")
    report_path.write_text(json.dumps(report,indent=2)+"\n")
    shutil.copyfile(root/"maintenance/pending-clear-glass.css",root/"docs/player-smoked-glass.css")
    shutil.copyfile(root/"maintenance/pending-clear-index.html",root/"docs/index.html")
    print("Stable runtime migration:",newhash,flush=True)
