'use strict';
// Native-only repair planning; never writes the catalogue, artwork or cache.
// Plans are opaque in-memory capabilities, valid only for their original snapshot.
const engine=require('./engine.cjs'),shadow=require('./shadow.cjs'),mapping=require('./library-records.cjs');
const keyOf=id=>JSON.stringify([id.kind,Object.entries(id.ids).sort(),id.season??null,id.episode??null,id.order??null]);
const allowed=Object.freeze({
 movie:["description","genres","cast","directors","runtime","rating","poster","backdrop","collection"],
 series:["description","genres","cast","directors","runtime","rating","poster","backdrop"],
 episode:["episodeTitle","description","runtime","thumbnail"]
});
const plans=new WeakMap();
const copy=v=>Array.isArray(v)?v.slice():v;
const signature=record=>JSON.stringify([keyOf(engine.identity(record.identity)),engine.fields.map(k=>[k,record.values?.[k]??null,record.locks?.[k]===true])]);
function propose(record,entry){
 const id=engine.identity(record.identity);
 if(!Object.keys(id.ids).length)return {status:"unidentified"};
 if(!entry)return {status:"miss"};
 if(keyOf(engine.identity(entry.identity))!==keyOf(id))return {status:"conflict"};
 const comparison=shadow.compareRecord(record,entry.observations);
 if(comparison.status!=="matched")return {status:comparison.status};
 const merged=engine.reconcile(record,entry.observations);
 if(merged.rejected.length)return {status:"conflict"};
 const patch={},provenance={};
 for(const k of allowed[id.kind]){
  if(!comparison.filled.includes(k)||record.locks?.[k]||!merged.provenance[k]?.provider)continue;
  patch[k]=copy(merged.values[k]);provenance[k]=merged.provenance[k].provider;
 }
 if(!Object.keys(patch).length)return {status:"complete"};
 const plan=Object.freeze({fields:Object.freeze(Object.keys(patch)),providers:Object.freeze([...new Set(Object.values(provenance))])});
 plans.set(plan,{signature:signature(record),patch,provenance,expires:Date.now()+300000});
 return {status:"ready",plan};
}
async function prepare(items,{store,signal}={}){
 if(!store||typeof store.getMany!=="function")throw Error("Canonical store required");
 const {records,indices,skipped}=mapping.batch(items);
 if(signal?.aborted)return {cancelled:true,rows:[]};
 const valid=[],rows=skipped.slice();
 records.forEach((record,i)=>{
  if(!Object.keys(record.identity.ids).length)rows.push({index:indices[i],status:"unidentified"});
  else valid.push({record,index:indices[i]});
 });
 const cached=valid.length?await store.getMany(valid.map(v=>v.record.identity)):[];
 if(signal?.aborted)return {cancelled:true,rows:[]};
 for(let i=0;i<valid.length;i++){
  const {record,index}=valid[i];
  rows.push({index,...propose(record,cached[i])});
 }
 return {cancelled:false,rows:rows.sort((a,b)=>a.index-b.index)};
}
// Revalidate against a newly read snapshot. Return a canonical patch only.
// The eventual database transaction must independently guard the actual row.
function materialize(item,plan,{signal}={}){
 if(signal?.aborted)return {status:"cancelled"};
 const staged=plans.get(plan);
 if(!staged||Date.now()>=staged.expires)return {status:"invalid-plan"};
 const mapped=mapping.map(item);
 if(mapped.status!=="mapped"||signature(mapped.record)!==staged.signature)return {status:"changed"};
 const patch=Object.fromEntries(Object.entries(staged.patch).map(([k,v])=>[k,copy(v)]));
 return {status:"ready",patch,provenance:{...staged.provenance}};
}
module.exports=Object.freeze({prepare,materialize});
