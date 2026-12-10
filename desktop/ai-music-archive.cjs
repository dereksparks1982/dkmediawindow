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
module.exports={createArchive,scopeKey,validId};
