'use strict';
// Inject an approved transport; no arbitrary URL access and no live IPC registration.
const makeScheduler=require('./scheduler.cjs');
const runner=function runner(makeScheduler,{transport,controller=()=>new AbortController(),setTimer=setTimeout,clearTimer=clearTimeout,timeout=8000,schedulerOptions={}}={}){
 if(typeof transport!=="function"||!Number.isSafeInteger(timeout)||timeout<1||timeout>60000)throw Error("Invalid metadata transport");
 const schedule=makeScheduler(schedulerOptions),waiting=new Map(),running=new Map();
 let wake=null,closed=false;
 function settle(id,result){const p=waiting.get(id);if(!p)return;waiting.delete(id);p.resolve(result);}
 function pump(){
  if(wake!==null){clearTimer(wake);wake=null;}
  if(closed)return;
  let job;while((job=schedule.take()))start(job);
  const delay=schedule.nextWake();
  if(delay!==null)wake=setTimer(()=>{wake=null;pump();},Math.max(1,delay));
 }
 function start(job){
  const ctl=controller(),r={ctl,timer:null,timedOut:false};running.set(job.id,r);
  r.timer=setTimer(()=>{r.timedOut=true;ctl.abort();},timeout);
  Promise.resolve().then(()=>{
   if(schedule.isCancelled(job.id)||r.timedOut)return {networkError:true};
   return transport({provider:job.provider,key:job.key,signal:ctl.signal,attempt:job.attempt});
  }).then(response=>complete(job,r,response),()=>complete(job,r,{networkError:true}));
 }
 function complete(job,r,response){
  clearTimer(r.timer);running.delete(job.id);
  const cancelled=schedule.isCancelled(job.id);
  const valid=response&&Number.isInteger(response.status)&&response.status>=100&&response.status<=599;
  const outcome=cancelled?{status:499}:r.timedOut||!valid?{networkError:true}:{status:response.status,retryAfterMs:response.retryAfterMs};
  const end=schedule.finish(job.id,outcome);
  if(end&&end.state!=="retry")settle(job.id,{state:end.state,status:outcome.status??null,...(end.state==="complete"?{data:response.data}:{})});
  pump();
 }
 function submit(job){
  if(closed)return Promise.resolve({state:"closed"});
  const slot=schedule.enqueue(job);
  if(!slot)return Promise.resolve({state:"busy"});
  if(slot.duplicate)return waiting.get(slot.id).promise;
  let resolve;const promise=new Promise(r=>{resolve=r;});
  waiting.set(slot.id,{batch:job.batch,resolve,promise});
  pump();return promise;
 }
 function cancel(batch){
  const ids=schedule.cancel(batch);
  for(const [id,p] of waiting)if(p.batch===batch)settle(id,{state:"cancelled"});
  for(const id of ids){const r=running.get(id);if(r){clearTimer(r.timer);r.ctl.abort();}}
  pump();
 }
 function close(){
  closed=true;
  if(wake!==null){clearTimer(wake);wake=null;}
  for(const batch of new Set([...waiting.values()].map(p=>p.batch)))cancel(batch);
 }
 return Object.freeze({submit,cancel,close,stats:schedule.stats});
};
module.exports=options=>runner(makeScheduler,options);
