#!/usr/bin/env python3
"""Install only the Today placement and tile-sizing correction."""
import base64
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile

# These patches were derived from and checked against the pinned GitHub blobs.
PATCHES = {"docs/experimental.js":["c171133b791d13900e23fb9697d49d49d34ed783","004ff355f0e188a065848ac23f2996c28dad0e18"]}
DIFFS = {"docs/experimental.js":"--- a/docs/experimental.js\n+++ b/docs/experimental.js\n@@ -168,6 +168,24 @@\n  // Workspace bands are independent of viewport size: resizing the window scales\n  // or scrolls the workspace, never changes its saved tile coordinates.\n  function workspaceBands(groups){const base=groups.length===1?6:12;const widths=new Map(groups.map(g=>[g.id,Math.min(MAX_COLUMNS,Math.max(6,g.columns||6))]));const bands=[];let band=[],used=0;for(const g of groups){const w=widths.get(g.id);if(band.length&&used+w>base){bands.push(band);band=[];used=0;}band.push({id:g.id,x:used,w});used+=w;if(used>=base){bands.push(band);band=[];used=0;}}if(band.length)bands.push(band);return {bands,width:Math.max(base,...bands.map(b=>b.reduce((n,g)=>n+g.w,0))),base,widths};}\n+ // Today is an extra row, not part of the existing board's fit calculation.\n+ function withoutTodayForFit(groups){\n+  const kept=groups.map(g=>({...g,tiles:g.tiles.filter(t=>t.id!==\"today\")})).filter(g=>g.tiles.length||g.id!==\"today-utility\");\n+  return kept.length?kept:groups;\n+ }\n+ function placeTodayBelow(groups,priority=null){\n+  const today=groups.flatMap(g=>g.tiles).find(t=>t.id===\"today\");\n+  if(!today)return false;\n+  const group=groups.find(g=>g.tiles.includes(today));\n+  const packed=pack(group.tiles.filter(t=>t!==today).map(t=>({...t,w:t.w||(sizes[t.size]||sizes.medium)[0],h:t.h||(sizes[t.size]||sizes.medium)[1]})),Math.max(6,group.columns||6),priority);\n+  // The last existing band is the anchor; never repack the original tiles.\n+  const last=groups.filter(g=>g.tiles.some(t=>t!==today)).at(-1)||group;\n+  const old=last===group?packed:pack(last.tiles.map(t=>({...t,w:t.w||(sizes[t.size]||sizes.medium)[0],h:t.h||(sizes[t.size]||sizes.medium)[1]})),Math.max(6,last.columns||6),priority);\n+  const bottom=Math.max(0,...[...old.values()].map(r=>r.y+r.h));\n+  if(last!==group){group.tiles=group.tiles.filter(t=>t!==today);last.tiles.push(today);}\n+  today.x=0;today.y=bottom;\n+  return true;\n+ }\n  function fitWorkspace(width,height,columns,bands,gap,rowGap,list=false){\n  const min=36, max=110;\n  const widthLimit=Math.floor((width-(columns-1)*gap)/Math.max(1,columns));\n@@ -294,12 +312,10 @@\n   const groupLimit=()=>MAX_COLUMNS;\n   function pinToday(){\n  if(layout.locked||tiles().some(t=>t.id===\"today\"))return false;\n- const g=layout.groups[layout.groups.length-1],width=groupCols(g),taken=[...pack(g.tiles.map(dimensions),width,priority).values()],bottom=Math.max(0,...taken.map(r=>r.y+r.h));\n- for(let y=0;y<=bottom;y++)for(let x=0;x<=width-2;x++)if(!taken.some(r=>x<r.x+r.w&&x+2>r.x&&y<r.y+r.h&&y+2>r.y)){g.tiles.push({...makeTile(\"today\"),x,y});return true;}\n- return false;\n+ const g=layout.groups[layout.groups.length-1];g.tiles.push(makeTile(\"today\"));return placeTodayBelow(layout.groups,priority);\n }\n  function seedMissing(){for(const g of layout.groups){const packed=pack(g.tiles.map(dimensions),Math.max(6,g.columns||6),priority);for(const tile of g.tiles){const r=packed.get(tile.id);if(!Number.isFinite(tile.x)||!Number.isFinite(tile.y)){tile.x=r.x;tile.y=r.y;}}}}\n-  function metrics(){if(drag?.moved)return;const canvas=workspaceBands(layout.groups);gap=[3,6,10].includes(spacingOptions[activePreset])?spacingOptions[activePreset]:named[activePreset]?.spacing||6;\n+  function metrics(){if(drag?.moved)return;const canvas=workspaceBands(layout.groups),fitGroups=withoutTodayForFit(layout.groups),fitCanvas=workspaceBands(fitGroups);gap=[3,6,10].includes(spacingOptions[activePreset])?spacingOptions[activePreset]:named[activePreset]?.spacing||6;\n    const approved=(activePreset===ownerLayoutId||activePreset===\"classic\"||activePreset===\"custom\")&&fitMode()===\"fill\";\n    const zoom=Number(getComputedStyle(document.body).getPropertyValue(\"--dk-library-zoom\").trim())||1;\n    if(approved){gap/=zoom;dlg.style.setProperty(\"padding-inline\",32/zoom+\"px\",\"important\");grid.style.paddingInline=5/zoom+\"px\";grid.style.rowGap=8/zoom+\"px\";}\n@@ -312,7 +328,7 @@\n    const unit=Math.max(48,Math.floor((width-(canvas.base-1)*gap)/canvas.base));\n    columnStep=unit+gap;cell=list?48:Math.max(36,Math.min(110,unit));\n    if(fit){\n-    const bands=canvas.bands.map(band=>band.map(item=>{const g=layout.groups.find(g=>g.id===item.id),p=pack(g.tiles.map(dimensions),item.w,priority),sub=groupNodes.get(item.id),heading=sub?.previousElementSibling,hs=heading&&getComputedStyle(heading),header=heading&&!heading.hidden?Math.ceil(heading.getBoundingClientRect().height+px(hs.marginTop)+px(hs.marginBottom)):0;return {rows:Math.max(0,...[...p.values()].map(r=>r.y+r.h)),header,minHeight:95,emptyHeight:96};}));\n+    const bands=fitCanvas.bands.map(band=>band.map(item=>{const g=fitGroups.find(g=>g.id===item.id),p=pack(g.tiles.map(dimensions),item.w,priority),sub=groupNodes.get(item.id),heading=sub?.previousElementSibling,hs=heading&&getComputedStyle(heading),header=heading&&!heading.hidden?Math.ceil(heading.getBoundingClientRect().height+px(hs.marginTop)+px(hs.marginBottom)):0;return {rows:Math.max(0,...[...p.values()].map(r=>r.y+r.h)),header,minHeight:95,emptyHeight:96};}));\n     const height=Math.max(1,(grid.clientHeight||Math.max(120,dlg.clientHeight-10))-px(style.paddingTop)-px(style.paddingBottom)-4);\n     const result=fitWorkspace(width,height,canvas.width,bands,gap,px(style.rowGap)||8,list);\n     columnStep=(fitMode()===\"fill\"?Math.max(36,Math.floor((width-(canvas.width-1)*gap)/canvas.width)):result.unit)+gap;cell=result.cell;\n@@ -536,7 +552,7 @@\n   setEditing(false);const timer=setInterval(live,1000);const playerTimer=setInterval(()=>{const t=tiles().find(x=>x.id===\"showPlayer\");if(t)void refreshOne(t);},4000);mediaTimer=setInterval(rotate,500);\n   dlg.dkDispose=()=>{if(disposed)return;if(drag)endPointer(null,true);disposed=true;for(const n of nodes.values())void window.DKMetroMediaPreview?.clear(n);stopTVPreview();document.removeEventListener(\"visibilitychange\",tvVisibility);document.removeEventListener(\"pointerdown\",hideOutsideControls,true);document.removeEventListener(\"pointermove\",trackTilePointer,true);window.removeEventListener(\"blur\",hideAllControls);clearInterval(timer);clearInterval(playerTimer);clearInterval(mediaTimer);observer.disconnect();window.removeEventListener(\"blur\",cancelDragOnBlur);window.removeEventListener(\"dk-favorites-changed\",refreshFavorites);window.removeEventListener(\"dk-radio-favorites-changed\",refreshFavorites);window.removeEventListener(\"dk-library-availability-changed\",refreshAvailability);window.removeEventListener(\"dk-library-history-changed\",refreshHistory);document.removeEventListener(\"keydown\",keyboard);closeMenu();for(const id of urls.keys())clearArt(id);dlg.remove();onClose();};\n   if(!mount)dlg.addEventListener(\"close\",dlg.dkDispose,{once:true});\n-  seedMissing();try{const pinKey=key+\".today-added-v1\";if(localStorage.getItem(pinKey)!==\"yes\"&&(tiles().some(t=>t.id===\"today\")||pinToday())){save();localStorage.setItem(pinKey,\"yes\");}}catch(_){}paint();save();if(restoreOwnerLayout){try{const stored=JSON.parse(localStorage.getItem(presetKey)||\"null\");if(stored?.active===ownerLayoutId&&stored.profiles?.[ownerLayoutId])localStorage.setItem(ownerRestoreKey,\"yes\");}catch(_){}}if(restoring){try{const stored=JSON.parse(localStorage.getItem(presetKey)||\"null\");if(stored?.active===activePreset&&stored.profiles?.[activePreset])localStorage.setItem(restoreKey,\"yes\");}catch(_){}}if(!mount)dlg.showModal();rotate();const firstPlayer=tiles().find(t=>t.id===\"showPlayer\");if(firstPlayer)void refreshOne(firstPlayer);\n+  seedMissing();try{const pinKey=key+\".today-added-v1\";if(localStorage.getItem(pinKey)!==\"yes\"&&(tiles().some(t=>t.id===\"today\")||pinToday())){save();localStorage.setItem(pinKey,\"yes\");}const placementKey=key+\".today-below-v2\";if(localStorage.getItem(placementKey)!==\"yes\"&&tiles().some(t=>t.id===\"today\")){placeTodayBelow(layout.groups,priority);save();localStorage.setItem(placementKey,\"yes\");}}catch(_){}paint();save();if(restoreOwnerLayout){try{const stored=JSON.parse(localStorage.getItem(presetKey)||\"null\");if(stored?.active===ownerLayoutId&&stored.profiles?.[ownerLayoutId])localStorage.setItem(ownerRestoreKey,\"yes\");}catch(_){}}if(restoring){try{const stored=JSON.parse(localStorage.getItem(presetKey)||\"null\");if(stored?.active===activePreset&&stored.profiles?.[activePreset])localStorage.setItem(restoreKey,\"yes\");}catch(_){}}if(!mount)dlg.showModal();rotate();const firstPlayer=tiles().find(t=>t.id===\"showPlayer\");if(firstPlayer)void refreshOne(firstPlayer);\n  }\n- return {open,defaults,ownerScreenshotLayout,activateBalancedDefault,presetLayout,presets,normalize,migrate,upgradeUtilitySizes,moveTiles,place,pack,sizes,catalog,palette,glyphs,sectionCapacity,sectionColumns,trackWidth,intervalFor,swapTilePositions,animateTilePositions,resizeMenu,resizePlan,resizeFromDrag,planTileDrop,freeBoardPlan,layoutName,readNamedLayouts,workspaceBands,fitWorkspace,MAX_COLUMNS,favoriteTarget,favoriteLabel,paintTileFavorite,toggleTileFavorite};\n+ return {open,defaults,ownerScreenshotLayout,activateBalancedDefault,presetLayout,presets,normalize,migrate,upgradeUtilitySizes,moveTiles,place,pack,sizes,catalog,palette,glyphs,sectionCapacity,sectionColumns,trackWidth,intervalFor,swapTilePositions,animateTilePositions,resizeMenu,resizePlan,resizeFromDrag,planTileDrop,freeBoardPlan,withoutTodayForFit,placeTodayBelow,layoutName,readNamedLayouts,workspaceBands,fitWorkspace,MAX_COLUMNS,favoriteTarget,favoriteLabel,paintTileFavorite,toggleTileFavorite};\n });\n"}
PAYLOADS = {}
ASSETS = {}
MANIFEST="runtime-overrides.json"
def blob(data):
    return hashlib.sha1(("blob %d\0"%len(data)).encode()+data).hexdigest()
def local_bytes(app,name):
    p=app/name
    if p.resolve()!=p or p.is_symlink():
        raise RuntimeError("Unsafe local path: "+name)
    if not p.exists(): return None
    if not p.is_file(): raise RuntimeError("Not a regular file: "+name)
    return p.read_bytes()
def atomic(source,dest):
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as tmp:
        temp=Path(tmp.name)
    try:
        shutil.copy2(source,temp)
        os.replace(temp,dest)
    finally:
        temp.unlink(missing_ok=True)
def launch(app):
    log=Path(os.environ.get("XDG_STATE_HOME",str(Path.home()/".local/state")))/"dk-media-window/startup.log"
    log.parent.mkdir(parents=True,exist_ok=True)
    with log.open("ab") as stream:
        subprocess.Popen([str(app/"DK Kinehall"),"--class=org.dksoftworks.dkmediawindow"],
            cwd=app,env={**os.environ,"CHROME_DESKTOP":"org.dksoftworks.dkmediawindow.desktop"},
            stdin=subprocess.DEVNULL,stdout=stream,stderr=stream,start_new_session=True)
def main():
    app=Path(os.environ.get("DK_KINEHALL_DIR",str(Path.home()/"DKLab/Projects/DK Media Window"))).resolve(strict=True)
    if not os.access(app/"DK Kinehall",os.X_OK): raise RuntimeError("Existing programme not found")
    with (app/".dk-update.lock").open("a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        raw=local_bytes(app,MANIFEST)
        m=json.loads(raw)
        files=m.get("files")
        if m.get("schema")!=1 or not isinstance(files,list) or any(
            not isinstance(x,str) or not re.fullmatch(r"(?:docs|desktop)/[A-Za-z0-9_. /-]+",x)
            or any(p in ("",".","..") for p in x.split("/")) for x in files
        ) or len(set(files))!=len(files):
            raise RuntimeError("Incompatible local override manifest; no changes made")
        with tempfile.TemporaryDirectory(prefix="dk-today-layout-update-") as tmp:
            stage=Path(tmp)
            originals={}
            def prepare(name,data):
                current=local_bytes(app,name)
                if current==data:return
                originals[name]=current
                dst=stage/name
                dst.parent.mkdir(parents=True,exist_ok=True)
                if current is not None:shutil.copy2(app/name,dst)
                dst.write_bytes(data)
            for name,(old,new) in PATCHES.items():
                current=local_bytes(app,name)
                if current is None:raise RuntimeError("Existing source missing: "+name)
                if blob(current)==new:continue
                print("Checking "+name,flush=True)
                dst=stage/name
                dst.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(app/name,dst)
                diff=DIFFS[name].encode("utf-8")
                check=subprocess.run(["git","apply","--check","-"],input=diff,cwd=stage,capture_output=True)
                if check.returncode:
                    reverse=subprocess.run(["git","apply","--reverse","--check","-"],input=diff,cwd=stage,capture_output=True)
                    if reverse.returncode==0 and blob(current)!=old:
                        dst.unlink()
                        continue
                    raise RuntimeError("Conflicting local changes in "+name+"; nothing installed. "+check.stderr.decode(errors="replace").strip())
                subprocess.run(["git","apply","-"],input=diff,cwd=stage,check=True)
                if blob(current)==old and blob(dst.read_bytes())!=new:
                    raise RuntimeError("Patched file integrity failure: "+name)
                originals[name]=current
            for name,sha in ASSETS.items():
                current=local_bytes(app,name)
                if current is not None and blob(current)!=sha:
                    raise RuntimeError("Different existing Today file: "+name)
                data=base64.b64decode(PAYLOADS[name],validate=True)
                if blob(data)!=sha:raise RuntimeError("Embedded payload integrity failure: "+name)
                if current is None:prepare(name,data)
            for name in [*PATCHES,*ASSETS]:
                if name not in files:files.append(name)
            for name in files:
                if name not in originals and local_bytes(app,name) is None:
                    raise RuntimeError("Existing override missing: "+name)
            if json.loads(raw)!=m:
                prepare(MANIFEST,(json.dumps(m,indent=2)+"\n").encode())
            if not originals:
                print("Today layout correction already installed.")
                return
            stop=runpy.run_path(str(app/"maintenance/accept_local_standalone.py"))["stop"]
            archive=Path.home()/"DKLab/Archives/DK Media Window"
            archive.mkdir(parents=True,exist_ok=True)
            backup=Path(tempfile.mkdtemp(prefix="today-layout-rollback-",dir=archive))
            created=[]
            for name,current in originals.items():
                if local_bytes(app,name)!=current:raise RuntimeError("Concurrent modification: "+name)
                if current is None:created.append(name)
                else:
                    dst=backup/"files"/name
                    dst.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copy2(app/name,dst)
            (backup/"rollback.json").write_text(json.dumps({"created":created,"files":[n for n in originals if n not in created]},indent=2)+"\n")
            print("Rollback:",backup,flush=True)
            stop(app)
            installed=[]
            try:
                for name,current in originals.items():
                    if local_bytes(app,name)!=current:raise RuntimeError("Concurrent modification: "+name)
                    atomic(stage/name,app/name)
                    installed.append(name)
                launch(app)
            except BaseException:
                for name in reversed(installed):
                    if name in created:(app/name).unlink(missing_ok=True)
                    else:atomic(backup/"files"/name,app/name)
                raise
            print("Today layout correction installed; launch requested.")
            print("Changed:",", ".join(installed))
            print("Only experimental.js and any necessary override entry changed. Existing artwork and other files not replaced.")
if __name__=="__main__":main()
