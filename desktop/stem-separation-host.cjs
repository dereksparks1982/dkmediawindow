"use strict";
const fs=require("node:fs"),fsp=fs.promises,path=require("node:path"),{spawn}=require("node:child_process"),{createHash,randomBytes}=require("node:crypto");
const {scopeKey,validId}=require("./ai-music-archive.cjs");
const PIN="e976d93ecc3865e5757426930257e200846a520a",NAMES=["drums","bass","other","vocals","instrumental"],MAX=100*1024*1024;
const terminal=j=>!j||["completed","failed","cancelled"].includes(j.state);
function createStemManager({appRoot,userData,hybrid,ownerActive,generatorBusy}){
 const root=path.join(appRoot,"stem-separation-runtime");let job=null;
 function runtime(){
  try{
   const manifest=JSON.parse(fs.readFileSync(path.join(root,"READY.json"),"utf8")),launcher=path.join(root,"bin","dk-demucs-offline");
   if(process.platform!=="linux"||manifest.schema!==1||manifest.sourceCommit!==PIN||manifest.model!=="htdemucs"||manifest.platform!==process.platform||manifest.arch!==process.arch||manifest.transport!=="netns-worker-v1"||manifest.redistributionApproved!==true||manifest.offlineSeparationVerified!==true||!/^8726e21a[a-f0-9]{56}$/.test(manifest.weightSha256)||fs.realpathSync(root)!==root||fs.realpathSync(launcher)!==launcher||!fs.statSync(launcher).isFile())return null;
   fs.accessSync(launcher,fs.constants.X_OK);return {launcher,manifest};
  }catch(_){return null;}
 }
 function same(j,owner,project){return j&&j.owner===owner&&j.project===project;}
 function info(j){return j?{id:j.id,state:j.state,message:j.message,outputs:j.state==="completed"?NAMES:[],asset:j.asset,parent:j.parent}:null;}
 function status(owner,project){return {available:!!runtime(),busy:!terminal(job)||!!job?.running,job:same(job,owner,project)?info(job):null};}
 function check(j){if(job!==j||j.cancelled||!ownerActive(j.owner))throw Error("Separation cancelled or profile changed");}
 function stop(j){if(!j?.running||!j.child?.pid)return;const child=j.child;try{process.kill(-child.pid,"SIGTERM");}catch(_){try{child.kill("SIGTERM");}catch(_){}}
  const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)try{process.kill(-child.pid,"SIGKILL");}catch(_){}},2500);timer.unref();}
 async function hash(file){const h=createHash("sha256");for await(const b of fs.createReadStream(file))h.update(b);return h.digest("hex");}
 async function validate(j,r){
  const file=path.join(j.dir,"result.json"),st=await fsp.lstat(file);if(!st.isFile()||st.size>16384||await fsp.realpath(file)!==file)throw Error("Invalid stem result");
  const m=JSON.parse(await fsp.readFile(file,"utf8"));
  if(m.schema!==1||m.sourceCommit!==PIN||m.model!=="htdemucs"||m.weightSha256!==r.manifest.weightSha256||m.sampleRate!==44100||!Number.isSafeInteger(m.frames)||m.frames<1||m.frames>360*44100||m.estimated!==true||!Number.isFinite(m.sharedGain)||m.sharedGain<=0||m.sharedGain>1)throw Error("Invalid stem metadata");
  for(const name of NAMES){check(j);const p=path.join(j.dir,name+".wav"),s=await fsp.lstat(p);if(!s.isFile()||await fsp.realpath(p)!==p||s.size!==44+m.frames*4||s.size>MAX||!m.outputs||await hash(p)!==m.outputs[name])throw Error("Stem integrity failure: "+name);
   const fd=await fsp.open(p,"r");try{const b=Buffer.alloc(44);await fd.read(b,0,44,0);if(b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,16)!=="WAVEfmt "||b.readUInt32LE(4)!==s.size-8||b.readUInt32LE(16)!==16||b.readUInt16LE(20)!==1||b.readUInt16LE(22)!==2||b.readUInt32LE(24)!==44100||b.readUInt16LE(34)!==16||b.toString("ascii",36,40)!=="data"||b.readUInt32LE(40)!==m.frames*4)throw Error("Invalid stem WAV header");}finally{await fd.close();}}
  return m;
 }
 async function run(j,r){
  try{
   const parent=path.join(userData,"stem-separation-jobs-v1");await fsp.mkdir(parent,{recursive:true,mode:0o700});
   j.dir=await fsp.mkdtemp(path.join(parent,"stem-"));check(j);
   const bytes=await hybrid.get(j.owner,j.project,j.asset);check(j);
   await fsp.writeFile(path.join(j.dir,"source.audio"),bytes,{flag:"wx",mode:0o600});check(j);
   const env={PATH:path.join(root,"bin"),HOME:j.dir,TMPDIR:j.dir,LANG:"C.UTF-8",PYTHONNOUSERSITE:"1",HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1",DK_STEMS_HOST_NETNS:await fsp.readlink("/proc/self/ns/net"),OMP_NUM_THREADS:"4",MKL_NUM_THREADS:"4"};
   const log=await fsp.open(path.join(j.dir,"engine.log"),"wx",0o600);
   try{check(j);j.child=spawn(r.launcher,["--app",appRoot,"--runtime",root,"--job",j.dir],{cwd:root,env,detached:true,stdio:["ignore",log.fd,log.fd],shell:false});j.running=true;j.state="separating";j.message="Separating audio locally. This can take time on CPU.";
    await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{stop(j);reject(Error("Separation timed out"));},3600000);const watch=setInterval(()=>{if(!ownerActive(j.owner)){j.cancelled=true;stop(j);}},1000);const done=()=>{clearTimeout(timeout);clearInterval(watch);j.running=false;};j.child.once("error",e=>{done();reject(e);});j.child.once("close",code=>{done();code===0?resolve():reject(Error("Bundled Demucs worker failed"));});});
   }finally{await log.close();}
   check(j);j.state="validating";j.message="Checking separated recordings.";j.manifest=await validate(j,r);check(j);
   await fsp.unlink(path.join(j.dir,"source.audio"));j.state="completed";j.message="Estimated stems ready to import. Original track preserved.";
  }catch(e){if(j.cancelled){j.state="cancelled";j.message="Separation cancelled.";}else{j.state="failed";j.message=String(e.message||e).slice(0,300);}}
  finally{if(j.state!=="completed"){stop(j);if(!j.running&&j.dir)await fsp.rm(j.dir,{recursive:true,force:true}).catch(()=>{});}}
 }
 async function start(owner,project,parent,asset){
  scopeKey(owner,project);if(!validId(parent)||!validId(asset))throw Error("Invalid separation source");
  const r=runtime();if(!r)throw Error("Qualified bundled Demucs runtime is not installed");
  if(!terminal(job)||job?.running||await generatorBusy())throw Error("Another music engine is busy");
  if(!terminal(job)||job?.running||!ownerActive(owner))throw Error("Music workspace changed");
  const m=await hybrid.load(owner,project);if(!m.tracks.some(t=>t.id===parent&&(t.original===asset||t.corrected===asset)))throw Error("Save source track first");
  if(!terminal(job)||job?.running||!ownerActive(owner)||await generatorBusy())throw Error("Another music engine is busy");
  if(!terminal(job)||job?.running||!ownerActive(owner))throw Error("Music workspace changed");
  const previous=job,j={id:randomBytes(16).toString("hex"),owner,project,parent,asset,state:"starting",message:"Preparing local separation.",cancelled:false,running:false};job=j;
  if(previous?.dir)void fsp.rm(previous.dir,{recursive:true,force:true}).catch(()=>{});
  void run(j,r);return info(j);
 }
 function cancel(owner,project,id){if(!same(job,owner,project)||job.id!==id||terminal(job))return false;job.cancelled=true;stop(job);return true;}
 async function get(owner,project,id,name){
  const j=job;if(!same(j,owner,project)||j.id!==id||j.state!=="completed"||!NAMES.includes(name)||!ownerActive(owner))throw Error("Stem not available");
  const p=path.join(j.dir,name+".wav"),s=await fsp.lstat(p);if(!s.isFile()||s.size>MAX||await fsp.realpath(p)!==p||await hash(p)!==j.manifest.outputs[name])throw Error("Stem changed");
  const bytes=new Uint8Array(await fsp.readFile(p));if(job!==j||!ownerActive(owner))throw Error("Project changed");
  return {bytes,name:name+".wav",parent:j.parent,asset:j.asset,model:"htdemucs",weightSha256:j.manifest.weightSha256,sharedGain:j.manifest.sharedGain};
 }
 function close(){if(job&&!terminal(job)){job.cancelled=true;stop(job);}}
 return Object.freeze({status,start,cancel,get,close,busy:()=>!terminal(job)||!!job?.running});
}
module.exports={createStemManager};
