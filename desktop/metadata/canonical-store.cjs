'use strict';
const engine=require('./engine.cjs');
const create=function canonical(engine,{io,now=Date.now,capacity=128,limit=4194304,ttl=86400000}={}){
 if(!io||typeof io.read!=="function"||typeof io.write!=="function"||!Number.isInteger(capacity)||capacity<1||capacity>512||!Number.isInteger(limit)||limit<1024||limit>4194304||!Number.isInteger(ttl)||ttl<1||ttl>86400000)throw Error("Invalid store options");
 const hosts={cinemeta:["images.metahub.space","image.tmdb.org"],tvmaze:["static.tvmaze.com","images.tvmaze.com"]};
 const keyOf=input=>{const id=engine.identity(input);if(!Object.keys(id.ids).length)throw Error("Identity required");return JSON.stringify([id.kind,Object.entries(id.ids).sort(),id.season??null,id.episode??null,id.order??null]);};
 function value(field,v,p){
  if(["poster","backdrop","thumbnail"].includes(field))return typeof v==="string"&&v.length<=2000&&hosts[p].some(h=>v.startsWith("https://"+h+"/"))&&!/[\x00-\x20\\]/.test(v)?v:null;
  if(["year","runtime"].includes(field))return Number.isSafeInteger(v)&&v>0&&(field==="year"?v>=1800&&v<=2200:v<=1500)?v:null;
  if(["genres","cast","directors"].includes(field))return Array.isArray(v)&&v.length>0&&v.length<=100&&v.every(x=>typeof x==="string"&&x.trim()&&x.length<=500)?v.slice():null;
  return typeof v==="string"&&v.trim()&&v.length<=20000?v:null;
 }
 function observations(id,obs){
  if(!Array.isArray(obs)||obs.length<1||obs.length>16)throw Error("Invalid observations");
  const out=obs.map(o=>{
   if(!o||!Object.hasOwn(hosts,o.provider)||engine.compare(id,o.identity)!=="verified")throw Error("Unverified provider identity");
   const values={};for(const k of engine.fields){const v=value(k,o.values?.[k],o.provider);if(v!==null)values[k]=v;}
   return {provider:o.provider,identity:engine.identity(o.identity),values};
  });
  for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++)if(engine.compare(out[i].identity,out[j].identity)==="conflict")throw Error("Conflicting observations");
  return out;
 }
 function decode(raw){
  if(typeof raw!=="string"||raw.length>limit)throw Error("Snapshot size");
  const d=JSON.parse(raw);
  if(d?.schema!==1||!Array.isArray(d.records)||d.records.length>capacity)throw Error("Snapshot schema");
  const rows=new Map();
  for(const r of d.records){
   const identity=engine.identity(r.identity),key=keyOf(identity);
   if(rows.has(key)||!Number.isSafeInteger(r.savedAt)||r.savedAt<0||r.savedAt>now()+300000)throw Error("Invalid snapshot record");
   rows.set(key,{identity,savedAt:r.savedAt,observations:observations(identity,r.observations)});
  }
  return rows;
 }
 async function load(){
  const p=await io.read("primary");if(p!==null){try{return {rows:decode(p),raw:p,recovered:false};}catch(_){}}
  const b=await io.read("backup");if(b!==null){try{return {rows:decode(b),raw:b,recovered:true};}catch(_){}}
  if(p!==null||b!==null)throw Error("Canonical snapshots invalid; refusing overwrite");
  return {rows:new Map(),raw:null,recovered:false};
 }
 let tail=Promise.resolve();
 function serial(fn){const p=tail.then(fn,fn);tail=p.catch(()=>{});return p;}
 const get=id=>serial(async()=>{const s=await load(),r=s.rows.get(keyOf(id));return !r||now()-r.savedAt>=ttl?null:{...r,recovered:s.recovered};});
 // Stage all rows and validate the complete transaction before touching disk.
 const putMany=(entries,{signal}={})=>serial(async()=>{
  if(signal?.aborted)return {status:"cancelled"};
  if(!Array.isArray(entries)||entries.length<1||entries.length>Math.min(32,capacity))throw Error("Invalid canonical batch");
  const staged=new Map(),time=now();
  for(const entry of entries){
   const identity=engine.identity(entry?.identity),key=keyOf(identity);
   if(staged.has(key))throw Error("Duplicate canonical batch identity");
   staged.set(key,{identity,savedAt:time,observations:observations(identity,entry.observations)});
  }
  // A batch is indivisible: never silently evict one of its own new records.
  if(JSON.stringify({schema:1,records:[...staged.values()]}).length>limit)throw Error("Snapshot limit");
  const s=await load(),rows=s.rows;
  for(const [k,r] of rows)if(time-r.savedAt>=ttl||staged.has(k))rows.delete(k);
  for(const [k,r] of staged)rows.set(k,r);
  while(rows.size>capacity)rows.delete(rows.keys().next().value);
  let raw;for(;;){
   raw=JSON.stringify({schema:1,records:[...rows.values()]});
   if(raw.length<=limit)break;
   const oldest=rows.keys().next().value;
   if(staged.has(oldest))throw Error("Snapshot limit");
   rows.delete(oldest);
  }
  if(signal?.aborted)return {status:"cancelled"};
  if(s.raw!==null&&!s.recovered)await io.write("backup",s.raw);
  if(signal?.aborted)return {status:"cancelled"};
  await io.write("primary",raw);return {status:"stored",count:rows.size,recovered:s.recovered};
 });
 const put=(identity,observations,options)=>putMany([{identity,observations}],options);
 const getMany=ids=>serial(async()=>{
  if(!Array.isArray(ids)||ids.length>32)throw Error("Invalid canonical read batch");
  const keys=ids.map(keyOf),s=await load(),time=now();
  return keys.map(key=>{const r=s.rows.get(key);return !r||time-r.savedAt>=ttl?null:{...r,recovered:s.recovered};});
 });
 return Object.freeze({get,getMany,put,putMany,status:()=>serial(async()=>{const s=await load();return {schema:1,count:s.rows.size,recovered:s.recovered};})});
};
module.exports=options=>create(engine,options);
