#!/usr/bin/env python3
"""Maintainer-only integration of a reviewed, fully qualified AI runtime into DK Media Window."""
import hashlib
import json
import os
import platform
from pathlib import Path, PurePosixPath
import shutil
import tempfile

PIN = "ca1e85fe9430179831e6bc6be790c332190a3866"
REV = "dac790fa41a3e38698bd21368db8993453d84f36"
TRANSPORT = "unix-socket-netns-v1"
COMPONENTS = ("acestep-v15-turbo", "vae", "Qwen3-Embedding-0.6B", "acestep-5Hz-lm-1.7B")

def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def read(root, name):
    p = root / name
    if p.is_symlink() or not p.is_file():
        raise RuntimeError("Missing runtime record: " + name)
    return json.loads(p.read_text(encoding="utf-8"))

def inventory(root):
    rows = {}
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root).as_posix()
        if p.is_symlink():
            raise RuntimeError("Non-relocatable symlink: " + rel)
        if p.is_dir():
            continue
        if not p.is_file():
            raise RuntimeError("Unexpected runtime object: " + rel)
        if rel not in ("READY.json", "qualification.json", "redistribution.json"):
            rows[rel] = {"bytes": p.stat().st_size, "sha256": digest(p)}
    return rows

def inventory_hash(rows):
    return hashlib.sha256(json.dumps(rows, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def verify(root, ready=True):
    root = root.resolve(strict=True)
    rows = inventory(root)
    identity = inventory_hash(rows)
    required = ("bin/dk-ace-step-offline", "bin/bwrap", "python/bin/python3",
                "serve-offline.py", "source/LICENSE", "source/uv.lock",
                "source/acestep/api_server.py", "source-receipt.json",
                "model-inventory.json", "THIRD_PARTY_NOTICES.txt",
                "dependency-build-evidence.json","python-dependencies.txt")
    for name in required:
        if name not in rows:
            raise RuntimeError("Incomplete AI Music runtime: " + name)
    for name in required[:3]:
        if not os.access(root / name, os.X_OK):
            raise RuntimeError("Non-executable engine component: " + name)
    if not (root / "source/.cache").is_dir():
        raise RuntimeError("Missing private cache mount point")
    receipt = read(root, "source-receipt.json")
    if receipt.get("commit") != PIN or receipt.get("files") != 1222 or len(receipt.get("sha256", {})) != 1222:
        raise RuntimeError("Wrong or incomplete upstream source")
    for rel, sha in receipt["sha256"].items():
        if rows.get("source/" + rel, {}).get("sha256") != sha:
            raise RuntimeError("Upstream source mismatch: " + rel)
    dep=read(root,"dependency-build-evidence.json")
    if dep.get("sourceCommit")!=PIN or dep.get("sourceInventorySha256")!=receipt.get("inventorySha256") or dep.get("dependencyLockSha256")!=rows["source/uv.lock"]["sha256"] or dep.get("dependenciesSha256")!=rows["python-dependencies.txt"]["sha256"] or dep.get("sandboxSha256")!=rows["bin/bwrap"]["sha256"]:
        raise RuntimeError("Dependency build evidence differs from payload")
    for name in ("torch","torchaudio","transformers","diffusers","fastapi","uvicorn","soundfile","numpy"):
        rel=dep.get("moduleImports",{}).get(name)
        if not isinstance(rel,str) or "python/"+rel not in rows:
            raise RuntimeError("Missing verified Python module: "+name)
    for name,facts in dep.get("nativeLibraries",{}).items():
        if rows.get("lib/"+name)!=facts:
            raise RuntimeError("Native dependency mismatch: "+name)
    models = read(root, "model-inventory.json")
    if models.get("sourceCommit") != PIN or models.get("modelAcquisitionVerified") is not True or [x.get("revision") for x in models.get("repositories", [])] != [REV]:
        raise RuntimeError("Unverified model snapshot")
    for rel, facts in models["files"].items():
        if rows.get("source/checkpoints/" + rel) != facts:
            raise RuntimeError("Model payload mismatch: " + rel)
    for component in COMPONENTS:
        prefix = "source/checkpoints/" + component + "/"
        if prefix + "config.json" not in rows or not any(k.startswith(prefix) and k.endswith(".safetensors") for k in rows):
            raise RuntimeError("Missing model component: " + component)
    if any(k.startswith("source/checkpoints/") and k[len("source/checkpoints/"):] not in models["files"] for k in rows):
        raise RuntimeError("Uninventoried checkpoint content")
    if not ready:
        return identity
    qualification = read(root, "qualification.json")
    rights = read(root, "redistribution.json")
    if (qualification.get("inventorySha256") != identity or qualification.get("transport") != TRANSPORT
            or qualification.get("networkIsolated") is not True or qualification.get("relocationVerified") is not True
            or qualification.get("releaseQualification") is not True or qualification.get("decoder") != "DK bundled FFmpeg"
            or qualification.get("failures")):
        raise RuntimeError("Integrated offline runtime qualification missing")
    tests = qualification.get("tests", {})
    for mode in ("automatic", "custom", "instrumental"):
        t = tests.get(mode, {})
        if t.get("songGenerated") is not True or t.get("decoded") is not True or not t.get("audioSha256"):
            raise RuntimeError("Missing actual generation evidence: " + mode)
    if rights.get("inventorySha256") != identity or rights.get("redistributionApproved") is not True or not str(rights.get("reviewReference", "")).strip():
        raise RuntimeError("Redistribution review incomplete")
    manifest = read(root, "READY.json")
    arch = {"x86_64": "x64", "aarch64": "arm64"}.get(platform.machine(), platform.machine())
    if manifest != {"schema": 2, "sourceCommit": PIN, "transport": TRANSPORT,
                    "runtimeReady": True, "redistributionApproved": True,
                    "offlineGenerationVerified": True, "platform": "linux",
                    "arch": arch, "inventorySha256": identity}:
        raise RuntimeError("Runtime readiness record does not match payload")
    return manifest

def stage_music_runtime(source, app):
    source = source.resolve(strict=True)
    manifest = verify(source)
    dest = app / "ai-music-runtime"
    if dest.exists():
        raise RuntimeError("Existing music payload must be explicitly reviewed, not overwritten")
    with tempfile.TemporaryDirectory(prefix=".dk-music-", dir=app) as temp:
        candidate = Path(temp) / "payload"
        shutil.copytree(source, candidate, symlinks=True)
        if verify(candidate) != manifest:
            raise RuntimeError("Music payload changed during integration")
        candidate.rename(dest)
    return manifest

def verify_music_runtime(app):
    return verify(app / "ai-music-runtime")
