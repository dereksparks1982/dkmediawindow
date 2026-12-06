#!/usr/bin/env python3
"""Discover actual codec inventory and retain unassessed universal targets.

Run against a trusted maintainer-supplied FFmpeg binary or an installed
private runtime. No download, installation, media mutation or release.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from prepare_desktop_codecs import REQUIRED_DECODERS, REQUIRED_ENCODERS, REQUIRED_DEMUXERS

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "docs/UNIVERSAL_FORMAT_REGISTRY.json"

def parse_inventory(kind, output):
    names = set()
    for line in output.splitlines():
        if kind == "codecs":
            match = re.match(r"^\s*[D.][E.][VASDT.][A-Z.]{3}\s+([\w-]+)\s", line)
        elif kind in ("decoders", "encoders"):
            match = re.match(r"^\s*[VAS][A-Z.]{5}\s+([\w-]+)\s", line)
        elif kind in ("demuxers", "muxers"):
            match = re.match(r"^\s*(?:D\s*E?|E)\s+([\w,-]+)\s", line)
        else:
            raise ValueError(kind)
        if match:
            names.update(match.group(1).split(","))
    return sorted(names)

def snapshot(binary, libdir=None):
    env = dict(os.environ, LC_ALL="C")
    for key in ("LD_PRELOAD", "LD_AUDIT"):
        env.pop(key, None)
    if libdir:
        env["LD_LIBRARY_PATH"] = str(Path(libdir).resolve(strict=True))
    def run(option):
        return subprocess.run([str(binary), "-hide_banner", option],
                              env=env, check=True, timeout=30,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              text=True).stdout
    inventory = {kind: parse_inventory(kind, run("-"+kind))
                 for kind in ("codecs", "decoders", "encoders", "demuxers", "muxers")}
    if any(not values for values in inventory.values()):
        raise RuntimeError("Empty or unrecognized runtime inventory")
    return {"version": run("-version").splitlines()[0], **inventory}

def validate_registry(registry):
    ids = set()
    categories = {c["id"] for c in registry["categories"]}
    for row in registry["targets"]:
        if row["id"] in ids or row["category"] not in categories:
            raise ValueError("Duplicate target or invalid category: "+row["id"])
        if row["status"] not in registry["status_values"]:
            raise ValueError("Invalid status: "+row["id"])
        if row["status"] == "verified" and not row["evidence"]:
            raise ValueError("Verified target without evidence: "+row["id"])
        ids.add(row["id"])
    return len(ids)

def report(registry, current, previous=None):
    count = validate_registry(registry)
    discovery=json.loads((ROOT/"docs/UNIVERSAL_FORMAT_DISCOVERY.json").read_text(encoding="utf-8"))
    required = {"decoders": REQUIRED_DECODERS, "encoders": REQUIRED_ENCODERS,
                "demuxers": REQUIRED_DEMUXERS}
    kinds = ("codecs", "decoders", "encoders", "demuxers", "muxers")
    # Union ensures old inventory identifiers survive upgrades in the report.
    cumulative = {kind: sorted(set(current[kind]) |
                  set((previous or {}).get("cumulative_inventory", {}).get(kind, [])) |
                  set((previous or {}).get("inventory", {}).get(kind, [])) |
                  set(required.get(kind, ()))) for kind in kinds}
    return {
        "registry_targets": count,
        "discovery_records": len(discovery["records"]),
        "discovery_counts": discovery["counts"],
        "registry_status_counts": {status: sum(row["status"] == status for row in registry["targets"])
                                   for status in registry["status_values"]},
        "inventory": current,
        "cumulative_inventory": cumulative,
        "missing_required": {kind: sorted(set(names)-set(current[kind]))
                             for kind, names in required.items()},
        "missing_historical": {kind: sorted(set(cumulative[kind])-set(current[kind])) for kind in kinds},
        "new_identifiers": {kind: sorted(set(current[kind])-set((previous or {}).get("cumulative_inventory", {}).get(kind, []))
                                         -set((previous or {}).get("inventory", {}).get(kind, []))) for kind in kinds},
        "note": "Inventory presence is not verified playback. Family registry entries remain independent research targets."
    }

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--ffmpeg", type=Path, required=True)
    ap.add_argument("--libdir", type=Path)
    ap.add_argument("--previous", type=Path, help="Previous JSON audit; retains historical identifiers")
    ap.add_argument("--output", type=Path, required=True)
    args = ap.parse_args()
    if args.output.exists():
        ap.error("Choose a new output file; previous inventories must be retained")
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    previous = json.loads(args.previous.read_text(encoding="utf-8")) if args.previous else None
    result = report(registry, snapshot(args.ffmpeg.resolve(strict=True), args.libdir), previous)
    with args.output.open("x", encoding="utf-8") as out:
        json.dump(result, out, indent=2, sort_keys=True)
        out.write("\n")
    print("Universal registry targets:", result["registry_targets"])
    print("Runtime audit:", args.output)
    print("No playback or release claim is made.")

if __name__ == "__main__":
    main()
