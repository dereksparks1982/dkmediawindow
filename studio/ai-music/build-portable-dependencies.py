#!/usr/bin/env python3
"""Maintainer build: transplant the exact upstream locked dependency environment
into a complete CPython distribution and collect the sandbox's native libraries.
This never runs at end-user startup. Output is an unqualified private candidate.
"""
import argparse
import base64
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

PIN = "ca1e85fe9430179831e6bc6be790c332190a3866"
MODULES = ("torch", "torchvision", "torchaudio", "transformers", "diffusers",
           "fastapi", "uvicorn", "soundfile", "numpy", "nanovllm")

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def run(args, *, env=None, cwd=None, timeout=900):
    try:
        return subprocess.run([str(a) for a in args], check=True, text=True,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              env=env, cwd=cwd, timeout=timeout).stdout
    except subprocess.CalledProcessError as error:
        print(error.stdout or "",flush=True)
        raise

def pyinfo(python):
    return json.loads(run([python, "-I", "-c",
        "import json,sys,sysconfig,platform;print(json.dumps(dict(prefix=sys.prefix,base=sys.base_prefix,version=list(sys.version_info[:3]),machine=platform.machine(),soabi=sysconfig.get_config_var('SOABI'),purelib=sysconfig.get_path('purelib'),platlib=sysconfig.get_path('platlib'))))"]))

def copy_tree(source, dest):
    source = source.resolve(strict=True)
    for p in sorted(source.rglob("*")):
        target = dest / p.relative_to(source)
        if p.is_symlink():
            actual = p.resolve(strict=True)
            if not actual.is_relative_to(source) or not actual.is_file():
                raise RuntimeError("Non-relocatable tree link: " + str(p))
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(actual, target)
        elif p.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        elif p.is_file():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, target)
        else:
            raise RuntimeError("Unexpected build input: " + str(p))

def verify_receipt(source, receipt):
    r = json.loads(receipt.read_text())
    if r.get("commit") != PIN or len(r.get("sha256", {})) != 1222:
        raise RuntimeError("Expected complete pinned ACE-Step source")
    for rel, expected in r["sha256"].items():
        p = source / rel
        if not p.resolve(strict=True).is_relative_to(source) or p.is_symlink() or sha(p) != expected:
            raise RuntimeError("Source receipt mismatch: " + rel)
    return r

def native_closure(binary, target):
    # Host glibc/loader are the Linux platform ABI. Drivers likewise remain
    # platform components; non-platform linked libraries accompany the helper.
    platform_lib = re.compile(r"^(?:ld-linux[^/]*|lib(?:c|m|pthread|dl|rt|resolv|util|nss_[^.]+)\.so(?:\..*)?)$")
    queue = [binary]
    seen = set()
    inventory = {}
    while queue:
        item = queue.pop()
        if item in seen:
            continue
        seen.add(item)
        env = {"PATH":"/usr/bin:/bin","LC_ALL":"C","LD_LIBRARY_PATH":str(target)}
        result = subprocess.run(["ldd", str(item)], env=env, text=True, capture_output=True, timeout=30)
        if result.returncode and "statically linked" not in result.stdout:
            raise RuntimeError("Cannot inspect native helper: " + str(item) + ": " + result.stderr)
        for line in result.stdout.splitlines():
            if "=> not found" in line:
                raise RuntimeError("Missing native dependency: " + line.strip())
            match = re.match(r"^\s*(\S+)\s+=>\s+(/\S+)\s+\(", line)
            if not match:
                continue
            name, location = match.groups()
            if platform_lib.fullmatch(name):
                continue
            if "/" in name or not re.fullmatch(r"[A-Za-z0-9_.+-]+",name):
                raise RuntimeError("Unexpected native dependency name")
            origin = Path(location).resolve(strict=True)
            out = target / name
            if out.exists():
                if sha(out) != sha(origin):
                    raise RuntimeError("Conflicting native dependency: " + name)
                continue
            shutil.copy2(origin, out)
            inventory[name] = {"sha256":sha(out),"bytes":out.stat().st_size}
            queue.append(out)
    return inventory

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("source","receipt","portable_python","uv","bubblewrap","output"):
        p.add_argument(name,type=Path)
    a = p.parse_args()
    source = a.source.resolve(strict=True)
    receipt = a.receipt.resolve(strict=True)
    portable = a.portable_python.resolve(strict=True)
    uv = a.uv.resolve(strict=True)
    bwrap = a.bubblewrap.resolve(strict=True)
    out = a.output.resolve()
    if out.exists() or out.is_relative_to(source) or out.is_relative_to(portable):
        p.error("Choose new output outside source and Python")
    if (portable/"pyvenv.cfg").exists():
        p.error("Complete portable CPython required, not virtualenv")
    verified = verify_receipt(source, receipt)
    info = pyinfo(portable/"bin/python3")
    if info["version"][:2] != [3,12] or info["machine"]!="x86_64" or Path(info["prefix"]).resolve()!=portable or info["prefix"]!=info["base"]:
        raise RuntimeError("Require complete relocatable Linux x86_64 CPython 3.12")
    uv_version = run([uv,"--version"]).strip()
    if not re.fullmatch(r"uv 0\.10\.9(?:\s+.*)?",uv_version):
        raise RuntimeError("Use previously qualified uv 0.10.9")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".dk-music-python-",dir=out.parent) as temporary:
        work=Path(temporary)
        result=work/"result";result.mkdir()
        py=result/"python";py.mkdir()
        copy_tree(portable,py)
        python=py/"bin/python3"
        relocated=pyinfo(python)
        if Path(relocated["prefix"]).resolve()!=py or relocated["soabi"]!=info["soabi"]:
            raise RuntimeError("CPython cannot relocate")
        # Keep build environment outside reviewed upstream source. uv installs
        # wheels, including the pinned local nano-vllm, non-editably.
        venv=work/"locked-env"
        env={**os.environ,"UV_PROJECT_ENVIRONMENT":str(venv),
             "UV_PYTHON_DOWNLOADS":"never","UV_LINK_MODE":"copy",
             "UV_CACHE_DIR":str(work/"uv-cache"),"PYTHONNOUSERSITE":"1"}
        for key in ("VIRTUAL_ENV","PYTHONHOME","PYTHONPATH","UV_PYTHON"):
            env.pop(key,None)
        print("Installing immutable upstream dependency lock into build environment",flush=True)
        print(run([uv,"sync","--locked","--no-dev","--no-editable","--python",python],env=env,cwd=source,timeout=1800),flush=True)
        vinfo=pyinfo(venv/"bin/python")
        if vinfo["soabi"]!=relocated["soabi"]:
            raise RuntimeError("Dependency ABI mismatch")
        # Do not copy the venv, launchers or its host interpreter symlinks.
        for key in ("purelib","platlib"):
            src=Path(vinfo[key]).resolve(strict=True)
            dst=Path(relocated[key]).resolve()
            if not src.is_relative_to(venv) or not dst.is_relative_to(py):
                raise RuntimeError("Unexpected site-packages path")
            if key=="platlib" and vinfo[key]==vinfo["purelib"] and relocated[key]==relocated["purelib"]:
                continue
            dst.mkdir(parents=True,exist_ok=True)
            copy_tree(src,dst)
        # uv creates a virtualenv-specific bootstrap in its temporary
        # environment. It is not a dependency of the relocated CPython and
        # must not execute in a standalone distribution. Remove only the
        # exact bootstrap pair from the transplanted site-packages.
        sites = {Path(relocated[key]).resolve() for key in ("purelib", "platlib")}
        removed_bootstrap = []
        for site in sorted(sites):
            if not site.is_relative_to(py):
                raise RuntimeError("Unexpected portable site-packages path")
            hook = site / "_virtualenv.pth"
            helper = site / "_virtualenv.py"
            if hook.exists() or helper.exists():
                if (not hook.is_file() or hook.is_symlink()
                        or not helper.is_file() or helper.is_symlink()
                        or hook.read_text().strip() != "import _virtualenv"):
                    raise RuntimeError("Unrecognised virtualenv bootstrap")
                for item in (hook, helper):
                    removed_bootstrap.append({"path": item.relative_to(py).as_posix(), "sha256": sha(item)})
                    item.unlink()
                for cache in (site / "__pycache__").glob("_virtualenv.*.pyc"):
                    cache.unlink()
        # The exact CUDA wheel selected by the upstream lock ships a
        # compatibility redirector. Verify its RECORD hash and package
        # ownership before retaining it. This is not a build-environment hook.
        approved_hooks = []
        def locked_cuda_hook(hook):
            records = list(hook.parent.glob("cuda_bindings-12.9.4.dist-info/RECORD"))
            if len(records) != 1 or hook.name != "_cuda_bindings_redirector.pth":
                return False
            with records[0].open(newline="") as stream:
                rows = [r for r in csv.reader(stream) if len(r)==3 and r[0]==hook.name]
            actual = "sha256=" + base64.urlsafe_b64encode(bytes.fromhex(sha(hook))).decode().rstrip("=")
            if len(rows)!=1 or rows[0][1]!=actual or rows[0][2]!=str(hook.stat().st_size):
                return False
            # No copied editable/build-directory paths. The installed
            # locked wheel is the trust boundary, not arbitrary .pth code.
            source_text = hook.read_text()
            if str(work) in source_text or str(source) in source_text or "__editable__" in source_text:
                return False
            approved_hooks.append({"path":hook.relative_to(py).as_posix(),"sha256":sha(hook),"distribution":"cuda-bindings==12.9.4"})
            return True
        # Python site.addsitedir processes direct, non-hidden .pth files only.
        # Nested package assets (including PyTorch binary .pth weights) are
        # not startup hooks and must never be decoded as text.
        for pth in sorted(p for site in sites for p in site.glob("*.pth")
                          if not p.name.startswith(".") and p.is_file()):
            print("Auditing startup path:",pth.relative_to(py),flush=True)
            try:
                lines = pth.read_text(encoding="utf-8",errors="strict").splitlines()
            except UnicodeDecodeError as error:
                raise RuntimeError("Invalid Python startup path file: "+str(pth)) from error
            for line in lines:
                line=line.strip()
                if not line or line.startswith("#"):
                    continue
                if re.match(r"^import(?:\s|$)", line):
                    if pth.name=="distutils-precedence.pth" and "_distutils_hack" in line:
                        continue
                    if locked_cuda_hook(pth):
                        continue
                    raise RuntimeError("Unexpected executable .pth: "+str(pth))
                elif Path(line).is_absolute() or ".." in Path(line).parts:
                    raise RuntimeError("External Python path: "+str(pth))
        clean={"PATH":"/usr/bin:/bin","HOME":str(work),"LANG":"C.UTF-8","HF_HUB_OFFLINE":"1",
               "TRANSFORMERS_OFFLINE":"1","PYTHONNOUSERSITE":"1","PYTHONDONTWRITEBYTECODE":"1"}
        print(run([uv,"pip","check","--python",python],env=clean),flush=True)
        modules=run([python,"-I","-c", """import importlib,json,pathlib,sys
root=pathlib.Path(sys.prefix).resolve()
records={}
for name in sys.argv[1:]:
    m=importlib.import_module(name)
    p=pathlib.Path(m.__file__).resolve()
    assert p.is_relative_to(root),(name,p)
    records[name]=str(p.relative_to(root))
print(json.dumps(records,sort_keys=True))
""",*MODULES],env=clean,timeout=180)
        (result/"dependencies.txt").write_text(run([uv,"pip","freeze","--python",python],env=clean))
        # Record actual wheel metadata and licences for independent review;
        # never interpret installed metadata as redistribution approval.
        notices=[]
        for meta in sorted(py.rglob("*.dist-info/METADATA")):
            fields={}
            for line in meta.read_text(errors="replace").splitlines():
                if not line: break
                for name in ("Name","Version","License","License-Expression"):
                    if line.startswith(name+":"):
                        fields[name]=line.split(":",1)[1].strip()
            notices.append({"metadata":meta.relative_to(py).as_posix(),"fields":fields,"sha256":sha(meta)})
        native=result/"lib";native.mkdir()
        sandbox=result/"bwrap";shutil.copy2(bwrap,sandbox)
        native_files=native_closure(sandbox,native)
        build={"schema":1,"sourceCommit":PIN,"sourceInventorySha256":verified["inventorySha256"],
               "dependencyLockSha256":sha(source/"uv.lock"),"python":relocated["version"],
               "soabi":relocated["soabi"],"uv":uv_version,
               "moduleImports":json.loads(modules.strip().splitlines()[-1]),
               "dependenciesSha256":sha(result/"dependencies.txt"),"sandboxSha256":sha(sandbox),
               "nativeLibraries":native_files,"packageMetadata":notices,"removedBuildBootstrap":removed_bootstrap,"approvedPackageHooks":approved_hooks,"redistributionApproved":False}
        (result/"build-evidence.json").write_text(json.dumps(build,indent=2,sort_keys=True)+"\n")
        verify_receipt(source,receipt)
        result.rename(out)
    print("Portable locked dependency candidate:",out,flush=True)
    print("Not a generation qualification or redistribution approval.",flush=True)

if __name__=="__main__":
    main()
