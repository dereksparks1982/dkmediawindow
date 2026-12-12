'use strict';
const fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const start=h.indexOf('async function nativeQueueControl('),end=h.indexOf('async function nativeQueueControlTransaction(',start);
const make=new Function('nativeQueue','onlyWindow','closeNativeQueue','nativeQueueControlTransaction',h.slice(start,end)+';return nativeQueueControl;');
async function suite(){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const owner={},s={owner,id:"q",ready:true},e={sender:owner},jobs=[];
 const control=make(s,()=>true,()=>{s.ready=false;},(_e,_id,action,value)=>new Promise((resolve,reject)=>jobs.push({action,value,resolve,reject})));
 const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
 const a=control(e,"q","shuffle",true),b=control(e,"q","repeat","queue");await flush();
 ck(jobs.length===1&&jobs[0].action==="shuffle","mutations serial");
 ck((await control(e,"q","status")).transitioning===true,"poll deferred during mutation");
 jobs[0].resolve("first");await flush();ck(jobs.length===2&&jobs[1].action==="repeat","second starts after first");
 jobs[1].resolve("second");ck(await a==="first"&&await b==="second","ordered results");
 const p=control(e,"q","status"),q=control(e,"q","status");await flush();ck(jobs.length===3,"poll coalesced");jobs[2].resolve("snapshot");ck(await p==="snapshot"&&await q==="snapshot","shared snapshot");
 const bad=control(e,"q","seek",1),next=control(e,"q","volume",20);const rejected=bad.catch(()=>true);await flush();jobs[3].reject(Error("fixture"));await flush();ck(await rejected&&jobs.length===5,"failed transaction does not poison queue");jobs[4].resolve(true);await next;
 const active=control(e,"q","shuffle",false),queued=control(e,"q","repeat","off");await flush();await control(e,"q","stop");jobs[5].resolve(true);await active;ck(await queued===null&&jobs.length===6,"stop prevents queued mutation");
 ck(await control({sender:{}}, "q","volume",40)===null,"owner required");
 return n;
}
module.exports={suite,make};
if(require.main===module)suite().then(n=>console.log(n+" queue serialization checks passed"),e=>{console.error(e);process.exitCode=1;});
