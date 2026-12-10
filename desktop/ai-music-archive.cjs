"use strict";
// Completed songs are durable, private project assets. No renderer paths.
const fs=require("node:fs"),fsp=fs.promises,path=require("node:path");
const {createHash,randomBytes}=require("node:crypto");
const validId=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
function scopeKey(owner,project){
 if(typeof owner!=="string"||!owner||owner.length>128||typeof project!=="string"||!project||project.length>128)throw Error("Invalid recording scope");
 return createHash("sha256").update(JSON.stringify([owner,project])).digest("hex");
}
function createArchive(userData){
 const root=path.join(userData,"ai-music-recordings-v1");
 const scoped=(owner,project)=>path.join(root,scopeKey(owner,project));
 async function directory(owner,project,create=false){
  const dir=scoped(owner,project);
  if(create)await fsp.mkdir(dir,{recursive:true,mode:0o700});
  if(await fsp.realpath(dir)!==dir)throw Error("Invalid recording directory");
  return dir;
 }
 async function read(owner,project,id){
  if(!validId(id))throw Error("Invalid recording ID");
  const dir=path.join(await directory(owner,project),id);
  if(await fsp.realpath(dir)!==dir)throw Error("Invalid recording path");
  const manifest=path.join(dir,"provenance.json");
  if(await fsp.realpath(manifest)!==manifest||(await fsp.stat(manifest)).size>128*1024)throw Error("Invalid recording manifest");
  const m=JSON.parse(await fsp.readFile(manifest,"utf8"));
  if(m.schema!==1||m.id!==id||m.scope!==scopeKey(owner,project)||m.aiGenerated!==true||!["wav","flac","mp3"].includes(m.brief?.format)||!Number.isSafeInteger(m.bytes)||m.bytes<128||m.bytes>512*1024*1024||!Number.isFinite(m.durationSeconds)||m.durationSeconds<=0||m.durationSeconds>660)throw Error("Invalid recording metadata");
  const file=path.join(dir,"recording."+m.brief.format),st=await fsp.lstat(file);
  if(!st.isFile()||st.size!==m.bytes||await fsp.realpath(file)!==file)throw Error("Recording file changed or missing");
  return {file,manifest,metadata:m};
 }
 async function put(owner,project,id,file,provenance,bytes){
  if(!validId(id)||!["wav","flac","mp3"].includes(provenance.brief?.format))throw Error("Invalid recording");
  const dir=await directory(owner,project,true),tmp=path.join(dir,".pending-"+randomBytes(16).toString("hex")),dest=path.join(dir,id);
  await fsp.mkdir(tmp,{mode:0o700});
  try{
   const audio=path.join(tmp,"recording."+provenance.brief.format);
   await fsp.copyFile(file,audio,fs.constants.COPYFILE_EXCL);
   await fsp.chmod(audio,0o600);
   const st=await fsp.stat(audio);if(st.size!==bytes)throw Error("Recording changed during archive");
   const m={...provenance,id,scope:scopeKey(owner,project),bytes};
   await fsp.writeFile(path.join(tmp,"provenance.json"),JSON.stringify(m,null,2),{flag:"wx",mode:0o600});
   await fsp.rename(tmp,dest);
  }catch(e){await fsp.rm(tmp,{recursive:true,force:true});throw e;}
  return read(owner,project,id);
 }
 async function list(owner,project){
  let dir,entries;
  try{dir=await directory(owner,project);entries=await fsp.readdir(dir,{withFileTypes:true});}catch(e){if(e.code==="ENOENT")return [];throw e;}
  const rows=[];
  // Only published recording directories; incomplete jobs are never shown.
  for(const entry of entries){if(!entry.isDirectory()||!validId(entry.name))continue;try{
   const {metadata:m}=await read(owner,project,entry.name);
   rows.push({id:m.id,title:m.brief.title||"Untitled song",format:m.brief.format,bytes:m.bytes,duration:m.durationSeconds,generatedAt:m.generatedAt,lyrics:typeof m.lyrics==="string"?m.lyrics.slice(0,12000):""});
  }catch(e){console.warn("AI recording unavailable:",entry.name,e.message);}}
  return rows.sort((a,b)=>String(b.generatedAt).localeCompare(String(a.generatedAt))||a.id.localeCompare(b.id)).slice(0,200);
 }
 return Object.freeze({put,read,list});
}

/* Hybrid tracks: immutable media objects and atomic versioned project manifest.
 * Removed tracks are not deleted from disk. No renderer filesystem paths. */
function createHybridStore(userData){
 const base=path.join(userData,"hybrid-music-v1"),limit=100*1024*1024,queues=new Map();
 const key=(owner,project)=>scopeKey(owner,project);
 async function dir(owner,project){
  const d=path.join(base,key(owner,project));
  await fsp.mkdir(d,{recursive:true,mode:0o700});
  if(await fsp.realpath(d)!==d)throw Error("Invalid hybrid project directory");
  return d;
 }
 const bounded=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
 function cleanTrack(t){
  if(!t||!validId(t.id)||!validId(t.original)||!(t.corrected===null||validId(t.corrected))||typeof t.name!=="string"||!t.name||t.name.length>240||!["human","ai"].includes(t.source)||!bounded(t.gain,0,2)||!bounded(t.pan,-1,1)||!bounded(t.offset,-30,30)||typeof t.muted!=="boolean")throw Error("Invalid hybrid track");
  const tune=t.tune;
  if(!tune||!Number.isInteger(tune.root)||!bounded(tune.root,0,11)||!["chromatic","major","minor"].includes(tune.scale)||!bounded(tune.strength,0,100))throw Error("Invalid pitch settings");
  // Older manifests have no clip edits; default to the complete recording.
  const edit=t.edit===undefined?{trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false}:t.edit;
  if(!edit||!bounded(edit.trimIn,0,360)||!bounded(edit.trimOut,0,360)||edit.trimIn+edit.trimOut>=360||!bounded(edit.fadeIn,0,30)||!bounded(edit.fadeOut,0,30)||typeof edit.solo!=="boolean")throw Error("Invalid clip edit");
  const defaults={enabled:false,highpass:80,low:0,mid:0,high:0,threshold:-24,ratio:3,gate:-55,deess:0,reverb:0,echo:0,delay:.25};
  const fx=t.fx===undefined?defaults:t.fx;
  if(!fx||typeof fx.enabled!=="boolean")throw Error("Invalid track effects");
  const ranges={highpass:[20,300],low:[-12,12],mid:[-12,12],high:[-12,12],threshold:[-60,0],ratio:[1,12],gate:[-80,-20],deess:[0,12],reverb:[0,.5],echo:[0,.5],delay:[.08,.8]};
  const cleanFx={enabled:fx.enabled};
  for(const [k,[min,max]] of Object.entries(ranges)){if(!bounded(fx[k],min,max))throw Error("Invalid effect parameter: "+k);cleanFx[k]=fx[k];}
  const derived=t.derived==null?null:t.derived;
  let cleanDerived=null;
  if(derived!==null){
   if(!validId(derived.parent)||!validId(derived.asset)||!["interval","diatonic","double","choir"].includes(derived.kind)||!Number.isInteger(derived.interval)||!bounded(derived.interval,-12,12)||!Number.isInteger(derived.root)||!bounded(derived.root,0,11)||!["chromatic","major","minor"].includes(derived.scale)||!bounded(derived.width,0,1))throw Error("Invalid derived vocal provenance");
   cleanDerived={parent:derived.parent,asset:derived.asset,kind:derived.kind,interval:derived.interval,root:derived.root,scale:derived.scale,width:derived.width};
  }
  const stem=t.stem==null?null:t.stem;
  if(stem&&(!validId(stem.parent)||!validId(stem.asset)||!["drums","bass","other","vocals","instrumental"].includes(stem.name)||stem.model!=="htdemucs"||!/^8726e21a[a-f0-9]{56}$/.test(stem.weightSha256)||!bounded(stem.sharedGain,Number.MIN_VALUE,1)))throw Error("Invalid stem provenance");
  return {id:t.id,original:t.original,corrected:t.corrected,name:t.name,source:t.source,gain:t.gain,pan:t.pan,offset:t.offset,muted:t.muted,tune:{root:tune.root,scale:tune.scale,strength:tune.strength},edit:{trimIn:edit.trimIn,trimOut:edit.trimOut,fadeIn:edit.fadeIn,fadeOut:edit.fadeOut,solo:edit.solo},fx:cleanFx,derived:cleanDerived,stem:stem?{parent:stem.parent,asset:stem.asset,name:stem.name,model:stem.model,weightSha256:stem.weightSha256,sharedGain:stem.sharedGain}:null};
 }
 async function readManifest(d){
  const file=path.join(d,"project.json");
  try{
   const st=await fsp.lstat(file);if(!st.isFile()||st.size>65536||await fsp.realpath(file)!==file)throw Error("Invalid hybrid manifest");
   const m=JSON.parse(await fsp.readFile(file,"utf8"));
   if(m.schema!==1||!Number.isSafeInteger(m.revision)||m.revision<1||!Array.isArray(m.tracks)||m.tracks.length>8)throw Error("Invalid hybrid project");
   return {schema:1,revision:m.revision,tracks:m.tracks.map(cleanTrack)};
  }catch(e){if(e.code==="ENOENT")return {schema:1,revision:0,tracks:[]};throw e;}
 }
 async function asset(d,id){
  if(!validId(id))throw Error("Invalid media ID");
  const file=path.join(d,id+".audio"),st=await fsp.lstat(file);
  if(!st.isFile()||st.size<1||st.size>limit||await fsp.realpath(file)!==file)throw Error("Invalid hybrid media");
  return file;
 }
 async function put(owner,project,bytes){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>limit)throw Error("Invalid hybrid media bytes");
  const d=await dir(owner,project),id=randomBytes(16).toString("hex"),file=path.join(d,id+".audio");
  try{await fsp.writeFile(file,bytes,{flag:"wx",mode:0o600});}catch(e){if(e.code!=="EEXIST")await fsp.rm(file,{force:true});throw e;}
  return id;
 }
 async function load(owner,project){return readManifest(await dir(owner,project));}
 async function get(owner,project,id){return new Uint8Array(await fsp.readFile(await asset(await dir(owner,project),id)));}
 async function save(owner,project,revision,tracks){
  if(!Number.isSafeInteger(revision)||revision<0||!Array.isArray(tracks)||tracks.length>8)throw Error("Invalid hybrid save");
  const clean=tracks.map(cleanTrack);if(new Set(clean.map(t=>t.id)).size!==clean.length)throw Error("Duplicate track ID");
  const k=key(owner,project),previous=queues.get(k)||Promise.resolve();
  const task=previous.catch(()=>{}).then(async()=>{
   const d=await dir(owner,project),old=await readManifest(d);
   if(old.revision!==revision)throw Error("Project changed; reopen before saving");
   for(const t of clean){await asset(d,t.original);if(t.corrected)await asset(d,t.corrected);if(t.derived)await asset(d,t.derived.asset);if(t.stem)await asset(d,t.stem.asset);}
   const m={schema:1,revision:revision+1,tracks:clean},tmp=path.join(d,".pending-"+randomBytes(16).toString("hex"));
   try{await fsp.writeFile(tmp,JSON.stringify(m),{flag:"wx",mode:0o600});await fsp.rename(tmp,path.join(d,"project.json"));}finally{await fsp.rm(tmp,{force:true});}
   return m.revision;
  });
  queues.set(k,task);try{return await task;}finally{if(queues.get(k)===task)queues.delete(k);}
 }
 return Object.freeze({put,get,load,save});
}

module.exports={createArchive,scopeKey,validId,createHybridStore};
