"use strict";
// Lazy, host-only AI music job lifecycle. No network downloads or PATH fallback.
const fs=require("node:fs");
const fsp=fs.promises;
const path=require("node:path");
const os=require("node:os");
const http=require("node:http");
const {spawn,execFile}=require("node:child_process");
const {randomBytes,createHash}=require("node:crypto");
const {validate}=require("../docs/studio-tools/ai-music.js");
const {createClient}=require("./ai-music-adapter.cjs");
const {createArchive}=require("./ai-music-archive.cjs");
const PIN="ca1e85fe9430179831e6bc6be790c332190a3866";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const within=(root,file)=>file!==root&&file.startsWith(root+path.sep);
function createMusicManager({appRoot,userData,homeDirectory=os.homedir(),saveDialog,ownerActive=()=>true}){
 const archive=createArchive(userData);
 let current=null;
 const allModes=["instrumental","custom","automatic"],allFormats=["wav","flac","mp3"];
 const bundledRoot=path.join(appRoot,"ai-music-runtime");
 // The executable sets DK_PROGRAMME_ROOT to its own directory before
 // starting the extracted Electron runtime. Never look in XDG data for engines.
 const programmeRoot=process.env.DK_PROGRAMME_ROOT;
 const privateRoots=[...new Set([programmeRoot,appRoot].filter(x=>x&&path.isAbsolute(x)))];

 let detectionError="No AI Music runtime inside the programme.";
 function launcherAt(root){
  const launcher=path.join(root,"bin","dk-ace-step-offline");
  if(fs.realpathSync(root)!==root||fs.realpathSync(launcher)!==launcher||!fs.statSync(launcher).isFile())throw Error("Invalid runtime location");
  fs.accessSync(launcher,fs.constants.X_OK);return launcher;
 }
 function runtime(){
  try{
   const manifest=JSON.parse(fs.readFileSync(path.join(bundledRoot,"READY.json"),"utf8"));
   if(manifest.schema===2&&manifest.transport==="unix-socket-netns-v1"&&manifest.sourceCommit===PIN&&manifest.runtimeReady===true&&manifest.redistributionApproved===true&&manifest.offlineGenerationVerified===true&&manifest.platform===process.platform&&manifest.arch===process.arch)
    return {launcher:launcherAt(bundledRoot),root:bundledRoot,modes:allModes,formats:allFormats,privateUse:false};
  }catch(_){}
  detectionError="No AI Music runtime inside the programme.";
  for(const privateParent of privateRoots)try{
   const root=path.join(privateParent,"ai-music-runtime"),st=fs.lstatSync(root),recordPath=path.join(privateParent,"ai-music-private-ready.json"),record=fs.lstatSync(recordPath);
   if(!st.isDirectory()||!record.isFile()||st.uid!==process.getuid()||record.uid!==process.getuid()||(st.mode&0o077)||(record.mode&0o077))throw Error("Private AI Music installation permissions are invalid");
   const m=JSON.parse(fs.readFileSync(recordPath,"utf8"));
   if(m.schema!==1||m.privateUse!==true||m.sourceCommit!==PIN||m.transport!=="unix-socket-netns-v1"||m.platform!==process.platform||m.arch!==process.arch||m.offlineGenerationVerified!==true||!Array.isArray(m.modes)||!m.modes.length||m.modes.some(x=>!allModes.includes(x))||!Array.isArray(m.formats)||m.formats.length!==1||m.formats[0]!=="wav"||!/^[a-f0-9]{64}$/.test(m.inventorySha256))throw Error("Private AI Music readiness record is invalid");
   const launcher=launcherAt(root);
   if(createHash("sha256").update(fs.readFileSync(launcher)).digest("hex")!==m.launcherSha256)throw Error("Private AI Music launcher checksum differs");
   return {launcher,root,modes:m.modes,formats:m.formats,privateUse:true};
  }catch(e){if(e.code!=="ENOENT")detectionError=String(e.message||e).slice(0,240);}
  return null;
 }
 function publicJob(j){
  return j?{id:j.id,project:j.project,state:j.state,message:j.message,lyrics:j.lyrics||"",format:j.brief.format,bytes:j.bytes||0,progress:j.state==="completed"?100:j.state==="generating"&&Number.isFinite(j.progress)?Math.min(99,Math.floor(j.progress*100)):null,elapsedSeconds:Math.max(0,Math.floor(((j.finishedAt||Date.now())-j.startedAt)/1000))}:null;
 }
 async function status(owner,project){
  const ready=runtime();
  return {available:!!ready,modes:ready?.modes||[],formats:ready?.formats||[],privateUse:!!ready?.privateUse,reason:ready?null:detectionError,busy:!!current&&!["completed","failed","cancelled"].includes(current.state),
   job:current?.owner===owner&&current.project===project?publicJob(current):null};
 }
 function assertActive(j){if(current!==j||j.cancelled||!ownerActive(j.owner))throw Error("Generation cancelled or profile changed");}
 function stop(j){
  if(!j?.child||j.exited||j.child.exitCode!==null||j.child.signalCode!==null||!j.child.pid)return;
  const child=j.child;
  try{process.kill(-child.pid,"SIGTERM");}catch(_){try{child.kill("SIGTERM");}catch(_){}}
  const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)try{process.kill(-child.pid,"SIGKILL");}catch(_){}},2500);
  timer.unref();
 }
 function cancel(owner,project,id){
  const j=current;
  if(!j||j.owner!==owner||j.project!==project||j.id!==id||["completed","failed","cancelled"].includes(j.state))return false;
  j.cancelled=true;j.state="cancelled";j.finishedAt=Date.now();j.message="Generation cancelled.";stop(j);return true;
 }
 function close(){if(current){current.cancelled=true;stop(current);}}
 function recordings(owner,project){return archive.list(owner,project);}
 function request(j,method,route,body){
  if(!["/health","/release_task","/query_result"].includes(route))return Promise.reject(Error("Rejected music API route"));
  return new Promise((resolve,reject)=>{
   assertActive(j);
   const data=body==null?null:Buffer.from(JSON.stringify(body));
   const req=http.request({socketPath:j.socket,path:route,method,agent:false,timeout:15000,
    headers:{Authorization:"Bearer "+j.token,...(data?{"Content-Type":"application/json","Content-Length":data.length}:{})}},res=>{
    let bytes=0;const chunks=[];
    res.on("data",b=>{bytes+=b.length;if(bytes>4*1024*1024){req.destroy(Error("Music response too large"));return;}chunks.push(b);});
    res.on("error",reject);
    res.on("end",()=>{try{if(res.statusCode!==200)throw Error("Music API request failed");resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));}catch(e){reject(e);}});
   });
   req.on("timeout",()=>req.destroy(Error("Music API timed out")));req.on("error",reject);req.end(data||undefined);
  });
 }
 async function checkedOutput(j,ref){
  const u=new URL(ref,"http://127.0.0.1");
  if(u.origin!=="http://127.0.0.1"||u.pathname!=="/v1/audio"||u.hash||[...u.searchParams.keys()].join()!=="path")throw Error("Invalid generated audio reference");
  const raw=u.searchParams.get("path");
  if(!raw||!path.isAbsolute(raw))throw Error("Generated output path is not absolute");
  const outputRoot=await fsp.realpath(path.join(j.dir,"tmp","api_audio"));
  const file=await fsp.realpath(raw);
  if(!within(j.dir,outputRoot)||!within(outputRoot,file)||path.extname(file).toLowerCase()!=="."+j.brief.format)throw Error("Generated output escaped the private job directory");
  const st=await fsp.stat(file);
  if(!st.isFile()||st.size<128||st.size>512*1024*1024)throw Error("Invalid generated audio size");
  const probe=path.join(appRoot,"bin","ffprobe");
  const info=await new Promise((resolve,reject)=>execFile(probe,["-v","error","-protocol_whitelist","file","-show_streams","-show_format","-of","json",file],
   {timeout:20000,maxBuffer:1024*1024,env:{...process.env,LD_LIBRARY_PATH:path.join(appRoot,"lib")}},(e,out)=>{if(e)reject(Error("Generated audio inspection failed"));else try{resolve(JSON.parse(out));}catch(err){reject(err);}}));
  const duration=Number(info.format?.duration);
  if(!info.streams?.some(s=>s.codec_type==="audio")||!Number.isFinite(duration)||duration<=0||duration>660)throw Error("Generated file is not valid song audio");
  return {file,bytes:st.size,duration};
 }
 async function run(j,r){
  try{
   const parent=path.join(userData,"ai-music-jobs-v1");
   await fsp.mkdir(parent,{recursive:true,mode:0o700});
   j.dir=await fsp.mkdtemp(path.join(parent,"song-"));await fsp.chmod(j.dir,0o700);
   assertActive(j);j.socketDir=await fsp.mkdtemp(path.join(os.tmpdir(),"dkmusic-"));await fsp.chmod(j.socketDir,0o700);
   j.socket=path.join(j.socketDir,"api.sock");if(Buffer.byteLength(j.socket)>100)throw Error("Local music socket path too long");assertActive(j);
   j.token=randomBytes(32).toString("hex");
   // Fixed trusted launcher contract: a relocatable, packaged, offline
   // network-isolating entrypoint, with output rooted at ACESTEP_TMPDIR.
   const env={PATH:path.join(r.root,"bin"),HOME:j.dir,TMPDIR:j.dir,LANG:"C.UTF-8",HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1",HF_HUB_DISABLE_TELEMETRY:"1",HF_DATASETS_OFFLINE:"1",PYTHONNOUSERSITE:"1",
    DK_MUSIC_SOCKET:j.socket,DK_MUSIC_JOB:j.dir,DK_MUSIC_HOST_NETNS:await fsp.readlink("/proc/self/ns/net"),ACESTEP_API_KEY:j.token,ACESTEP_TMPDIR:path.join(j.dir,"tmp"),
    ACESTEP_CONFIG_PATH:"acestep-v15-turbo",ACESTEP_LM_MODEL_PATH:"acestep-5Hz-lm-1.7B",ACESTEP_LM_BACKEND:"pt",ACESTEP_INIT_LLM:j.brief.mode==="automatic"?"true":"false",ACESTEP_NO_INIT:"true",ACESTEP_API_WORKERS:"1",ACESTEP_QUEUE_WORKERS:"1",ACESTEP_DEVICE:"cpu",OMP_NUM_THREADS:String(Math.max(1,Math.min(4,os.availableParallelism?.()||2))),MKL_NUM_THREADS:String(Math.max(1,Math.min(4,os.availableParallelism?.()||2)))};
   assertActive(j);
   const log=await fsp.open(path.join(j.dir,"engine.log"),"wx",0o600);
   try{assertActive(j);j.child=spawn(r.launcher,[],{cwd:r.root,env,detached:true,stdio:["ignore",log.fd,log.fd],shell:false});
   j.child.once("error",()=>{j.launchFailed=true;});
   j.child.once("exit",()=>{j.exited=true;if(j.socketDir)void fsp.rm(j.socketDir,{recursive:true,force:true}).catch(()=>{});});}finally{await log.close();}
   const deadline=Date.now()+180000;
   while(true){
    assertActive(j);if(j.launchFailed||j.exited)throw Error("Bundled music engine could not start");
    try{const h=await request(j,"GET","/health");if(h.status==="ok"||h.data?.status==="ok")break;}catch(_){}
    if(Date.now()>deadline)throw Error("Bundled music engine did not become ready");
    await sleep(1000);
   }
   assertActive(j);j.state="submitting";j.message="Submitting song to the local engine.";
   const client=createClient((method,route,body)=>request(j,method,route,body));
   const id=await client.submit(j.brief);assertActive(j);j.state="generating";j.message="Generating your song locally.";
   const end=Date.now()+60*60*1000;
   while(Date.now()<end){
    assertActive(j);if(j.exited)throw Error("Music engine exited before completion");
    const r=await client.poll(id);assertActive(j);
    if(r.state==="failed")throw Error("Music engine reported a failed generation");
    if(r.state==="running")j.progress=r.progress;
    if(r.state==="completed"){
     j.state="validating";j.message="Checking generated audio.";
     const output=await checkedOutput(j,r.audioReference);assertActive(j);
     j.file=output.file;j.bytes=output.bytes;j.duration=output.duration;j.lyrics=r.lyrics;
     const provenance={schema:1,aiGenerated:true,engine:"ACE-Step 1.5",sourceCommit:PIN,brief:j.brief,lyrics:j.lyrics,generatedAt:new Date().toISOString(),durationSeconds:j.duration};
     j.state="saving";j.message="Saving your song to the project.";
     await archive.put(j.owner,j.project,j.id,j.file,provenance,j.bytes);assertActive(j);
     j.state="completed";j.finishedAt=Date.now();j.message="Song generated and stored in this audio project.";return;
    }
    await sleep(2500);
   }
   throw Error("Song generation timed out");
  }catch(e){if(!j.cancelled){j.state="failed";j.finishedAt=Date.now();j.message=String(e.message||"Music generation failed").slice(0,300)+(j.dir?" (Engine log: "+path.join(j.dir,"engine.log")+")":"");}}
  finally{stop(j);if(j.socketDir&&(!j.child||j.exited||j.launchFailed))await fsp.rm(j.socketDir,{recursive:true,force:true}).catch(()=>{});}
 }
 function start(owner,project,raw){
  const r=runtime();if(!r)throw Error(detectionError);
  if(typeof project!=="string"||project.length<1||project.length>128)throw Error("Invalid audio project");
  if(current&&!["completed","failed","cancelled"].includes(current.state))throw Error("Another song is being generated");
  if(current?.child&&current.child.exitCode===null&&current.child.signalCode===null)throw Error("Previous music engine is shutting down");
  const brief=validate(raw);
  if(!r.modes.includes(brief.mode)||!r.formats.includes(brief.format))throw Error("This engine has not yet verified the selected generation mode or format");
  const j={id:randomBytes(16).toString("hex"),owner,project,brief,state:"starting",message:"Starting the bundled music engine.",startedAt:Date.now(),progress:null,cancelled:false};
  current=j;void run(j,r);return publicJob(j);
 }
 async function save(owner,project,id){
  if(!ownerActive(owner))throw Error("Viewing profile changed");
  const recording=await archive.read(owner,project,id),m=recording.metadata;
  const name=(m.brief.title||"DK AI Song").replace(/[^\p{L}\p{N} ._-]/gu,"_").slice(0,100)+"."+m.brief.format;
  const picked=await saveDialog(name,m.brief.format);
  if(!picked)return {cancelled:true};
  if(!ownerActive(owner)||path.extname(picked).toLowerCase()!=="."+m.brief.format)throw Error("Invalid song export destination or profile changed");
  const verified=await archive.read(owner,project,id);
  if(!ownerActive(owner))throw Error("Viewing profile changed");
  await fsp.copyFile(verified.file,picked,fs.constants.COPYFILE_EXCL);
  try{await fsp.copyFile(verified.manifest,picked+".ai.json",fs.constants.COPYFILE_EXCL);}
  catch(e){await fsp.unlink(picked).catch(()=>{});throw Error("Could not save AI provenance beside recording; no existing file overwritten");}
  return {saved:true};
 }
 return Object.freeze({status,start,cancel,save,close,recordings});
}
module.exports={createMusicManager};
