'use strict';
// Explicit read-only benchmark; never called automatically.
module.exports=(function shadowFactory(engine,adapters,discovery){
 function valuePresent(f,v){return v!=null&&(Array.isArray(v)?v.length>0:typeof v==="string"?v.trim().length>0:typeof v==="number"?Number.isFinite(v)&&v>0:false);}
 // Only compare fields this record kind can reasonably supply. Series fields
 // held alongside an episode identify its parent, not episode coverage.
 const applicable=Object.freeze({
  movie:new Set(engine.fields.filter(f=>!["episodeTitle","thumbnail"].includes(f))),
  series:new Set(engine.fields.filter(f=>!["episodeTitle","thumbnail","collection"].includes(f))),
  episode:new Set(["episodeTitle","description","runtime","thumbnail"])
 });
 function compareRecord(record,observations,sourceConflicts=[]){
  const identity=engine.identity(record.identity);
  const compatible=[],conflicts=[...sourceConflicts];
  for(const o of observations){if(!o)continue;let match;try{match=engine.compare(identity,o.identity);}catch(_){match="invalid";}
   if(match==="verified")compatible.push(o);else conflicts.push({provider:o.provider,reason:match});
  }
  // Reject a contradictory mapping even if another observation matches.
  for(let i=0;i<compatible.length;i++)for(let j=i+1;j<compatible.length;j++)if(engine.compare(compatible[i].identity,compatible[j].identity)==="conflict")conflicts.push({provider:compatible[j].provider,reason:"cross-provider-conflict"});
  const proposed=engine.reconcile(record,conflicts.length?[]:compatible);
  const missing=[],filled=[],locked=[],disagreements=[];
  for(const field of engine.fields){
   const old=record.values?.[field];
   if(record.locks?.[field]){locked.push(field);continue;}
   if(!applicable[identity.kind].has(field))continue;
   if(!valuePresent(field,old)){missing.push(field);if(valuePresent(field,proposed.values[field]))filled.push(field);}
   else if(old!=="existing-artwork"&&compatible.some(o=>valuePresent(field,o.values?.[field])&&JSON.stringify(o.values[field])!==JSON.stringify(old)))disagreements.push(field);
  }
  return {status:conflicts.length?"conflict":compatible.length?"matched":"unmatched",missing,filled,locked,disagreements,conflicts,providers:[...new Set(compatible.map(o=>o.provider))]};
 }
 async function run(records,{runner,signal,batch="shadow"}={},capture=null){
  if(!Array.isArray(records)||records.length>32||!runner||typeof runner.submit!=="function"||typeof runner.cancel!=="function")throw Error("Shadow benchmark requires at most 32 records and an approved runner");
  const rows=[],totals={records:0,matched:0,unmatched:0,conflict:0,invalid:0,candidate:0,ambiguous:0,filled:0,missing:0,locked:0,disagreements:0,requests:0,cacheHits:0,cacheEvictions:0};
  const abort=()=>runner.cancel(batch);
  signal?.addEventListener?.("abort",abort,{once:true});
  const parents=new Map(),leaves=new Map(),providerOutcomes={};
  function classify(provider,result){
   const c=providerOutcomes[provider]??={completed:0,notFound:0,unavailable:0,cancelled:0};
   if(result?.state==="complete")c.completed++;
   else if(result?.state==="cancelled")c.cancelled++;
   else if(result?.status===404)c.notFound++;
   else c.unavailable++;
  }
  async function request(provider,key){
   if(signal?.aborted)return null;
   const k=provider+":"+key;
   // Separate shared series payloads from one-use episode/search responses.
   // Preserve the existing eight-response bound, with true LRU within each partition.
   const parent=key.startsWith("series:")||provider==="tvmaze"&&key.startsWith("imdb:");
   const cache=parent?parents:leaves,limit=parent?6:2;
   let pending=cache.get(k);
   if(pending){totals.cacheHits++;cache.delete(k);cache.set(k,pending);}
   else{
    totals.requests++;
    if(cache.size>=limit){cache.delete(cache.keys().next().value);totals.cacheEvictions++;}
    pending=Promise.resolve().then(()=>runner.submit({batch,provider,key})).catch(()=>({state:"failed"})).then(result=>{classify(provider,result);return result;});
    cache.set(k,pending);
   }
   const r=await pending;return r?.state==="complete"?r.data:null;
  }
  try{
   for(let i=0;i<records.length&&!signal?.aborted;i++){
    const record=records[i];let id;
    try{id=engine.identity(record.identity);}catch(_){rows.push({index:i,status:"invalid"});totals.invalid++;totals.records++;continue;}
    if(!Object.keys(id.ids).length&&discovery){
     const found=await discovery.discover(record,{request,signal});
     if(signal?.aborted)break;
     const row=compareRecord(record,[]);
     row.status=found.status==="candidate"||found.status==="series-candidate"?"candidate":found.status==="ambiguous"?"ambiguous":"unmatched";
     // Report only status, never adopt proposed IDs or fill fields before verification.
     rows.push({index:i,...row,discoveryStatus:found.status});totals.records++;totals[row.status]++;
     for(const key of ["filled","missing","locked","disagreements"])totals[key]+=row[key].length;
     continue;
    }
    const observations=[],sourceConflicts=[];
    const kind=id.kind==="episode"?"series":id.kind;
    // Link only explicit external IDs; never infer from title alone.
    let [cinema,tv]=await Promise.all([
      id.ids.imdb?request("cinemeta",kind+":"+id.ids.imdb):null,
      kind==="series"?(id.ids.tvmaze?request("tvmaze","series:"+id.ids.tvmaze):id.ids.imdb?request("tvmaze","imdb:"+id.ids.imdb):null):null
    ]);
    if(signal?.aborted)break;
    const tvParent=tv?adapters.tvShow(tv):null;
    const tvMatch=tvParent?engine.compare({kind,ids:id.ids},tvParent.identity):"unverified";
    if(tvMatch==="conflict")sourceConflicts.push({provider:"tvmaze",reason:"parent-identity-conflict"});
    const linked=tvMatch==="verified"?engine.identity({...id,ids:{...id.ids,...tvParent.identity.ids}}):id;
    if(!id.ids.imdb&&linked.ids.imdb&&!signal?.aborted)cinema=await request("cinemeta",kind+":"+linked.ids.imdb);
    if(signal?.aborted)break;
    if(cinema?.meta){
      const parent=adapters.cinema(cinema.meta,kind);
      if(parent&&parent.identity.ids.imdb!==linked.ids.imdb)sourceConflicts.push({provider:"cinemeta",reason:"parent-identity-conflict"});
      else if(parent){
        const o=id.kind==="episode"?adapters.cinemaEpisode(cinema.meta,linked):parent;
        if(o)observations.push({...o,identity:engine.identity({...o.identity,ids:{...o.identity.ids,...(!id.ids.imdb&&tvMatch==="verified"&&linked.ids.tvmaze?{tvmaze:linked.ids.tvmaze}:{})}})});
      }
    }
    if(tvParent&&tvMatch==="verified"){
      if(id.kind==="episode"){
        if(id.order==="aired"&&id.episode>0){
          const ep=await request("tvmaze","episode:"+tvParent.identity.ids.tvmaze+":"+id.season+":"+id.episode);
          const reason=adapters.tvEpisodeConflict(tv,ep,linked);
          if(reason)sourceConflicts.push({provider:"tvmaze",reason});
          else{const o=adapters.tvEpisode(tv,ep,linked);if(o)observations.push(o);}
        }
      }else observations.push(tvParent);
    }
    if(signal?.aborted)break;
    const row=compareRecord(record,observations,sourceConflicts);
    if(capture&&row.status==="matched")capture({identity:id,observations});
    rows.push({index:i,...row});totals.records++;totals[row.status]++;
    for(const key of ["filled","missing","locked","disagreements"])totals[key]+=row[key].length;
   }
   return {cancelled:!!signal?.aborted,totals,providerOutcomes,rows};
  }finally{signal?.removeEventListener?.("abort",abort);}
 }
 // Internal callers only. The normal shadow report never contains provider payloads.
 async function collect(records,options){
  const evidence=[];
  const report=await run(records,options,entry=>evidence.push(entry));
  return {report,evidence:report.cancelled?[]:evidence};
 }
 return Object.freeze({compareRecord,run,collect});
})(require('./engine.cjs'),require('./adapters.cjs'),require('./discovery.cjs'));
