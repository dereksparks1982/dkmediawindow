'use strict';
// Bounded dispatch state machine; caller owns transport and aborting active requests.
module.exports = function scheduler({now=Date.now,capacity=256,concurrency=4,spacing={cinemeta:650,tvmaze:650,apple:3150,wikidata:1000}}={}){
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>4096||!Number.isSafeInteger(concurrency)||concurrency<1||concurrency>4)throw Error("Invalid scheduler limits");
 const allowed=new Set(["local","cinemeta","tvmaze","streamx","wikidata","metahub","apple","jellyfin"]);
 const jobs=new Map(),nextStart=new Map(),backoff=new Map(),active=new Set();
 let serial=0;
 const pending=()=>[...jobs.values()].filter(j=>j.state==="queued");
 const info=j=>({id:j.id,batch:j.batch,provider:j.provider,key:j.key,attempt:j.attempt,state:j.state});
 function enqueue({batch,provider,key}){
  if(typeof batch!=="string"||!batch||batch.length>128||!allowed.has(provider)||typeof key!=="string"||!key||key.length>512)throw Error("Invalid metadata job");
  for(const j of jobs.values())if(j.batch===batch&&j.provider===provider&&j.key===key&&!j.cancelled)return {id:j.id,duplicate:true};
  if(jobs.size>=capacity)return null;
  const j={id:++serial,batch,provider,key,attempt:0,state:"queued",readyAt:now(),cancelled:false};jobs.set(j.id,j);
  return {id:j.id,duplicate:false};
 }
 function take(){
  if(active.size>=concurrency)return null;
  const time=now(),j=pending().find(x=>!x.cancelled&&x.readyAt<=time&&(nextStart.get(x.provider)||0)<=time&&(backoff.get(x.provider)||0)<=time&&![...active].some(id=>jobs.get(id)?.provider===x.provider));
  if(!j)return null;
  j.state="active";j.attempt++;active.add(j.id);
  const delay=Number(spacing[j.provider]??650);
  nextStart.set(j.provider,time+(Number.isFinite(delay)?Math.max(0,delay):650));
  return info(j);
 }
 function finish(id,{status=200,retryAfterMs=0,networkError=false}={}){
  const j=jobs.get(id);if(!j||!active.has(id))return null;
  active.delete(id);
  const retry=networkError||status===429||status>=500&&status<=599;
  const time=now();
  if(retry){
   const server=Number.isFinite(retryAfterMs)?Math.max(0,Math.min(86400000,retryAfterMs)):0;
   const delay=Math.max(server,status===429?30000:1000*2**(j.attempt-1));
   backoff.set(j.provider,Math.max(backoff.get(j.provider)||0,time+delay));
   if(!j.cancelled&&j.attempt<3){j.state="queued";j.readyAt=time+delay;return {state:"retry",id};}
  }
  jobs.delete(id);
  return {id,state:j.cancelled?"cancelled":!networkError&&status>=200&&status<300?"complete":"failed"};
 }
 function cancel(batch){
  const running=[];
  for(const j of jobs.values())if(j.batch===batch){if(active.has(j.id)){j.cancelled=true;running.push(j.id);}else jobs.delete(j.id);}
  return running;
 }
 const isCancelled=id=>!jobs.has(id)||jobs.get(id).cancelled;
 function nextWake(){
  if(active.size>=concurrency)return null;
  const ready=pending().filter(j=>![...active].some(id=>jobs.get(id)?.provider===j.provider));
  return ready.length?Math.max(0,Math.min(...ready.map(j=>Math.max(j.readyAt,nextStart.get(j.provider)||0,backoff.get(j.provider)||0)))-now()):null;
 }
 return Object.freeze({enqueue,take,finish,cancel,isCancelled,nextWake,stats:()=>({queued:pending().length,active:active.size,total:jobs.size})});
};
