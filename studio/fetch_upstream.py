"""Explicit source acquisition; no build or install."""
import argparse, json, pathlib, re, subprocess
p=argparse.ArgumentParser()
p.add_argument("destination",type=pathlib.Path)
p.add_argument("names",nargs="+")
a=p.parse_args()
projects=json.loads(pathlib.Path(__file__).with_name("upstream-lock.json").read_text())["projects"]
selected=projects if a.names==["all"] else [x for x in projects if x["name"] in a.names]
if not selected or (a.names!=["all"] and set(a.names)!={x["name"] for x in selected}): p.error("Unknown project")
root=a.destination.resolve()
root.mkdir(parents=True,exist_ok=True)
for x in selected:
    if not re.fullmatch(r"[A-Za-z0-9_-]+",x["name"]) or not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",x["repo"]) or not re.fullmatch(r"[0-9a-f]{40}",x["commit"]): raise SystemExit("Invalid pin")
    target=root/x["name"]
    target.mkdir()
    def git(*cmd):
        return subprocess.run(["git","-C",str(target),*cmd],check=True,text=True,stdout=subprocess.PIPE).stdout.strip()
    git("init")
    git("remote","add","origin","https://github.com/"+x["repo"]+".git")
    git("fetch","--depth=1","origin",x["commit"])
    git("checkout","--detach","FETCH_HEAD")
    if git("rev-parse","HEAD")!=x["commit"]: raise SystemExit("Unexpected identity")
    print(x["name"],"acquired; build pending")
