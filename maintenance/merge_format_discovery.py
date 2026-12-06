#!/usr/bin/env python3
"""Merge pinned format discovery snapshots without forgetting prior identifiers."""
import argparse
import json
from pathlib import Path

def merge(old, new):
    records={}
    sources={}
    for snapshot in (old,new):
        for row in snapshot.get("sources",[]):
            key=(row["id"],row["revision"],row["blob"])
            sources[key]=row
        for row in snapshot["records"]:
            key=row["id"]
            if key not in records:
                records[key]=dict(row)
            else:
                previous=records[key]
                if previous["kind"]!=row["kind"]:
                    raise ValueError("Identifier kind changed: "+key)
                # Preserve original assessment and evidence; later metadata may change.
                for field in ("name","version","mime","media_type"):
                    if field in row and row[field]!=previous.get(field):
                        alternatives=previous.setdefault("historical_"+field,[])
                        if row[field] not in alternatives:
                            alternatives.append(row[field])
    counts={}
    for row in records.values():
        counts[row["kind"]]=counts.get(row["kind"],0)+1
    return {"schema_version":1,"policy":old["policy"],"sources":list(sources.values()),
            "counts":counts,"records":list(records.values())}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("previous",type=Path)
    p.add_argument("incoming",type=Path)
    p.add_argument("output",type=Path)
    args=p.parse_args()
    old=json.loads(args.previous.read_text(encoding="utf-8"))
    new=json.loads(args.incoming.read_text(encoding="utf-8"))
    result=merge(old,new)
    with args.output.open("x",encoding="utf-8") as f:
        json.dump(result,f,ensure_ascii=False,indent=2)
        f.write("\n")
    print(result["counts"])

if __name__=="__main__":
    main()
