/* Metro sidebar: shared Start packing, independent preferences, original navigation nodes. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DKMetroSidebar=api;})(globalThis,function(){
"use strict";
const engine=typeof module==="object"&&module.exports?require("./live-tile-engine.js"):globalThis.DKLiveTileEngine;
const key="dk-kinehall.sidebar.metro.v1",profilesKey=key+".layouts.v1";
const integer=(x,min,max,fallback)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):fallback;
const preset={dkNavHome:[0,0,4,2],dkNavLibrary:[0,2,4,2],tabMovies:[0,4,2,2],tabTV:[2,4,2,2],libraryLiveTV:[0,6,4,2],libraryRadio:[0,8,2,2],dkNavWatch:[2,8,2,2],dkNavCollections:[0,10,2,2],dkNavRecordings:[2,10,2,2],showPlayer:[0,12,4,1],dkNavAddons:[0,13,1,1],dkNavSkins:[1,13,1,1],librarySettings:[2,13,1,1],dkSidebarServer:[3,13,1,1]};
function defaults(ids){return {version:2,width:null,locked:false,liveTiles:true,priority:null,tiles:ids.map((id,i)=>{const [x,y,w,h]=preset[id]||[0,14+i,2,2];return {id,x,y,w,h,color:null,locked:false,live:true};})};}
function normalize(raw,ids){
 const d=defaults(ids),known=new Map((Array.isArray(raw?.tiles)?raw.tiles:[]).filter(t=>t&&ids.includes(t.id)).map(t=>[t.id,t]));
 d.width=integer(raw?.width,170,520,null);d.locked=raw?.locked===true;d.liveTiles=raw?.liveTiles!==false;d.priority=ids.includes(raw?.priority)?raw.priority:null;
 let appendY=Math.min(190,Math.max(14,...[...known.values()].map(t=>integer(t.y,0,200,0)+integer(t.h,1,6,2))));
 d.tiles=d.tiles.map(t=>{const v=known.get(t.id);if(!v){if(known.size&&["resume","next","discover","dkNavStudio","dkNavProfiles","today"].includes(t.id)){const added={...t,x:0,y:appendY,w:2,h:2};appendY+=2;return added;}return t;}const color=/^#[0-9a-f]{6}$/i.test(v.color)?v.color:null,locked=v.locked===true;
 if(raw?.version!==2&&v.x===0&&v.y===ids.indexOf(t.id)&&v.w===0&&v.h===1)return {...t,color,locked};
 return {id:t.id,x:integer(v.x,0,11,t.x),y:integer(v.y,0,200,t.y),w:integer(v.w,0,12,t.w),h:integer(v.h,1,6,t.h),color,locked,live:v.live!==false};});return d;
}
const cleanName=value=>String(value??"").trim().replace(/\s+/g," ").slice(0,60);
function normalizeProfiles(raw,ids,legacy){
 const out={active:"default",working:normalize(raw?.working||legacy,ids),layouts:{}};
 for(const [id,item] of Object.entries(raw?.layouts&&typeof raw.layouts==="object"?raw.layouts:{}).slice(0,100)){
  if(!/^sidebar-[a-z0-9-]{1,80}$/i.test(id)||!cleanName(item?.name)||!Array.isArray(item?.saved?.tiles))continue;
  out.layouts[id]={name:cleanName(item.name),saved:normalize(item.saved,ids),working:normalize(item.working||item.saved,ids)};
 }
 if(Object.hasOwn(out.layouts,raw?.active))out.active=raw.active;
 return out;
}
/* The sidebar's direct editing gesture is the shared controller for both surfaces.
 * Layout adapters own grid geometry, persistence and media nodes, not pointer state. */
// Convert viewport rectangles to the actual fixed-position containing block.
function viewportPlacement(node){
 const style=node.style,put=(k,v)=>style.setProperty(k,v,"important"),px=(k,v)=>put(k,v+"px");
 for(const [k,v] of Object.entries({position:"fixed",right:"auto",bottom:"auto",margin:"0",transform:"none",translate:"none",scale:"none",rotate:"none",animation:"none",transition:"none","box-sizing":"border-box","min-width":"0","min-height":"0","max-width":"none","max-height":"none","pointer-events":"none"}))put(k,v);
 px("left",0);px("top",0);px("width",100);px("height",100);
 const origin=node.getBoundingClientRect();px("left",100);px("top",100);const offset=node.getBoundingClientRect();
 const sx=(offset.left-origin.left)/100||1,sy=(offset.top-origin.top)/100||1;
 return (left,top,width,height)=>{px("left",(left-origin.left)/sx);px("top",(top-origin.top)/sy);px("width",width/sx);px("height",height/sy);};
}
function createTileEditor({get,set,begin,delta,snapshot,move,beforeFinish=()=>{},finish,suppress,host,draggingClass,floatingClass,strip}){
 function highlight(d,node){if(d.target===node)return;d.target?.classList.remove("dk-tile-drop-target");d.target=node;node?.classList.add("dk-tile-drop-target");}
 function start(e,tile,node){if(get()||e.button!==0)return;const d=begin(e,tile,node);if(!d)return;
  Object.assign(d,{node,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,bounds:node.getBoundingClientRect(),moved:false,ghost:null,target:null});set(d);node.setPointerCapture(d.pointer);
 }
 function motion(e){const d=get();if(!d||d.pointer!==e.pointerId)return;const v=delta(d,e);
  if(!d.moved&&Math.hypot(v.dx,v.dy)<(d.resize?5:8))return;
  if(!d.moved){snapshot();d.moved=true;d.node.classList.add(draggingClass);
   if(!d.resize){const ghost=d.node.cloneNode(true);ghost.removeAttribute("id");ghost.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));ghost.querySelectorAll(strip).forEach(n=>n.remove());ghost.classList.add(floatingClass);ghost.setAttribute("aria-hidden","true");ghost.tabIndex=-1;const style=getComputedStyle(d.node);Object.assign(ghost.style,{position:"fixed",left:d.bounds.left+"px",top:d.bounds.top+"px",width:d.bounds.width+"px",height:d.bounds.height+"px",margin:"0",backgroundColor:style.backgroundColor,color:style.color,pointerEvents:"none",zIndex:"10001"});host().append(ghost);d.ghost=ghost;d.placeGhost=viewportPlacement(ghost);}
  }
  e.preventDefault();if(d.placeGhost)d.placeGhost(d.bounds.left+e.clientX-d.startX,d.bounds.top+e.clientY-d.startY,d.bounds.width,d.bounds.height);move(d,e,v,highlight);
 }
 function end(e,cancel=false){const d=get();if(!d||e&&e.pointerId!==d.pointer)return;
  const context=beforeFinish(d,e,cancel);
  highlight(d,null);d.ghost?.remove();set(null);d.node.classList.remove(draggingClass);
  if(d.node.hasPointerCapture(d.pointer))d.node.releasePointerCapture(d.pointer);
  if(d.moved||d.resize)suppress(Date.now()+450);if(d.moved)finish(d,e,cancel,context);
 }
 function bind(node,tile){node.addEventListener("pointerdown",e=>start(e,tile,node));node.addEventListener("pointermove",motion);node.addEventListener("pointerup",e=>end(e));node.addEventListener("pointercancel",e=>end(e,true));node.addEventListener("lostpointercapture",e=>end(e,true));}
 return {bind,end,highlight};
}
// Exact two-dimensional placement. Unaffected tiles stay where they are;
// only actual collisions move. A resize keeps its original top-left corner.
function sidebarCellPlan(tiles,initial,id,wanted,cols){
 const source=initial.get(id),active=tiles.find(t=>t.id===id);
 if(!source||!active||active.locked||!Number.isInteger(cols)||cols<1||![wanted.x,wanted.y,wanted.w,wanted.h].every(Number.isFinite))return null;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,Math.round(v)));
 const w=clamp(wanted.w,1,cols),h=clamp(wanted.h,1,6);
 const target={x:clamp(wanted.x,0,cols-w),y:clamp(wanted.y,0,200),w,h};
 const out=new Map(),displaced=[];
 const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const free=r=>r.x>=0&&r.x+r.w<=cols&&r.y>=0&&r.y<=200&&![...out.values()].some(p=>overlap(r,p));
 for(const t of tiles){if(t.id===id||!t.locked)continue;const r=initial.get(t.id);if(!r||!free(r))return null;out.set(t.id,{...r});}
 if(!free(target))return null;out.set(id,target);
 for(const t of tiles){if(t.id===id||out.has(t.id))continue;const r=initial.get(t.id);if(!r)return null;if(free(r))out.set(t.id,{...r});else displaced.push([t.id,r]);}
 displaced.sort((a,b)=>a[1].y-b[1].y||a[1].x-b[1].x);
 for(const [tid,r] of displaced){
  let best=null,bestCost=Infinity;
  const maxY=Math.min(200,Math.max(r.y,source.y,...[...out.values()].map(p=>p.y+p.h)));
  for(let y=0;y<=maxY;y++)for(let x=0;x<=cols-r.w;x++){
   const candidate={x,y,w:r.w,h:r.h};
   const cost=Math.abs(y-r.y)+Math.abs(x-r.x);
   const rank=cost*100+(overlap(candidate,source)?0:10)+Math.abs(y-r.y);
   if(rank<bestCost&&free(candidate)){best=candidate;bestCost=rank;}
  }
  if(!best)return null;out.set(tid,best);
 }
 const changed=[...out].some(([tid,r])=>{const p=initial.get(tid);return p.x!==r.x||p.y!==r.y||p.w!==r.w||p.h!==r.h;});
 return {columns:cols,positions:out,changed};
}
function sidebarStackPlan(tiles,initial,id,wanted,cols){
 const active=tiles.find(t=>t.id===id),source=initial.get(id);
 if(!active||active.locked||!source||!Number.isInteger(cols)||cols<1||![wanted.x,wanted.y].every(Number.isFinite))return null;
 const ordered=tiles.map(t=>({t,r:initial.get(t.id)}));
 if(ordered.some(({r})=>!r||!Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<1||r.w>cols||r.h<1))return null;
 ordered.sort((a,b)=>a.r.y-b.r.y||a.r.x-b.r.x);
 const lane=ordered.every(({r})=>r.x===source.x),remaining=ordered.filter(({t})=>t.id!==id);
 const cy=wanted.y+source.h/2,cx=wanted.x+source.w/2,down=wanted.y>source.y||wanted.y===source.y&&wanted.x>source.x;
 let index=remaining.findIndex(({r})=>cy<r.y+r.h/2||cy===r.y+r.h/2&&(lane?!down:cx<r.x+r.w/2||cx===r.x+r.w/2&&!down));
 if(index<0)index=remaining.length;remaining.splice(index,0,{t:active,r:source});
 const out=new Map(),overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const free=r=>r.x>=0&&r.x+r.w<=cols&&r.y>=0&&r.y<=200&&![...out.values()].some(q=>overlap(q,r));
 for(const {t,r} of ordered)if(t.locked){if(!free(r))return null;out.set(t.id,{...r});}
 let cursor=0;
 for(const {t,r} of remaining){
  if(t.locked){cursor=Math.max(cursor,lane?r.y+r.h:r.y*cols+r.x+r.w);continue;}
  let found=null;
  for(let c=cursor;c<=(lane?200:200*cols+cols-1);c++){const q={x:lane?r.x:c%cols,y:lane?c:Math.floor(c/cols),w:r.w,h:r.h};if(free(q)){found=q;break;}}
  if(!found)return null;out.set(t.id,found);cursor=lane?found.y+found.h:found.y*cols+found.x+found.w;
 }
 return {columns:cols,positions:out,changed:[...out].some(([tid,r])=>{const old=initial.get(tid);return r.x!==old.x||r.y!==old.y||r.w!==old.w||r.h!==old.h;})};
}
function sidebarResizePlan(tiles,initial,id,w,h,cols){
 const p=initial.get(id);if(!p||!Number.isFinite(w)||!Number.isFinite(h))return null;
 return sidebarCellPlan(tiles,initial,id,{x:p.x,y:p.y,w:Math.max(1,Math.min(cols-p.x,Math.round(w))),h},cols);
}
function sidebarDropCell(rect,point,grid,zoom,step,rowStep,grab){
 return {x:Math.round((point.x-grid.left-grab.x)/zoom/step),y:Math.round((point.y-grid.top-grab.y)/zoom/rowStep),w:rect.w,h:rect.h};
}
function attach({shell,side,nav,bottom,pack,getMedia,openMedia,openLibrary}){
 if(!shell||!side||!nav||!bottom||typeof pack!=="function"||side.dataset.sidebarInstalled)return;
 side.dataset.sidebarInstalled="true";
 const root=document.documentElement,wrap=document.createElement("div");wrap.className="dk-sidebar-grid";nav.before(wrap);wrap.append(nav,bottom);
 const buttons=[...wrap.querySelectorAll("button.dk-cinema-nav-button,#dkSidebarServer")],byId=new Map(buttons.map(b=>[b.id,b])),ids=[...byId.keys()];
 let layout;try{layout=normalize(JSON.parse(localStorage.getItem(key)),ids);if(localStorage.getItem("dk-kinehall.windows-sidebar-gold.v1")!=="yes"){const t=layout.tiles.find(t=>t.id==="dkNavHome");if(t)t.color=null;localStorage.setItem("dk-kinehall.windows-sidebar-gold.v1","yes");}}catch(_){layout=defaults(ids);}
 let profiles;try{profiles=normalizeProfiles(JSON.parse(localStorage.getItem(profilesKey)),ids,layout);}catch(_){profiles=normalizeProfiles(null,ids,layout);}
 const purpleMigration="dk-kinehall.windows-sidebar-purple.v3";try{if(localStorage.getItem(purpleMigration)!=="yes"){for(const state of [profiles.working,...Object.values(profiles.layouts).flatMap(p=>[p.saved,p.working])]){const t=state.tiles.find(t=>t.id==="dkNavHome");if(t)t.color=null;}localStorage.setItem(profilesKey,JSON.stringify(profiles));localStorage.setItem(purpleMigration,"yes");}}catch(_){}
 layout=normalize(profiles.active==="default"?profiles.working:profiles.layouts[profiles.active].working,ids);
 const grip=document.createElement("div");grip.className="dk-sidebar-width-grip";grip.title="Drag to resize sidebar";grip.tabIndex=0;grip.setAttribute("role","separator");grip.setAttribute("aria-label","Sidebar width");grip.setAttribute("aria-orientation","vertical");side.append(grip);
 let cols=3,step=60,rowStep=60,rects=new Map(),drag=null,wd=null,menu=null,suppress=0,undo=[];
 const active=()=>root.dataset.dkAppearance==="metro"&&!shell.classList.contains("dk-cinema-collapsed")&&!shell.classList.contains("dk-start-shell")&&innerWidth>620;
 const snapshot=()=>{undo.push(JSON.stringify(layout));if(undo.length>25)undo.shift();};
 const save=()=>{const copy=normalize(layout,ids);if(profiles.active==="default")profiles.working=copy;else if(profiles.layouts[profiles.active])profiles.layouts[profiles.active].working=copy;try{localStorage.setItem(profilesKey,JSON.stringify(profiles));localStorage.setItem(key,JSON.stringify(layout));return true;}catch(_){return false;}};
 const tile=id=>layout.tiles.find(t=>t.id===id);
 const liveIDs=new Set([...engine.rotating,"libraryLiveTV","showPlayer"]);
 const isLive=id=>engine.enabled(layout,tile(id));
 function draw(preview=null){
  const on=active();side.classList.toggle("dk-sidebar-tiles-active",on);side.classList.toggle("dk-sidebar-edit-locked",layout.locked);shell.classList.toggle("dk-sidebar-custom",on&&!!layout.width);
  if(layout.width)shell.style.setProperty("--dk-sidebar-custom-width",layout.width+"px");else shell.style.removeProperty("--dk-sidebar-custom-width");
  grip.setAttribute("aria-valuemin","170");grip.setAttribute("aria-valuemax","520");grip.setAttribute("aria-valuenow",String(Math.round(side.getBoundingClientRect().width)));
  if(!on||!wrap.clientWidth)return;
  if(!drag){const zoom=side.getBoundingClientRect().width/(side.offsetWidth||1)||1;cols=Math.max(4,Math.min(12,Math.floor(wrap.clientWidth*zoom/44)));step=(wrap.clientWidth+3)/cols;rowStep=step;}
  wrap.style.setProperty("--sidebar-cols",String(cols));wrap.style.setProperty("--sidebar-cell",Math.max(20,rowStep-3)+"px");
  rects=preview?.positions||drag?.previewPlan?.positions||drag?.initial||pack(layout.tiles.map(t=>({...t,w:t.w||cols})),cols,layout.priority);
  for(const t of layout.tiles){const b=byId.get(t.id),p=rects.get(t.id);if(!p)continue;b.style.gridColumn=(p.x+1)+" / span "+p.w;b.style.gridRow=(p.y+1)+" / span "+p.h;b.dataset.sidebarCompact=String(p.w===1&&p.h===1);b.dataset.sidebarTall=String(p.h>1);b.dataset.sidebarLocked=String(layout.locked||t.locked);
   if(t.color){b.style.setProperty("--dk-sidebar-tile-color",t.color);const rgb=[1,3,5].map(i=>parseInt(t.color.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);b.style.setProperty("--dk-sidebar-tile-ink",.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?"#181818":"#fff");}else{b.style.removeProperty("--dk-sidebar-tile-color");b.style.removeProperty("--dk-sidebar-tile-ink");}
  }
 }
 function applySidebarResize(t,plan){if(!plan)return false;const r=plan.positions.get(t.id);if(!r)return false;t.w=r.w;t.h=r.h;for(const item of layout.tiles){const q=plan.positions.get(item.id);if(q)Object.assign(item,{x:q.x,y:q.y});}layout.priority=null;return true;}
 function sidebarResize(t,w,h,positions=rects){return sidebarResizePlan(layout.tiles,positions,t.id,w,h,cols); }
 function change(fn){snapshot();fn();save();draw();}
 function close(){menu?.remove();menu=null;}
 function nameDialog(title,initial,accept){
  const dialog=document.createElement("dialog"),form=document.createElement("form"),heading=document.createElement("h2"),label=document.createElement("label"),input=document.createElement("input"),actions=document.createElement("div"),cancel=document.createElement("button"),submit=document.createElement("button"),error=document.createElement("p");
  dialog.className="dk-sidebar-name-dialog";heading.textContent=title;label.textContent="Layout name";input.type="text";input.maxLength=60;input.required=true;input.value=initial;label.append(input);error.setAttribute("role","alert");cancel.type="button";cancel.textContent="Cancel";cancel.onclick=()=>dialog.close();submit.type="submit";submit.textContent="Save";actions.append(cancel,submit);form.append(heading,label,error,actions);dialog.append(form);document.body.append(dialog);
  form.onsubmit=e=>{e.preventDefault();const name=cleanName(input.value);if(!name){error.textContent="Enter a layout name.";return;}const message=accept(name);if(message){error.textContent=message;return;}dialog.close();};dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.showModal();input.focus();input.select();
 }
 const currentName=()=>profiles.layouts[profiles.active]?.name||"Default Sidebar";
 const nameTaken=(name,except)=>name.toLowerCase()==="default sidebar"||Object.entries(profiles.layouts).some(([id,item])=>id!==except&&item.name.toLowerCase()===name.toLowerCase());
 function activateLayout(id){
  if(id!=="default"&&!Object.hasOwn(profiles.layouts,id)||id===profiles.active||drag||wd)return;
  save();profiles.active=id;layout=normalize(id==="default"?profiles.working:profiles.layouts[id].working,ids);undo=[];save();draw();liveTick();
 }
 function captureLayout(){const copy=normalize(layout,ids);if(copy.width===null&&side.getBoundingClientRect().width>=170)copy.width=integer(side.getBoundingClientRect().width,170,520,null);return copy;}
 function saveNamed(duplicate=false){
  if(Object.keys(profiles.layouts).length>=100){alert("Sidebar layout limit reached (100).");return;}
  nameDialog(duplicate?"Duplicate sidebar layout":"Save sidebar layout as",duplicate?currentName()+" copy":"",name=>{
   if(nameTaken(name))return "A layout with this name already exists.";
   if(drag||wd)return "Finish moving or resizing the tile first.";
   if(!save())return "Could not save sidebar preferences.";
   const id="sidebar-"+crypto.randomUUID(),copy=captureLayout(),previous=profiles.active;
   profiles.layouts[id]={name,saved:normalize(copy,ids),working:normalize(copy,ids)};profiles.active=id;
   const oldLayout=layout;layout=copy;if(!save()){delete profiles.layouts[id];profiles.active=previous;layout=oldLayout;return "Could not save the named layout.";}
   undo=[];draw();liveTick();return "";
  });
 }
 function renameNamed(){const id=profiles.active;if(!profiles.layouts[id])return;nameDialog("Rename sidebar layout",currentName(),name=>{if(nameTaken(name,id))return "A layout with this name already exists.";const old=profiles.layouts[id].name;profiles.layouts[id].name=name;if(!save()){profiles.layouts[id].name=old;return "Could not save the new name.";}return "";});}
 function updateNamed(){const item=profiles.layouts[profiles.active];if(!item)return;const old=item.saved;item.saved=captureLayout();if(!save()){item.saved=old;alert("Could not update the saved layout.");}}
 function deleteNamed(){const id=profiles.active;if(!profiles.layouts[id]||!confirm("Delete sidebar layout "+currentName()+"?"))return;const old=profiles.layouts[id],oldLayout=layout;delete profiles.layouts[id];profiles.active="default";layout=normalize(profiles.working,ids);if(!save()){profiles.layouts[id]=old;profiles.active=id;layout=oldLayout;alert("Could not delete the layout.");return;}undo=[];draw();liveTick();}
 function resetCurrent(){if(!confirm("Restore "+currentName()+" to its saved arrangement?"))return;change(()=>{layout=profiles.active==="default"?defaults(ids):normalize(profiles.layouts[profiles.active].saved,ids);});liveTick();}

 function openMenu(e,b){
  if(!active())return;e.preventDefault();e.stopPropagation();close();const t=b&&tile(b.id);menu=document.createElement("div");menu.className="dk-sidebar-tile-menu";menu.setAttribute("role","menu");
  const action=(label,fn)=>{const x=document.createElement("button");x.type="button";x.textContent=label;x.setAttribute("role","menuitem");x.onclick=()=>{close();fn();};menu.append(x);};
  action(layout.liveTiles===false?"Turn On Live Tiles":"Turn Off Live Tiles",()=>{change(()=>{layout.liveTiles=layout.liveTiles===false;});generation++;if(layout.liveTiles===false){stopPreview();for(const id of [...faces.keys()])clearFace(id);}due.clear();for(const id of liveIDs)syncArrows(id);liveTick();});
  if(t){
   const selection=window.DKTileMediaMenu?.(t.id,faces.get(t.id)?.item?.selection,action,()=>{syncFavorite(t.id);due.set(t.id,Date.now());void refreshFace(t.id,true,0);})||faces.get(t.id)?.item?.selection;
   if(t.id==="dkNavLibrary"){if(!selection?.local)action("Go to Library",()=>openLibrary());if(selection)action("Open displayed title",()=>openMedia(selection,t.id));}
   if(liveIDs.has(t.id))action(t.live===false?"Enable live tile":"Disable live tile",()=>{change(()=>{t.live=t.live===false;});if(t.live===false){if(t.id==="libraryLiveTV")stopPreview();clearFace(t.id);}else due.set(t.id,0);});
   action("Tile colour…",()=>{const c=window.DKAppearance?.theme()==="purple"?"#7935b8":getComputedStyle(b).getPropertyValue("--metro-role").trim();window.DKColourPicker.open({title:b.querySelector(".dk-cinema-nav-label")?.textContent||"Sidebar tile",fixedWhiteInk:true,current:t.color,fallback:c,apply:colour=>{if(tile(t.id)!==t)return;change(()=>{t.color=colour||null;});}});});
   if(!layout.locked&&!t.locked){
    const p=rects.get(t.id);if(p)window.DKExperimental?.resizeMenu(menu,{width:p.w,height:p.h,maxWidth:cols-p.x,maxHeight:6,close,apply:(w,h)=>{if(layout.locked||t.locked)return;const plan=sidebarResize(t,w,h);if(!plan||p.w===plan.positions.get(t.id).w&&p.h===plan.positions.get(t.id).h)return;const before=new Map(buttons.map(n=>[n.id,n.getBoundingClientRect()]));snapshot();applySidebarResize(t,plan);draw();save();window.DKExperimental?.animateTilePositions(byId,before);}});

    action("Reset tile",()=>change(()=>{Object.assign(t,defaults(ids).tiles.find(x=>x.id===t.id));layout.priority=t.id;}));
   }
   if(!layout.locked)action(t.locked?"Unlock tile":"Lock tile",()=>change(()=>{t.locked=!t.locked;}));
  }
  const heading=document.createElement("div");heading.className="dk-sidebar-layout-heading";heading.textContent="SIDEBAR LAYOUTS · "+currentName();menu.append(heading);
  action((profiles.active==="default"?"✓ ":"")+"Default Sidebar",()=>activateLayout("default"));
  for(const [id,item] of Object.entries(profiles.layouts).sort((a,b)=>a[1].name.localeCompare(b[1].name)))action((profiles.active===id?"✓ ":"")+item.name,()=>activateLayout(id));
  action("Save Sidebar Layout As…",()=>saveNamed());
  action("Duplicate Sidebar Layout…",()=>saveNamed(true));
  if(profiles.active!=="default"){action("Update Saved Layout",updateNamed);action("Rename Saved Layout…",renameNamed);action("Delete Saved Layout…",deleteNamed);}
  action(layout.locked?"Unlock sidebar":"Lock sidebar",()=>change(()=>{layout.locked=!layout.locked;}));
  action("Undo layout change",()=>{if(undo.length){layout=normalize(JSON.parse(undo.pop()),ids);save();draw();}});
  action("Reset sidebar layout",resetCurrent);
  document.body.append(menu);const br=b?.getBoundingClientRect(),fit=()=>{const mr=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(e.clientX||br?.left||8,innerWidth-mr.width-4))+"px";menu.style.top=Math.max(4,Math.min(e.clientY||br?.bottom||8,innerHeight-mr.height-4))+"px";};window.DKCompactMenus?.tile(menu,{tile:!!t,sidebar:true,fit});fit();menu.querySelector("button:not([hidden])")?.focus();
 }
 // Sidebar-only edge scrolling. The shared Windows tile editor is untouched.
 // Use viewport coordinates for the edge bands, and CSS pixels for scrollTop.
 function edgeVelocity(x,y,viewport,zoom){
  const {left,right,top,bottom}=viewport,height=bottom-top;
  if(height<=0||x<left-12||x>right+12||y<top-32||y>bottom+32)return 0;
  const band=Math.min(72,height/3);
  const topDepth=Math.max(0,Math.min(1,(top+band-y)/band));
  const bottomDepth=Math.max(0,Math.min(1,(y-bottom+band)/band));
  const depth=Math.max(topDepth,bottomDepth);
  return depth?(topDepth>bottomDepth?-1:1)*(90+810*depth*depth)/zoom:0;
 }
 let edgeFrame=0,edgeLast=0,edgeRemainder=0,edgePointer=null,lastDragPoint=null;
 function edgeStop(){
  if(edgeFrame)cancelAnimationFrame(edgeFrame);
  edgeFrame=0;edgeLast=0;edgeRemainder=0;edgePointer=null;
 }
 function sidebarViewport(){
  const r=side.getBoundingClientRect(),zoom=r.width/(side.offsetWidth||1)||1;
  const left=r.left+side.clientLeft*zoom,top=r.top+side.clientTop*zoom;
  return {zoom,left,top,right:left+side.clientWidth*zoom,bottom:top+side.clientHeight*zoom};
 }
 // At a scroll boundary the pointer may be over the brand row or padding.
 // Keep the drop inside the visible grid without accepting outside drops.
 function gridDropPoint(x,y,viewport,grid){
  if(x<viewport.left||x>=viewport.right||y<viewport.top||y>=viewport.bottom)return null;
  const left=Math.max(viewport.left,grid.left),right=Math.min(viewport.right,grid.right),
   top=Math.max(viewport.top,grid.top),bottom=Math.min(viewport.bottom,grid.bottom);
  if(right-left<2||bottom-top<2||x<left||x>=right)return null;
  if(y<top&&y>=viewport.top+Math.min(72,(viewport.bottom-viewport.top)/3))return null;
  if(y>=bottom&&y<viewport.bottom-Math.min(72,(viewport.bottom-viewport.top)/3))return null;
  return {x,y:Math.max(top+1,Math.min(bottom-1,y))};
 }
 function previewInsertion(d,x,y){
  const viewport=sidebarViewport(),grid=wrap.getBoundingClientRect(),point=gridDropPoint(x,y,viewport,grid);
  if(!point){d.dropValid=false;d.cellKey=null;return false;}
  const wanted=sidebarDropCell(d.p,point,grid,d.zoom,d.step,d.rowStep,d.grab);
  wanted.x=Math.max(0,Math.min(d.cols-d.p.w,wanted.x));wanted.y=Math.max(0,Math.min(200,wanted.y));
  const key=wanted.x+":"+wanted.y;
  if(key===d.cellKey)return d.dropValid===true;
  d.cellKey=key;
  const plan=sidebarStackPlan(layout.tiles,d.initial,d.t.id,wanted,d.cols);
  d.dropValid=!!plan;
  if(!plan)return false;
  const before=new Map(buttons.filter(n=>n!==d.node).map(n=>[n.id,n.getBoundingClientRect()]));d.previewPlan=plan;draw(plan);window.DKExperimental?.animateTilePositions(byId,before);return true;
 }
 function edgeSpeed(pointer){
  const viewport=sidebarViewport();
  const speed=edgeVelocity(pointer.x,pointer.y,viewport,viewport.zoom);
  if(speed<0&&side.scrollTop<=0||speed>0&&side.scrollTop>=side.scrollHeight-side.clientHeight-1)return 0;
  return speed;
 }
 function edgeTick(now){
  edgeFrame=0;
  const d=drag,p=edgePointer;
  if(!d?.moved||d.resize||!p||!active()||document.hidden){edgeStop();return;}
  const speed=edgeSpeed(p);
  if(!speed){edgeStop();return;}
  const elapsed=edgeLast?Math.min(50,Math.max(0,now-edgeLast)):16;
  edgeLast=now;
  const distance=speed*elapsed/1000+edgeRemainder,whole=Math.trunc(distance);
  edgeRemainder=distance-whole;
  const before=side.scrollTop;
  if(whole)side.scrollTop=Math.max(0,Math.min(side.scrollHeight-side.clientHeight,before+whole));
  // Re-evaluate the target below a stationary pointer after the content moves.
  if(side.scrollTop!==before)previewInsertion(d,p.x,p.y);
  if(edgeSpeed(p))edgeFrame=requestAnimationFrame(edgeTick);else edgeStop();
 }
 function edgeMove(e){
  const p={x:e.clientX,y:e.clientY};lastDragPoint=p;
  if(!edgeSpeed(p)){edgeStop();return;}
  edgePointer=p;
  if(!edgeFrame){edgeLast=0;edgeRemainder=0;edgeFrame=requestAnimationFrame(edgeTick);}
 }
 const editor=createTileEditor({
  get:()=>drag,set:d=>{drag=d;},snapshot,suppress:until=>{suppress=until;},host:()=>document.body,draggingClass:"dk-sidebar-dragging",floatingClass:"dk-sidebar-floating",strip:"video,.dk-sidebar-tile-grip,.dk-sidebar-live-arrows,.dk-sidebar-live-favorite,.dk-sidebar-library-actions",
  begin:(e,id,b)=>{
   const resize=!!e.target.closest(".dk-sidebar-tile-grip");
   if(!active()||layout.locked||wd||!resize&&e.target.closest(".dk-sidebar-live-arrows,.dk-sidebar-live-favorite,.dk-sidebar-library-actions,[data-dk-show-link]"))return null;
   const t=tile(id),p=rects.get(id);if(!p||!t||t.locked)return null;
   const bounds=b.getBoundingClientRect(),zoom=side.getBoundingClientRect().width/(side.offsetWidth||1)||1;
   return {b,t,p:{...p},scroll:side.scrollTop,resize,old:{...t},priority:layout.priority,initial:new Map(rects),zoom,step,rowStep,cols,grab:{x:e.clientX-bounds.left,y:e.clientY-bounds.top}};
  },
  delta:(d,e)=>({dx:(e.clientX-d.startX)/d.zoom,dy:(e.clientY-d.startY)/d.zoom+side.scrollTop-d.scroll}),
  move:(d,e,{dx,dy})=>{
   if(d.scrollAnchor===undefined){d.scrollAnchor=side.style.overflowAnchor;side.style.overflowAnchor="none";}
   if(!d.resize){previewInsertion(d,e.clientX,e.clientY);edgeMove(e);return;}
   const size=window.DKExperimental.resizeFromDrag(d.p,dx,dy,d.step,d.rowStep,d.cols-d.p.x,6),key=size.w+":"+size.h;
   if(key===d.cellKey)return;d.cellKey=key;
   const plan=sidebarResizePlan(layout.tiles,d.initial,d.t.id,size.w,size.h,d.cols);
   if(plan){d.previewPlan=plan;draw(plan);}
  },
  beforeFinish:(d,e,cancel)=>{
   edgeStop();lastDragPoint=null;
   // Commit the last displayed valid resize, not a second calculation from
   // pointer-up after a scroll or browser layout change.
   const valid=!cancel&&!d.resize&&d.moved&&e?previewInsertion(d,e.clientX,e.clientY):false;
   return {valid};
  },
  finish:(d,e,cancel,{valid})=>{
   try{
    const plan=d.previewPlan;
    if(cancel||!plan?.changed||!d.resize&&!valid){undo.pop();draw();return;}
    if(d.resize)applySidebarResize(d.t,plan);
    else{for(const item of layout.tiles){const p=plan.positions.get(item.id);if(p)Object.assign(item,{x:p.x,y:p.y});}layout.priority=null;}
    draw();save();
   }finally{if(d.scrollAnchor!==undefined)side.style.overflowAnchor=d.scrollAnchor;}
  }
 });
 // Wheel scrolling and scrollbar movement must update the same drop target.
 side.addEventListener("scroll",()=>{
  const d=drag,p=lastDragPoint;
  if(d?.moved&&!d.resize&&p)previewInsertion(d,p.x,p.y);
 },{passive:true});
 side.addEventListener("wheel",e=>{
  if(!drag?.moved||drag.resize||!active()||!e.deltaY||e.ctrlKey)return;
  e.preventDefault();
  const unit=e.deltaMode===1?16:e.deltaMode===2?side.clientHeight:1;
  side.scrollTop+=e.deltaY*unit;
 },{passive:false});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&drag){e.preventDefault();editor.end(null,true);}},true);
 new MutationObserver(()=>{if(drag&&!active())editor.end(null,true);}).observe(shell,{attributes:true,attributeFilter:["class"]});
 window.addEventListener("pagehide",()=>editor.end(null,true),{once:true});
 window.addEventListener("blur",()=>editor.end(null,true));
 document.addEventListener("visibilitychange",()=>{if(document.hidden)editor.end(null,true);});
 for(const b of buttons){
  const ns="http://www.w3.org/2000/svg",glyph=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
  glyph.setAttribute("viewBox","0 0 24 24");glyph.setAttribute("aria-hidden","true");glyph.setAttribute("class","dk-sidebar-metro-glyph");
  path.setAttribute("fill","currentColor");path.setAttribute("fill-rule","evenodd");path.setAttribute("d",b.id==="dkNavHome"?"M8 8H47V47H8Z M8 53H47V92H8Z M53 8H92V92H53Z":window.DKExperimental?.glyphs?.[b.id]||"M5 2l17 10L5 22z");if(b.id==="dkNavHome"){glyph.setAttribute("viewBox","0 0 100 100");path.setAttribute("fill","#fff");path.setAttribute("fill-rule","evenodd");}glyph.append(path);b.prepend(glyph);
  const src=b.id==="today"?"./assets/local-utility-art/today.webp?v=approved1":engine.artURL(b.id);if(src){const surface=document.createElement("span"),art=document.createElement("img");surface.className="dk-sidebar-neon-surface";surface.hidden=true;surface.setAttribute("aria-hidden","true");art.className="dk-sidebar-neon-art";art.alt="";art.draggable=false;art.addEventListener("load",()=>{if(!art.naturalWidth||!art.naturalHeight)return;surface.style.setProperty("--dk-neon-ratio",String(art.naturalWidth/art.naturalHeight));surface.hidden=false;b.classList.add("dk-sidebar-neon-ready");},{once:true});art.addEventListener("error",()=>{surface.remove();b.classList.remove("dk-sidebar-neon-ready");},{once:true});surface.append(art);if(b.id==="dkSidebarServer"){const ns="http://www.w3.org/2000/svg",lamp=document.createElementNS(ns,"svg"),disc=document.createElementNS(ns,"circle"),power=document.createElementNS(ns,"path");lamp.setAttribute("class","dk-server-power-art-light");lamp.setAttribute("viewBox","0 0 1024 1024");lamp.setAttribute("preserveAspectRatio","xMidYMid meet");lamp.setAttribute("aria-hidden","true");lamp.setAttribute("focusable","false");disc.setAttribute("cx","297");disc.setAttribute("cy","727");disc.setAttribute("r","36");disc.setAttribute("fill","currentColor");power.setAttribute("d","M297 703 V728 M281 711 A21 21 0 1 0 313 711");power.setAttribute("fill","none");power.setAttribute("stroke","white");power.setAttribute("stroke-width","6");power.setAttribute("stroke-linecap","round");lamp.append(disc,power);surface.append(lamp);}b.prepend(surface);art.src=src;}
  const handle=document.createElement("span");handle.className="dk-sidebar-tile-grip";handle.title="Drag to resize";handle.setAttribute("aria-hidden","true");b.append(handle);
  engine.watchHover(b);editor.bind(b,b.id);
  b.addEventListener("contextmenu",e=>openMenu(e,b));b.addEventListener("keydown",e=>{if(e.key==="ContextMenu"||e.shiftKey&&e.key==="F10")openMenu(e,b);});
 }
 // Capture before the existing navigation callbacks, even on a cancelled drag.
 side.addEventListener("click",e=>{
  const titleTile=e.target.closest("button");if(e.target.closest("[data-dk-show-link]")){if(window.DKLiveTileUsesInformationCard?.(titleTile?.id)&&liveActive()&&isLive(titleTile.id)&&faces.get(titleTile.id)?.item?.selection){e.preventDefault();e.stopImmediatePropagation();if(Date.now()>=suppress)openMedia(faces.get(titleTile.id).item.selection,titleTile.id);return;}window.DKHandleLiveShowClick?.(e,faces.get(titleTile?.id)?.item?.selection);return;}
  if(e.target.closest(".dk-sidebar-live-favorite:not([hidden]),.dk-sidebar-library-actions"))return;
  if(Date.now()<suppress||e.target.closest(".dk-sidebar-tile-grip")){e.preventDefault();e.stopImmediatePropagation();return;}
  if(!e.isTrusted||!liveActive()||e.target.closest(".dk-sidebar-live-arrows,.dk-sidebar-live-favorite"))return;
  const b=e.target.closest("button"),id=b?.id;if(!isLive(id)||id==="showPlayer")return;
  if(id!=="libraryRadio"&&b&&arrows.has(id)&&!arrows.get(id).wrap.hidden&&b.dataset.dkTilePointer==="touch"&&e.detail!==0&&!b.classList.contains("dk-tile-controls-visible")){showSidebarControls(b);e.preventDefault();e.stopImmediatePropagation();return;}
   if(window.DKLiveTileUsesInformationCard?.(id)){if(faces.get(id)?.item?.selection){e.preventDefault();e.stopImmediatePropagation();openMedia(faces.get(id).item.selection,id);}return;}
  if(id==="libraryLiveTV"){if(preview?.ready){const row=preview.row;e.preventDefault();e.stopImmediatePropagation();stopPreview();void window.DKLiveTV?.playMetroTV(row);}else stopPreview();return;}
  const item=faces.get(id)?.item;if(item?.selection&&typeof openMedia==="function"){e.preventDefault();e.stopImmediatePropagation();if(id==="libraryRadio"){if(window.DKLiveTV?.playMetroRadio)void window.DKLiveTV.playMetroRadio(item.selection,()=>window.DKMetroMediaPreview?.clear(b));else b.click();}else if(id==="resume")void window.DKMetroMediaPreview.open(b,()=>openMedia(item.selection,id));else openMedia(item.selection,id);}
 },true);
 side.addEventListener("contextmenu",e=>{if(!e.target.closest("button"))openMenu(e,null);});
 document.addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))close();},true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
 grip.addEventListener("pointerdown",e=>{if(!active()||layout.locked||drag||e.button!==0)return;snapshot();wd={id:e.pointerId,x:e.clientX,width:side.getBoundingClientRect().width,old:layout.width};grip.setPointerCapture(e.pointerId);e.preventDefault();});
 grip.addEventListener("pointermove",e=>{if(wd?.id!==e.pointerId)return;layout.width=integer(wd.width+e.clientX-wd.x,170,Math.min(520,innerWidth-350),220);draw();});
 function widthEnd(e,cancel=false){if(wd?.id!==e.pointerId)return;const old=wd.old;wd=null;if(cancel){layout.width=old;undo.pop();}else save();if(grip.hasPointerCapture(e.pointerId))grip.releasePointerCapture(e.pointerId);draw();}
 grip.addEventListener("pointerup",e=>widthEnd(e));grip.addEventListener("pointercancel",e=>widthEnd(e,true));grip.addEventListener("lostpointercapture",e=>widthEnd(e,true));
 grip.addEventListener("keydown",e=>{if(!active()||layout.locked||!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();change(()=>{layout.width=integer(side.getBoundingClientRect().width+(e.key==="ArrowRight"?16:-16),170,520,220);});});
 // Use Home's existing media resolver and rotation cadence. The desktop
 // owns one TV preview grant, so the sidebar releases it before Home opens.
 const faces=new Map(),due=new Map(),pending=new Set(),histories=new Map(),arrows=new Map(),stars=new Map();
 const showSidebarControls=b=>{for(const n of buttons)n.classList.toggle("dk-tile-controls-visible",n===b);};
 const hideSidebarControls=()=>showSidebarControls(null);
 document.addEventListener("pointerdown",e=>{for(const n of buttons)if(!n.contains(e.target))n.classList.remove("dk-tile-controls-visible");},true);
 document.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const hit=document.elementFromPoint(e.clientX,e.clientY);for(const n of buttons)if(!hit||!n.contains(hit))n.classList.remove("dk-tile-controls-visible");},true);
 window.addEventListener("blur",hideSidebarControls);
 document.addEventListener("keydown",e=>{if(e.key==="Escape")hideSidebarControls();});
 function syncFavorite(id){byId.get(id)?.classList.toggle("dk-tile-watched",window.DKLibraryTileWatched?.(faces.get(id)?.item,id)===true);const star=stars.get(id),face=faces.get(id),selection=face?.item?.selection,row=selection?.local,api=window.DKCollections,caption=face?.caption;if(!star)return;
  if(row?.id&&["tv","movie"].includes(row.kind)&&api&&caption&&!selection.radio){
   star.hidden=true;const signature=JSON.stringify([row.id,row.kind,row.series,row.title,row.season,row.episode,row.episodeTitle,selection.name,api.has(row,"series"),api.has(row,"episode")]);if(caption.dataset.dkTitleSignature===signature&&caption.querySelector(".dk-sidebar-show-name"))return;caption.dataset.dkTitleSignature=signature;caption.classList.add("dk-sidebar-inline-favourites");caption.replaceChildren();
   const append=(text,cls,parent=caption)=>{const n=document.createElement("span");n.className=cls;n.textContent=text;parent.append(n);return n;};
   const appendStar=(scope,pair)=>{const on=api.has(row,scope),control=append(on?"★":"☆","dk-sidebar-live-favorite dk-sidebar-inline-star",pair);control.dataset.favorite=String(on);control.title=(on?"Remove ":"Add ")+(scope==="series"?"show":row.kind==="tv"?"episode":"film")+(on?" from Favourites":" to Favourites");control.setAttribute("aria-hidden","true");control.addEventListener("pointerdown",e=>e.stopPropagation());control.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(faces.get(id)?.item?.selection?.local?.id!==row.id)return;api.toggle(row,scope);syncFavorite(id);});};
   if(row.kind==="tv"){const showPair=append("","dk-sidebar-favourite-pair"),episodePair=append("","dk-sidebar-favourite-pair");const show=append(row.series||row.title||selection.name,"dk-sidebar-show-name dk-sidebar-show-link",showPair);show.title="Go to Show";show.dataset.dkShowLink=String(row.id);show.addEventListener("pointerdown",e=>e.stopPropagation());appendStar("series",showPair);append([Number(row.episode)>0?"S"+String(row.season).padStart(2,"0")+"E"+String(row.episode).padStart(2,"0"):"Unnumbered",row.episodeTitle].filter(Boolean).join(" · "),"dk-sidebar-episode-name",episodePair);appendStar("episode",episodePair);}
   else{const pair=append("","dk-sidebar-favourite-pair");append(selection.name,"dk-sidebar-show-name",pair);appendStar("episode",pair);}
  }else window.DKExperimental?.paintTileFavorite(star,selection,id,api);
 }
 const refreshFavorites=()=>{for(const id of stars.keys())syncFavorite(id);};window.addEventListener("dk-favorites-changed",refreshFavorites);window.addEventListener("dk-radio-favorites-changed",refreshFavorites);
 const tvOwner={};let generation=0,previewEpoch=0,preview=null,previewPending=false,previewDue=0,previewPrevious="",previewHistory=[],previewIndex=-1,wasLive=false;
 const liveActive=()=>active()&&!document.hidden&&side.isConnected&&side.getClientRects().length>0;
 const delay=id=>engine.interval(id);
 function clearFace(id){
  const b=byId.get(id),old=faces.get(id);if(old?.url)URL.revokeObjectURL(old.url);
  void window.DKMetroMediaPreview?.clear(b);old?.node?.remove();old?.caption?.remove();faces.delete(id);syncArrows(id);syncFavorite(id);b?.classList.remove("dk-sidebar-live-face","dk-sidebar-live-radio");
  if(b){const label=b.querySelector(".dk-cinema-nav-label")?.textContent||id;b.title=label;b.setAttribute("aria-label",label);}
 }
 function setFace(id,item){
  const b=byId.get(id);if(!b||!item?.selection||window.DKLibraryMediaAvailable?.(item,id)===false)return;clearFace(id);
  const art=document.createElement("img"),caption=document.createElement("span");caption.className="dk-sidebar-live-caption";caption.textContent=[item.selection.name,item.selection.music?[item.selection.music.artist,item.selection.music.title].filter(Boolean).join(" · "):""].filter(Boolean).join(" · ");
  let url="";if(engine.hasArtwork(item)){url=URL.createObjectURL(item.blob);art.className="dk-sidebar-live-art";art.alt="";art.draggable=false;art.src=url;art.addEventListener("error",()=>{if(faces.get(id)?.node!==art)return;art.remove();URL.revokeObjectURL(url);const face=faces.get(id);face.node=null;face.url="";face.item={...face.item,blob:null};due.set(id,Date.now()+10000);},{once:true});b.prepend(art);}
  b.append(caption);b.classList.add("dk-sidebar-live-face");b.classList.toggle("dk-sidebar-live-radio",id==="libraryRadio"||item.selection.radio===true);
  b.title=(b.querySelector(".dk-cinema-nav-label")?.textContent||id)+" · "+caption.textContent;b.setAttribute("aria-label",b.title);
  faces.set(id,{item,url,node:url?art:null,caption});window.DKMetroMediaPreview?.attach(b,id,item);syncArrows(id);syncFavorite(id);
 }
 function syncArrows(id){
  const a=arrows.get(id);if(!a)return;const h=histories.get(id),available=id==="libraryLiveTV"?previewIndex>0:id==="resume"?!!window.DKContinueTileHasPrevious?.(faces.get(id)?.item?.key):id==="next"?!!window.DKNextTileHasPrevious?.(faces.get(id)?.item?.key):!!h&&h.index>0;
  a.prev.setAttribute("aria-disabled",String(!available));a.next.setAttribute("aria-disabled",String(id==="libraryLiveTV"?previewPending:pending.has(id)));
  a.wrap.hidden=!isLive(id);
  if(a.actions)a.actions.hidden=!isLive(id)||!faces.get(id)?.item?.selection;
 }
 async function refreshFace(id,force=false,direction=1){
  if(window.DKLibraryPlaybackPriority)return;
  const b=byId.get(id);if(!liveActive()||!isLive(id)||pending.has(id)||!b||(!force&&id!=="showPlayer"&&faces.has(id)&&engine.hoverHeld(b))||typeof getMedia!=="function")return;
  const token=generation;pending.add(id);syncArrows(id);
  try{const result=await engine.acquireFace({getMedia,id,faces:new Map([...faces].map(([k,v])=>[k,v.item])),previous:faces.get(id)?.item?.key,direction,available:(item,id)=>window.DKLibraryMediaAvailable?.(item,id),valid:()=>token===generation&&liveActive()&&isLive(id)&&(force||engine.canRotate(id,faces.has(id),false,engine.hoverHeld(b)))});if(result.stale)return;const item=result.item;
   if(!item?.selection||window.DKLibraryMediaAvailable?.(item,id)===false){clearFace(id);return;}
   if(id!=="showPlayer"&&id!=="resume"&&id!=="next")histories.set(id,engine.remember(histories.get(id),item));
   setFace(id,item);
  }catch(_){}finally{pending.delete(id);due.set(id,engine.dueAt(id,faces.get(id)?.item));syncArrows(id);}
 }
 function stopPreview(){
  previewEpoch++;const old=preview,owned=!!old||previewPending;preview=null;previewPending=false;previewDue=Date.now()+30000;
  if(old){old.unhover?.();old.video.onplaying=old.video.onerror=old.video.onended=null;old.video.pause();old.video.removeAttribute("src");old.video.load();old.video.remove();clearFace("libraryLiveTV");}
  if(owned)void engine.releaseTV(tvOwner);
  syncArrows("libraryLiveTV");
 }
 async function startPreview(row=null,index=null){
  const b=byId.get("libraryLiveTV"),bridge=window.DKLibraryBridge,api=window.DKLiveTV;
  if(!liveActive()||shell.querySelector("main.dk-live-active")||!isLive("libraryLiveTV")||!b||preview||previewPending||!bridge?.metroTVPreview||!api?.nextMetroTV)return;
  previewPending=true;const token=++previewEpoch;syncArrows("libraryLiveTV");
  try{const playing=await bridge.metroNowPlaying?.(true).catch(()=>null);
   if(token!==previewEpoch||!liveActive())return;
   if(playing?.radio&&!b.matches(":hover")&&!row){previewDue=Date.now()+5000;return;}
   row=row||await api.nextMetroTV(previewPrevious);if(token!==previewEpoch||!liveActive()||!isLive("libraryLiveTV"))return;if(!row){previewDue=Date.now()+2500;return;}
   const grant=await engine.acquireTV(tvOwner,bridge,row,()=>token===previewEpoch&&liveActive()&&isLive("libraryLiveTV"));if(token!==previewEpoch||!liveActive()||!isLive("libraryLiveTV"))return;if(!grant){api.metroTVFail(row);previewDue=Date.now()+900;return;}
   const video=document.createElement("video");video.className="dk-sidebar-live-video";video.muted=true;video.defaultMuted=true;video.playsInline=true;video.autoplay=true;video.tabIndex=-1;video.setAttribute("aria-hidden","true");
   const p={row,video,ready:false};preview=p;p.unhover=api.bindPreviewAudio?.(b,video,grant.token);
   const fail=()=>{if(preview!==p)return;api.metroTVFail(row);stopPreview();previewDue=Date.now()+900;};
   video.onplaying=()=>{if(preview!==p||p.ready)return;p.ready=true;previewPrevious=row.kind+":"+row.value;if(index!==null)previewIndex=index;else if(previewHistory[previewIndex]?.value!==row.value){previewHistory=previewHistory.slice(0,previewIndex+1);previewHistory.push(row);if(previewHistory.length>12)previewHistory.shift();previewIndex=previewHistory.length-1;}setFace("libraryLiveTV",{key:previewPrevious,selection:{name:row.name,tvChannel:row}});previewDue=Date.now()+(window.DKLiveSources?.previewDurationMs||120000);syncArrows("libraryLiveTV");};
   video.onerror=video.onended=fail;b.prepend(video);video.src=grant.src;previewDue=Date.now()+20000;void video.play().catch(fail);
  }catch(_){previewDue=Date.now()+30000;}finally{if(token===previewEpoch){previewPending=false;syncArrows("libraryLiveTV");}}
 }
 function stepLiveFace(id,dir){
  if(!liveActive()||!isLive(id))return;
  if(id==="libraryLiveTV"){if(previewPending||dir<0&&previewIndex<=0)return;const index=previewIndex+dir,row=previewHistory[index];stopPreview();void startPreview(row||null,row?index:null);return;}
  if(id==="resume"||id==="next"){const prev=id==="resume"?window.DKContinueTileHasPrevious:window.DKNextTileHasPrevious;if(dir>0||prev?.(faces.get(id)?.item?.key))void refreshFace(id,true,dir);return;}
  const item=engine.step(histories.get(id),dir,item=>window.DKLibraryMediaAvailable?.(item,id)!==false);
  if(item){setFace(id,item);due.set(id,Date.now()+delay(id));}else if(dir>0)void refreshFace(id,true);
 }
 for(const id of liveIDs){const b=byId.get(id);if(!b)continue;const star=document.createElement("span");star.className="dk-sidebar-live-favorite";star.hidden=true;star.setAttribute("aria-hidden","true");star.addEventListener("pointerdown",e=>e.stopPropagation());star.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();window.DKExperimental?.toggleTileFavorite(faces.get(id)?.item?.selection,id,window.DKCollections);syncFavorite(id);});b.append(star);stars.set(id,star);b.setAttribute("aria-keyshortcuts","F E");b.addEventListener("keydown",e=>{const row=faces.get(id)?.item?.selection?.local;if(e.key.toLowerCase()==="e"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&row?.kind==="tv"&&window.DKCollections){e.preventDefault();e.stopPropagation();window.DKCollections.toggle(row,"episode");syncFavorite(id);}});b.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="f"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&window.DKExperimental?.favoriteLabel(faces.get(id)?.item?.selection,id,window.DKCollections)){e.preventDefault();e.stopPropagation();window.DKExperimental.toggleTileFavorite(faces.get(id)?.item?.selection,id,window.DKCollections);syncFavorite(id);}});if(id==="showPlayer")continue;const wrap=document.createElement("span");wrap.className="dk-sidebar-live-arrows";const pair={wrap};
  for(const [dir,name,glyph] of [[-1,"prev","‹"],[1,"next","›"]]){const arrow=document.createElement("span");arrow.className="dk-sidebar-live-arrow dk-sidebar-live-"+name;arrow.textContent=glyph;arrow.title=dir<0?"Previous live title":"Next live title";arrow.setAttribute("aria-hidden","true");arrow.addEventListener("pointerdown",e=>e.stopPropagation());arrow.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(arrow.getAttribute("aria-disabled")!=="true")stepLiveFace(id,dir);});wrap.append(arrow);pair[name]=arrow;}
  b.append(wrap);arrows.set(id,pair);
  if(id==="dkNavLibrary"){
   const actions=document.createElement("span");actions.className="dk-sidebar-library-actions";actions.hidden=true;
   for(const [label,description,displayed] of [["Library","Open the Library (L)",false],["View","Open the displayed title",true]]){
    const control=document.createElement("span");control.className="dk-sidebar-library-action";control.textContent=label;control.title=description;control.setAttribute("aria-hidden","true");
    control.addEventListener("pointerdown",e=>e.stopPropagation());control.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(Date.now()<suppress)return;if(!displayed){openLibrary();return;}const selection=faces.get(id)?.item?.selection;if(selection)openMedia(selection,id);});actions.append(control);
   }
   b.append(actions);pair.actions=actions;b.setAttribute("aria-keyshortcuts","F E L");
   b.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="l"&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();e.stopPropagation();openLibrary();}});
  }
  syncArrows(id);
  b.addEventListener("pointerdown",e=>{b.dataset.dkTilePointer=e.pointerType;},true);
  const reveal=e=>{if(!liveActive()||wrap.hidden||!(e.pointerType==="mouse"||e.pointerType==="pen"))return;const hit=document.elementFromPoint(e.clientX,e.clientY);if(hit&&b.contains(hit))showSidebarControls(b);else b.classList.remove("dk-tile-controls-visible");};
  b.addEventListener("pointerenter",reveal);b.addEventListener("pointermove",reveal);b.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch")b.classList.remove("dk-tile-controls-visible");});b.addEventListener("pointercancel",()=>b.classList.remove("dk-tile-controls-visible"));
  b.addEventListener("keydown",e=>{if(liveActive()&&!wrap.hidden&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();e.stopPropagation();stepLiveFace(id,e.key==="ArrowLeft"?-1:1);}});
 }
 function liveTick(){
  const today=byId.get("today");if(today&&active())window.DKToday?.paint(today,isLive("today"));
  if(window.DKLibraryPlaybackPriority)return;
  const on=liveActive();if(!on){hideSidebarControls();if(wasLive){generation++;stopPreview();for(const id of faces.keys())clearFace(id);due.clear();}wasLive=false;return;}wasLive=true;
  for(const id of liveIDs)if(!isLive(id)){if(id==="libraryLiveTV"&&(preview||previewPending))stopPreview();if(faces.has(id))clearFace(id);syncArrows(id);}
  if(shell.querySelector("main.dk-live-active")&&(preview||previewPending))stopPreview();
  const now=Date.now();if(!shell.querySelector("main.dk-live-active")&&byId.has("libraryLiveTV")&&isLive("libraryLiveTV")&&now>=previewDue&&!previewPending&&!(preview?.ready&&engine.hoverHeld(byId.get("libraryLiveTV")))){if(preview){if(!preview.ready)window.DKLiveTV?.metroTVFail(preview.row);stopPreview();}void startPreview();}
  const radio="libraryRadio";if(byId.has(radio)&&isLive(radio)&&!pending.has(radio)&&now>=(due.get(radio)||0)&&engine.canRotate(radio,faces.has(radio),!!(menu||drag||document.querySelector("dialog[open]")),engine.hoverHeld(byId.get(radio))))void refreshFace(radio);
  if(pending.size>=3)return;
  for(const id of liveIDs){if(id===radio)continue;if(id==="resume"&&faces.has(id)&&isLive(id)&&!engine.hasArtwork(faces.get(id).item)&&!pending.has(id)&&now>=(due.get(id)||0)&&pending.size<3&&!menu&&!drag&&!document.querySelector("dialog[open]")&&!engine.hoverHeld(byId.get(id))&&!byId.get(id)?.classList.contains("dk-resume-preview-playing")){void refreshFace(id,true,0);continue;}if(id==="libraryLiveTV"||!byId.has(id)||!isLive(id)||!engine.canRotate(id,faces.has(id),!!(menu||drag||document.querySelector("dialog[open]")),engine.hoverHeld(byId.get(id))))continue;if(!due.has(id))due.set(id,now);if(now>=due.get(id)&&pending.size<3)void refreshFace(id);}
 }
 const refreshAvailability=()=>{for(const [id,h] of histories){const current=h.items[h.index];h.items=h.items.filter(item=>window.DKLibraryMediaAvailable?.(item,id)!==false);h.index=h.items.indexOf(current);if(h.index<0)h.index=h.items.length-1;syncArrows(id);}for(const [id,face] of faces)if(window.DKLibraryMediaAvailable?.(face.item,id)===false){clearFace(id);due.set(id,Date.now());}};window.addEventListener("dk-library-availability-changed",refreshAvailability);let resumeHead=window.DKContinueTileHead?.()||"";const refreshHistory=()=>{refreshAvailability();const head=window.DKContinueTileHead?.()||"";if(head!==resumeHead){resumeHead=head;clearFace("resume");due.set("resume",Date.now());}for(const id of stars.keys())syncFavorite(id);for(const id of ["resume","next"])if(byId.has(id)&&!faces.has(id))void refreshFace(id,true);};window.addEventListener("dk-library-history-changed",refreshHistory);
 const liveTimer=setInterval(liveTick,500);document.addEventListener("visibilitychange",liveTick);new MutationObserver(liveTick).observe(shell,{attributes:true,attributeFilter:["class"]});window.addEventListener("pagehide",()=>{generation++;clearInterval(liveTimer);window.removeEventListener("dk-favorites-changed",refreshFavorites);window.removeEventListener("dk-radio-favorites-changed",refreshFavorites);window.removeEventListener("dk-library-availability-changed",refreshAvailability);window.removeEventListener("dk-library-history-changed",refreshHistory);stopPreview();for(const id of faces.keys())clearFace(id);},{once:true});
 // Resize and class notifications may arrive together; perform only one
 // passive geometry pass per frame. Explicit drag/layout draws remain immediate.
 let redrawFrame=0;
 const scheduleDraw=()=>{if(!redrawFrame)redrawFrame=requestAnimationFrame(()=>{redrawFrame=0;draw();});};
 const sizeObserver=new ResizeObserver(scheduleDraw),shellObserver=new MutationObserver(scheduleDraw),appearanceObserver=new MutationObserver(scheduleDraw);
 save();sizeObserver.observe(wrap);shellObserver.observe(shell,{attributes:true,attributeFilter:["class"]});appearanceObserver.observe(root,{attributes:true,attributeFilter:["data-dk-appearance"]});window.addEventListener("resize",scheduleDraw);draw();
 window.addEventListener("pagehide",()=>{sizeObserver.disconnect();shellObserver.disconnect();appearanceObserver.disconnect();window.removeEventListener("resize",scheduleDraw);if(redrawFrame)cancelAnimationFrame(redrawFrame);},{once:true});
}
return {attach,defaults,normalize,normalizeProfiles,cleanName,createTileEditor,viewportPlacement,sidebarCellPlan,sidebarStackPlan,sidebarResizePlan,sidebarDropCell};
});
