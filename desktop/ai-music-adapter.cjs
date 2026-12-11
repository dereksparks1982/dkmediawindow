"use strict";
// Host-only translation for the pinned upstream API. The future private
// runtime manager supplies the authenticated, bounded loopback transport.
const {validate}=require("../docs/studio-tools/ai-music.js");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function taskRequest(raw){
 const d=validate(raw),automatic=d.mode==="automatic",body={task_type:"text2music",batch_size:1,audio_format:d.format,thinking:automatic,lm_backend:"pt",audio_duration:d.duration,inference_steps:8,use_cot_caption:false,use_cot_language:false};
 if(automatic){body.sample_mode=true;body.sample_query=d.description+"\nTarget length: "+d.duration+" seconds. Keep the lyrics and arrangement appropriate to this duration."; }
 else{body.prompt=d.description;body.lyrics=d.mode==="instrumental"?"[Instrumental]":d.lyrics;}
 if(d.language&&d.mode!=="instrumental")body.vocal_language=d.language;
 if(d.bpm!==null)body.bpm=d.bpm;
 if(d.key)body.key_scale=d.key;
 if(d.seed!==null){body.seed=d.seed;body.use_random_seed=false;}
 return body;
}
function unwrap(message){
 if(!message||message.code!==200||message.error)throw Error("Local music engine rejected the request");
 return message.data;
}
function createClient(request){
 if(typeof request!=="function")throw Error("A private authenticated runtime transport is required");
 return Object.freeze({
  async submit(brief){
   const data=unwrap(await request("POST","/release_task",taskRequest(brief)));
   if(typeof data?.task_id!=="string"||!uuid.test(data.task_id))throw Error("Invalid local music job");
   return data.task_id;
  },
  async poll(id){
   if(typeof id!=="string"||!uuid.test(id))throw Error("Invalid local music job");
   const data=unwrap(await request("POST","/query_result",{task_id_list:[id]}));
   if(!Array.isArray(data)||data.length!==1||data[0]?.task_id!==id)throw Error("Invalid local music job response");
   const job=data[0];
   if(job.status===0){
    // Optional ACE-Step fractional progress. Some runtime versions expose it
    // in the running result row instead of the outer job. No elapsed-time guesses.
    let row=null;
    if(typeof job.result==="string"&&job.result.length<=262144)try{const rows=JSON.parse(job.result);if(Array.isArray(rows)&&rows.length===1)row=rows[0];}catch(_){}
    const fraction=[job.progress,row?.progress].find(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1);
    return {state:"running",progress:Number.isFinite(fraction)?fraction:null};
   }
   if(job.status===2)return {state:"failed"};
   if(job.status!==1||typeof job.result!=="string"||job.result.length>262144)throw Error("Invalid local music result");
   const rows=JSON.parse(job.result);
   if(!Array.isArray(rows)||rows.length!==1||rows[0]?.status!==1)throw Error("Invalid local music output");
   const row=rows[0];
   if(typeof row.file!=="string"||row.file.length>4096||!row.file.startsWith("/v1/audio?path=")||/[#&\r\n]/.test(row.file))throw Error("Rejected audio reference");
   // Reference is opaque and host-only. The manager must verify that its
   // decoded path is confined to the private job output directory before import.
   return {state:"completed",audioReference:row.file,lyrics:typeof row.lyrics==="string"?row.lyrics.slice(0,12000):"",prompt:typeof row.prompt==="string"?row.prompt.slice(0,2000):""};
  }
 });
}
module.exports=Object.freeze({taskRequest,createClient});
