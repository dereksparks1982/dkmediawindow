#!/usr/bin/env python3
"""Maintainer-only: mirror the existing private ACE-Step payload to a GitHub draft.

Never publish a public release, acquire models, build an engine or upload user
projects, settings, generated songs, logs or credentials. GitHub CLI handles
existing authentication on the owner's machine, without interactive login.
Each asset is verified against the
GitHub REST API's SHA-256 digest. Re-run to resume verified parts.
"""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.parse

from ai_music_runtime import verify, digest, PIN, TRANSPORT

REPO = "dereksparks1982/dkmediawindow"
API = "repos/" + REPO
PART = 1024 * 1024 * 1024

# These settings apply only to child processes, not the user's Git configuration.
AUTH_ENV = dict(os.environ, GH_PROMPT_DISABLED="1", GIT_TERMINAL_PROMPT="0",
                GCM_INTERACTIVE="never", GIT_ASKPASS="/bin/false", SSH_ASKPASS="/bin/false")

def gh(*args):
    return subprocess.check_output(["gh", *args], text=True, env=AUTH_ENV, stdin=subprocess.DEVNULL)

def existing_authorisation(project):
    # Use any existing CLI session or environment token first. Never initiate login.
    def usable():
        result = subprocess.run(["gh", "api", API], env=AUTH_ENV, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, timeout=30)
        if result.returncode != 0:
            return False
        return json.loads(result.stdout).get("permissions", {}).get("push") is True
    if usable():
        return
    # An existing Git credential helper may supply an already-authorised token.
    # Never invoke an interactive prompt, print the credential, or save it elsewhere.
    if not shutil.which("git"):
        raise RuntimeError("No existing GitHub write authorisation available. No login requested.")
    try:
        result = subprocess.run(["git", "-C", str(project), "-c", "credential.interactive=never",
                                 "credential", "fill"], input="protocol=https\nhost=github.com\npath="+REPO+".git\n\n",
                                env=AUTH_ENV, text=True, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL, timeout=15)
    except subprocess.TimeoutExpired:
        raise RuntimeError("Existing GitHub credential lookup timed out; no login requested.") from None
    if result.returncode == 0:
        fields = dict(line.split("=", 1) for line in result.stdout.splitlines() if "=" in line)
        token = fields.get("password")
        if token:
            AUTH_ENV["GH_TOKEN"] = token
            AUTH_ENV.pop("GITHUB_TOKEN", None)
            if usable():
                return
            AUTH_ENV.pop("GH_TOKEN", None)
    raise RuntimeError("No existing GitHub write authorisation available. No password, code or login requested. Runtime upload not performed.")

def api(endpoint, *args):
    return json.loads(gh("api", endpoint, *args))

def pages(endpoint):
    return [row for page in api(endpoint, "--paginate", "--slurp") for row in page]

def sha_blob(file):
    h = hashlib.sha1()
    h.update(("blob %d\0" % file.stat().st_size).encode())
    with file.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            h.update(chunk)
    return h.hexdigest()

def verify_source(project, revision):
    head = api(API + "/git/commits/" + revision)
    tree = api(API + "/git/trees/" + head["tree"]["sha"] + "?recursive=1")
    if tree.get("truncated"):
        raise RuntimeError("GitHub tree truncated")
    files = [row for row in tree["tree"] if row["type"] == "blob"]
    for row in files:
        file = project / row["path"]
        if file.is_symlink() or not file.is_file() or file.stat().st_size != row["size"] or sha_blob(file) != row["sha"]:
            raise RuntimeError("Local source differs from GitHub: " + row["path"])
        if (file.stat().st_mode & 0o777) != int(row["mode"][-3:], 8):
            raise RuntimeError("Local source mode differs from GitHub: " + row["path"])
    print("SOURCE VERIFIED:", len(files), "tracked files at", revision, flush=True)

def current_head():
    return api(API + "/branches/main")["commit"]["sha"]

def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: sync_private_music_snapshot.py PROJECT")
    project = Path(sys.argv[1]).resolve(strict=True)
    if not shutil.which("gh"):
        raise RuntimeError("GitHub CLI (gh) is required for the authenticated upload. No changes made.")
    existing_authorisation(project)
    revision = current_head()
    verify_source(project, revision)
    base = Path(os.environ.get("XDG_DATA_HOME", str(Path.home()/".local/share")))
    parent = base / "dk-kinehall/private-ai-music-v1"
    runtime = parent / "runtime"
    if not runtime.is_dir():
        raise RuntimeError("Installed private ACE-Step runtime not found")
    if parent.resolve() != parent or runtime.resolve() != runtime:
        raise RuntimeError("Unexpected private installation path")
    ready = parent / "PRIVATE_READY.json"
    if ready.is_symlink() or not ready.is_file():
        raise RuntimeError("Missing private readiness record")
    record = json.loads(ready.read_text())
    identity = verify(runtime, ready=False)
    if (record.get("inventorySha256") != identity or record.get("sourceCommit") != PIN
            or record.get("transport") != TRANSPORT or record.get("privateUse") is not True
            or record.get("offlineGenerationVerified") is not True
            or record.get("launcherSha256") != digest(runtime/"bin/dk-ace-step-offline")):
        raise RuntimeError("Installed runtime does not match its verified readiness record")
    print("RUNTIME VERIFIED:", identity, flush=True)
    # Scope the archive to only these two names; never recurse over application data.
    tag = "private-ai-music-" + revision[:12] + "-" + identity[:16]
    cache = Path.home() / "DKLab/Archives/DK Media Window" / tag
    cache.mkdir(parents=True, exist_ok=True, mode=0o700)
    cache.chmod(0o700)
    if cache.resolve() != cache:
        raise RuntimeError("Unexpected archive directory")
    manifest = cache / "runtime-snapshot.json"
    if manifest.is_file():
        data = json.loads(manifest.read_text())
        if data.get("revision") != revision or data.get("inventorySha256") != identity or data.get("privateReadySha256") != digest(ready):
            raise RuntimeError("Existing snapshot belongs to a different installation")
    else:
        print("Packing existing runtime into 1 GiB parts (no rebuild)", flush=True)
        # Deterministic tar stream, preserving executable bits and empty directories.
        # No full intermediate tar file. Parts stay available to resume uploads.
        with tempfile.TemporaryDirectory(prefix=".packing-", dir=cache) as tmp:
            tmp = Path(tmp)
            tar = subprocess.Popen(["tar", "--sort=name", "--mtime=@0", "--owner=0", "--group=0", "--numeric-owner", "-C", str(parent), "-cf", "-", "runtime", "PRIVATE_READY.json"], stdout=subprocess.PIPE)
            gz = subprocess.Popen(["gzip", "-n", "-1"], stdin=tar.stdout, stdout=subprocess.PIPE)
            tar.stdout.close()
            parts = []
            try:
                index = 0
                while True:
                    chunk = gz.stdout.read(1024 * 1024)
                    if not chunk:
                        break
                    name = "ai-music.tar.gz.%03d" % index
                    size = 0
                    hasher = hashlib.sha256()
                    with (tmp/name).open("wb") as out:
                        while chunk:
                            out.write(chunk)
                            hasher.update(chunk)
                            size += len(chunk)
                            if size >= PART:
                                break
                            chunk = gz.stdout.read(min(1024*1024, PART-size))
                    parts.append({"name":name,"bytes":size,"sha256":hasher.hexdigest()})
                    print("Packed", name, size, "bytes", flush=True)
                    index += 1
                if gz.wait() or tar.wait() or not parts:
                    raise RuntimeError("Runtime packaging failed")
            finally:
                if gz.poll() is None:
                    gz.kill()
                    gz.wait()
                if tar.poll() is None:
                    tar.kill()
                    tar.wait()
            if verify(runtime, ready=False) != identity or json.loads(ready.read_text()) != record:
                raise RuntimeError("Runtime changed while packaging")
            data = {"schema":1,"revision":revision,"inventorySha256":identity,
                    "privateReadySha256":digest(ready),"sourceCommit":PIN,
                    "modes":record["modes"],"formats":record["formats"],
                    "publicReleaseApproved":False,"parts":parts}
            for part in parts:
                (tmp/part["name"]).replace(cache/part["name"])
            pending = tmp/"runtime-snapshot.json"
            pending.write_text(json.dumps(data, indent=2, sort_keys=True)+"\n")
            pending.replace(manifest)
    parts = data["parts"]
    if not parts or [p["name"] for p in parts] != ["ai-music.tar.gz.%03d"%i for i in range(len(parts))]:
        raise RuntimeError("Incomplete local snapshot manifest")
    for part in parts:
        file = cache/part["name"]
        if not file.is_file() or file.is_symlink() or file.stat().st_size != part["bytes"] or digest(file) != part["sha256"]:
            raise RuntimeError("Snapshot part differs: " + part["name"])
    assets = parts + [{"name":manifest.name,"bytes":manifest.stat().st_size,"sha256":digest(manifest)}]
    releases = [r for r in pages(API+"/releases?per_page=100") if r["tag_name"] == tag]
    if not releases:
        release = api(API+"/releases", "--method", "POST", "-f", "tag_name="+tag,
                      "-f", "target_commitish="+revision, "-f", "name=Private ACE-Step snapshot "+revision[:12],
                      "-f", "body=Owner-only draft snapshot; not public distribution approval. Runtime SHA-256 inventory: "+identity,
                      "-F", "draft=true")
    elif len(releases)==1:
        release = releases[0]
    else:
        raise RuntimeError("Duplicate release tag")
    if not release.get("draft") or release.get("target_commitish") != revision:
        raise RuntimeError("Refusing to modify a published or mismatched release")
    release_id = release["id"]
    def remote_assets():
        live = api(API+"/releases/"+str(release_id))
        if not live.get("draft") or live.get("target_commitish") != revision:
            raise RuntimeError("Draft changed; stopping")
        return {row["name"]:row for row in pages(API+"/releases/"+str(release_id)+"/assets?per_page=100")}
    def matches(row, asset):
        return row and row.get("state")=="uploaded" and row.get("size")==asset["bytes"] and row.get("digest")=="sha256:"+asset["sha256"]
    for index, asset in enumerate(assets, 1):
        remote = remote_assets()
        old = remote.get(asset["name"])
        if matches(old, asset):
            print("Already verified:", asset["name"], flush=True)
            continue
        if old:
            # Never overwrite a different uploaded binary or silently accept a missing digest.
            raise RuntimeError("Existing asset differs or lacks GitHub digest: "+asset["name"])
        print("Uploading", index, "of", len(assets), asset["name"], flush=True)
        subprocess.run(["gh","release","upload",tag,str(cache/asset["name"]),"--repo",REPO],check=True,env=AUTH_ENV,stdin=subprocess.DEVNULL)
        if not matches(remote_assets().get(asset["name"]),asset):
            raise RuntimeError("GitHub did not verify uploaded asset: "+asset["name"])
        print("GitHub SHA-256 verified:",asset["name"],flush=True)
    remote = remote_assets()
    if set(remote) != {a["name"] for a in assets} or not all(matches(remote.get(a["name"]),a) for a in assets):
        raise RuntimeError("Remote snapshot not identical")
    if current_head()!=revision:
        raise RuntimeError("GitHub main moved during upload; snapshot is verified for "+revision+" only")
    verify_source(project, revision)
    if verify(runtime, ready=False)!=identity or digest(ready)!=data["privateReadySha256"]:
        raise RuntimeError("Installed runtime changed during upload")
    print("FULL SOURCE AND PRIVATE AI RUNTIME SNAPSHOT VERIFIED:",revision,identity,flush=True)
    print("GitHub draft:",release["html_url"],flush=True)
    print("Public release not published. Original installation and build untouched.",flush=True)

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        sys.exit("Snapshot incomplete: "+str(e))
