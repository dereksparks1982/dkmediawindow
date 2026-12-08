#!/usr/bin/env python3
"""Explicit one-time, local-only OPUS-MT installer. Not invoked by normal updates."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import urllib.error
import venv
import zipfile

MODELS = {
    "en-ru": "opus-2020-02-11.zip",
    "ru-en": "opus-2020-02-26.zip",
    "en-ar": "https://object.pouta.csc.fi/Tatoeba-MT-models/eng-ara/opus-2021-02-23.zip",
    "ar-en": "opus-2019-12-18.zip",
    "ru-ar": "https://object.pouta.csc.fi/Tatoeba-MT-models/rus-ara/opus-2021-02-23.zip",
    "ar-ru": "https://object.pouta.csc.fi/Tatoeba-MT-models/ara-rus/opus-2021-02-23.zip",
}
BASE = "https://object.pouta.csc.fi/OPUS-MT-models/"
MAX_DOWNLOAD = 600 * 1024 * 1024
MAX_EXPANDED = 2 * 1024 * 1024 * 1024
FALLBACKS = {
    "en-ar": ["https://object.pouta.csc.fi/Tatoeba-MT-models/eng-ara/opus-2020-06-18.zip"],
    "ru-ar": ["https://object.pouta.csc.fi/Tatoeba-MT-models/rus-ara/opus-2020-07-03.zip"],
    "ar-ru": ["https://object.pouta.csc.fi/Tatoeba-MT-models/ara-rus/opus-2020-07-03.zip", "https://object.pouta.csc.fi/Tatoeba-MT-models/ara-rus/opus-2020-06-18.zip"],
}

def model_urls(pair):
    name = MODELS[pair]
    return [name if name.startswith("https://") else BASE+pair+"/"+name, *FALLBACKS.get(pair, [])]

def probe_model(pair):
    failures = []
    for url in model_urls(pair):
        try:
            req = urllib.request.Request(url,headers={"Range":"bytes=0-3","User-Agent":"DK-Media-Window-maintainer"})
            with urllib.request.urlopen(req,timeout=45) as res:
                if not res.geturl().startswith("https://object.pouta.csc.fi/") or res.read(4) != b"PK\x03\x04":
                    raise ValueError("Not a ZIP response")
            print("Verified ZIP response: "+pair+" "+url,flush=True)
            return url
        except (OSError,ValueError) as exc:
            failures.append(str(exc))
    raise RuntimeError("No documented archive reachable for "+pair+": "+"; ".join(failures))

def download(url, dest):
    digest = hashlib.sha256()
    total = 0
    with urllib.request.urlopen(url, timeout=60) as response, dest.open("wb") as out:
        if not response.geturl().startswith("https://object.pouta.csc.fi/"):
            raise RuntimeError("Unexpected model download host")
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_DOWNLOAD:
                raise RuntimeError("Model archive exceeds download limit")
            digest.update(chunk)
            out.write(chunk)
    return digest.hexdigest()

def extract(archive, target):
    with zipfile.ZipFile(archive) as source:
        total = sum(info.file_size for info in source.infolist())
        if total > MAX_EXPANDED or len(source.infolist()) > 1000:
            raise RuntimeError("Unexpected OPUS-MT archive size")
        for info in source.infolist():
            dest = (target / info.filename).resolve()
            if not dest.is_relative_to(target.resolve()):
                raise RuntimeError("Invalid model archive path")
            if info.is_dir():
                dest.mkdir(parents=True, exist_ok=True)
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            with source.open(info) as inp, dest.open("wb") as out:
                shutil.copyfileobj(inp, out)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--install", action="store_true", help="explicitly authorize model and wheel downloads")
    args = parser.parse_args()
    if not args.install:
        parser.error("Use --install to authorize the one-time downloads.")
    if sys.platform != "linux" or sys.version_info < (3, 10):
        raise SystemExit("Linux and Python 3.10 or newer required.")
    root = Path(os.environ.get("XDG_DATA_HOME") or Path.home()/".local/share")/"dk-kinehall"/"translation-runtime"
    root.parent.mkdir(parents=True, exist_ok=True)
    # Resume only managed staging directories; never delete a working model.
    if root.exists() and not (root/"pyvenv.cfg").is_file() and not (root/".dk-model-staging").is_file():
        raise SystemExit(f"Unrecognised runtime directory: {root}")
    if shutil.disk_usage(root.parent).free < 3 * 1024**3:
        raise SystemExit("At least 3 GiB free space is required for temporary model conversion.")
    root.mkdir(mode=0o700,exist_ok=True)
    (root/".dk-model-staging").touch()
    try:
        print("Installing local CPU translation runtime...", flush=True)
        if not (root/"bin/python3").is_file():
            venv.EnvBuilder(with_pip=True).create(root)
        python = root/"bin/python3"
        subprocess.run([str(python),"-m","pip","--disable-pip-version-check","--no-input","install",
                        "--only-binary=:all:","ctranslate2==4.9.2","sentencepiece==0.2.3","PyYAML==6.0.4"],check=True)
        subprocess.run([str(python),"-c","import ctranslate2, sentencepiece, yaml; print(ctranslate2.__version__)"],check=True)
        manifest = {"engine":"CTranslate2 4.9.2","tokenizer":"SentencePiece 0.2.3","models":{}}
        for pair, filename in MODELS.items():
            url = filename if filename.startswith("https://") else BASE+pair+"/"+filename
            output = root/"models"/pair
            marker = output/"MODEL.json"
            if marker.is_file() and all((output/n).is_file() for n in ("model/model.bin","source.model","target.model")):
                row = json.loads(marker.read_text())
                if row.get("source") in model_urls(pair):
                    manifest["models"][pair] = row
                    print(f"Reusing verified staged {pair}",flush=True)
                    continue
            if output.exists():
                raise RuntimeError("Unrecognised or outdated model directory; preserve it for inspection: "+str(output))
            url = probe_model(pair)
            print(f"Preparing OPUS-MT {pair} (INT8)...",flush=True)
            with tempfile.TemporaryDirectory(prefix="dk-opus-",dir=root.parent) as work:
                work = Path(work)
                checksum = download(url,work/"model.zip")
                extracted = work/"source"
                extracted.mkdir()
                extract(work/"model.zip",extracted)
                candidates = list(extracted.rglob("source.spm"))
                if len(candidates) != 1:
                    raise RuntimeError("Source tokenizer missing or ambiguous")
                source = candidates[0].parent
                if not (source/"target.spm").is_file():
                    raise RuntimeError("Target tokenizer missing")
                output.parent.mkdir(parents=True,exist_ok=True)
                final_output = output
                output = work/"converted"
                output.mkdir()
                subprocess.run([str(root/"bin/ct2-opus-mt-converter"),"--model_dir",str(source),
                                "--output_dir",str(output/"model"),"--quantization","int8"],check=True)
                shutil.copy2(source/"source.spm",output/"source.model")
                shutil.copy2(source/"target.spm",output/"target.model")
                for notice in source.iterdir():
                    if notice.is_file() and notice.name.lower().startswith(("license","notice","readme","copying")):
                        shutil.copy2(notice,output/notice.name)
                # Run a real local translation before marking this model reusable.
                subprocess.run([str(python),"-c", """import sys, pathlib, ctranslate2, sentencepiece
p=pathlib.Path(sys.argv[1])
sp=sentencepiece.SentencePieceProcessor(model_file=str(p/"source.model"))
engine=ctranslate2.Translator(str(p/"model"),device="cpu",intra_threads=2)
tokens=sp.encode("Hello" if sys.argv[2].startswith("en") else ("Привет" if sys.argv[2].startswith("ru") else "مرحبا"),out_type=str)
if sys.argv[2].endswith("-ar"): tokens.insert(0,">>ara<<")
result=engine.translate_batch([tokens],max_decoding_length=64)
assert result and result[0].hypotheses and result[0].hypotheses[0]
""",str(output),pair],check=True)
                row={"source":url,"download_sha256":checksum,
                     "license_review_required":True,"changes":"Converted to CTranslate2 INT8",
                     "target_language_token":">>ara<<" if pair.endswith("-ar") else None}
                (output/"MODEL.json").write_text(json.dumps(row,indent=2)+"\n")
                output.rename(final_output)
                manifest["models"][pair]=row
        notices = """OPUS-MT pretrained models: Helsinki-NLP, University of Helsinki and OPUS contributors.
Source: https://github.com/Helsinki-NLP/OPUS-MT-train
Model provenance and licence: retain the original archive notices; review each model before redistribution.
Changes: converted to CTranslate2 INT8. Source archives and recorded SHA256 are listed in READY.json.
CTranslate2: https://github.com/OpenNMT/CTranslate2 (MIT).
SentencePiece: https://github.com/google/sentencepiece (Apache 2.0).
Python wheel notices remain in the virtual environment's package metadata.
Local installation only; redistribution requires separate complete dependency and model license review.
"""
        (root/"THIRD_PARTY_NOTICES.txt").write_text(notices,encoding="utf-8")
        (root/"READY.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
        print("Offline translation components installed. Restart DK Kinehall.",flush=True)
    finally:
        # Retain completed model directories and wheels after later failures.
        pass
if __name__ == "__main__":
    main()
