'use strict';
// Explicit native maintainer bridge. Not a renderer IPC or automatic scan path.
// Cache only provider observations, never local fields, paths, user locks or history.
const engine=require('./engine.cjs'),shadow=require('./shadow.cjs');
const keyOf=id=>JSON.stringify([id.kind,Object.entries(id.ids).sort(),id.season??null,id.episode??null,id.order??null]);
async function warm(records,{runner,store,signal}={}){
 if(!store||typeof store.putMany!=="function")throw Error("Canonical store required");
 const {report,evidence}=await shadow.collect(records,{runner,signal,batch:"canonical-warm"});
 const result=status=>({status,staged:0,report});
 if(signal?.aborted||report.cancelled)return result("cancelled");
 // Never replace known good cache entries using conflicting or incomplete provider runs.
 if(report.totals.conflict)return result("conflict");
 if(Object.values(report.providerOutcomes).some(p=>p.unavailable||p.cancelled))return result("inconclusive");
 const unique=new Map();
 for(const entry of evidence){
  const id=engine.identity(entry.identity),key=keyOf(id),previous=unique.get(key);
  if(previous){
   // Repeated local files for the same exact identity must agree on evidence.
   if(JSON.stringify(previous.observations)!==JSON.stringify(entry.observations))return result("conflict");
  }else unique.set(key,{identity:id,observations:entry.observations});
 }
 if(!unique.size)return result("no-evidence");
 if(signal?.aborted)return result("cancelled");
 const saved=await store.putMany([...unique.values()],{signal});
 return {status:saved.status,staged:saved.status==="stored"?unique.size:0,report};
}
async function preview(records,{store,signal}={}){
 if(!Array.isArray(records)||records.length>32||!store||typeof store.getMany!=="function")throw Error("Bounded canonical preview required");
 if(signal?.aborted)return {cancelled:true,rows:[]};
 const valid=[],rows=records.map((record,index)=>{
  try{
   const id=engine.identity(record.identity);
   if(!Object.keys(id.ids).length)return {index,status:"unidentified"};
   valid.push({index,id,record});return {index,status:"miss"};
  }catch(_){return {index,status:"invalid"};}
 });
 const cached=valid.length?await store.getMany(valid.map(x=>x.id)):[];
 if(signal?.aborted)return {cancelled:true,rows:[]};
 for(let i=0;i<valid.length;i++){
  const {index,id,record}=valid[i],entry=cached[i];
  if(!entry)continue;
  // Exact cache keys only; never infer a missing identity or cross an episode order.
  if(keyOf(engine.identity(entry.identity))!==keyOf(id)){rows[index]={index,status:"conflict"};continue;}
  const comparison=shadow.compareRecord(record,entry.observations);
  rows[index]={index,status:comparison.status==="matched"?"hit":comparison.status,filled:comparison.filled,locked:comparison.locked,providers:comparison.providers,recovered:!!entry.recovered};
 }
 return {cancelled:false,rows};
}
module.exports=Object.freeze({warm,preview});
