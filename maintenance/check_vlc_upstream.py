#!/usr/bin/env python3
"""Read-only maintainer check for newer VLC releases and cumulative module deltas."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
INDEX = "https://downloads.videolan.org/videolan/vlc/last/"
MIRROR = "https://raw.githubusercontent.com/videolan/vlc/"
VERSION = r"[0-9]+\.[0-9]+\.[0-9]+"

def fetch(url, maximum=4*1024*1024):
    request = urllib.request.Request(url, headers={"User-Agent": "DK-Media-Window-upstream-review"})
    with urllib.request.urlopen(request, timeout=20) as response:
        data = response.read(maximum+1)
    if len(data) > maximum:
        raise RuntimeError("Upstream response exceeds review limit")
    return data

def release_from_index(index):
    versions = set(re.findall(r"vlc-("+VERSION+r")\.tar\.xz\b", index))
    if not versions:
        raise RuntimeError("No stable VLC source release in official index")
    return max(versions, key=lambda v: tuple(map(int, v.split("."))))

def compare_modules(data, baseline):
    ids = set(re.findall(r"^\s*\*\s+([A-Za-z0-9_-]+):", data.decode("utf-8"), re.M))
    if not ids:
        raise RuntimeError("No upstream module identifiers parsed")
    known = set(baseline["modules"])
    return {"count": len(ids), "added": sorted(ids-known),
            "absentFromNewList": sorted(known-ids),
            "blob": hashlib.sha1(("blob %d\0" % len(data)).encode()+data).hexdigest()}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", help="Explicit stable source tag to compare instead of latest release")
    args = parser.parse_args()
    tracking = json.loads((ROOT/"docs/VLC_UPSTREAM_TRACKING.json").read_text())
    baseline = json.loads((ROOT/"docs/VLC_MODULE_BASELINE.json").read_text())
    version = args.version or release_from_index(fetch(INDEX).decode("utf-8"))
    if not re.fullmatch(VERSION, version):
        raise SystemExit("Use a stable numeric release, such as 3.0.24")
    data = fetch(MIRROR+version+"/modules/MODULES_LIST")
    result = {"comparisonTarget": tracking["comparisonRelease"], "upstreamRelease": version,
              "newerThanTarget": tuple(map(int, version.split("."))) > tuple(map(int, tracking["comparisonRelease"].split("."))),
              "officialReleaseIndex": INDEX, "moduleInventory": compare_modules(data, baseline),
              "note": "Read-only report. Review release notes, security fixes and implementation changes even if module names are unchanged. No automatic updates."}
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
