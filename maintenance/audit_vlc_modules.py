#!/usr/bin/env python3
"""Report VLC module assessment gaps without implying packaged parity."""
import argparse
import json
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
STATUSES = {"unassessed", "research", "partial", "implemented", "verified", "platform-specific"}

def audit(baseline, assessments):
    names = baseline["modules"]
    if len(names) != len(set(names)):
        raise ValueError("duplicate baseline module")
    if not isinstance(assessments, dict):
        raise ValueError("assessment must be an object keyed by module ID")
    counts = Counter()
    rows = []
    for name in sorted(set(names) | set(assessments)):
        entry = assessments.get(name, {})
        if not isinstance(entry, dict):
            raise ValueError("invalid assessment: " + name)
        status = entry.get("status", "unassessed")
        if status not in STATUSES:
            raise ValueError("invalid status: " + name)
        if status in {"verified", "platform-specific"} and not (isinstance(entry.get("evidence"), list) and any(isinstance(x, str) and x.strip() for x in entry["evidence"])):
            raise ValueError("evidence required: " + name)
        counts[status] += 1
        rows.append({"id": name, "status": status, "baseline": name in names,
                     "evidence": entry.get("evidence", []), "notes": entry.get("notes", "")})
    return {"source": baseline["source"], "counts": dict(counts), "modules": rows,
            "note": "Module inventory is not a user-facing parity score. Platform-specific entries remain tracked."}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assessment", type=Path)
    args = parser.parse_args()
    baseline = json.loads((ROOT / "docs/VLC_MODULE_BASELINE.json").read_text(encoding="utf-8"))
    assessments = json.loads(args.assessment.read_text(encoding="utf-8")) if args.assessment else {}
    print(json.dumps(audit(baseline, assessments), indent=2))

if __name__ == "__main__":
    main()
