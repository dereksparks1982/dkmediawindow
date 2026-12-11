'use strict';
// Read-only candidate discovery; exact title/year is not proof of identity.
module.exports=(function discoverFactory(engine,adapters){
 async function discover(record,{request,signal}={}){
  const id=engine.identity(record.identity);
  if(Object.keys(id.ids).length||!["movie","series","episode"].includes(id.kind))return {status:"not-applicable",observations:[]};
  const kind=id.kind==="episode"?"series":id.kind;
  const title=String(record.queryTitle??(id.kind==="episode"?record.seriesTitle:record.values?.title)??"").trim();
  const year=Number(record.queryYear??record.values?.year);
  if(!title||title.length>120||!Number.isInteger(year)||year<1800||year>2199||signal?.aborted)return {status:"insufficient-evidence",observations:[]};
  const key="search:"+kind+":"+title;
  const [cinema,tv]=await Promise.all([request("cinemeta",key),kind==="series"?request("tvmaze",key):null]);
  if(signal?.aborted)return {status:"cancelled",observations:[]};
  const candidates=[];
  for(const raw of (Array.isArray(cinema?.metas)?cinema.metas:[]).slice(0,100)){const o=adapters.cinema(raw,kind);if(o)candidates.push(o);}
  for(const raw of (Array.isArray(tv)?tv:[]).slice(0,100)){const o=adapters.tvShow(raw?.show);if(o)candidates.push(o);}
  // If either result set is truncated, do not claim uniqueness.
  if((cinema?.metas?.length||0)>100||(Array.isArray(tv)&&tv.length>100))return {status:"ambiguous",observations:[]};
  const found=adapters.resolve({identity:{kind,ids:{}},title,year},candidates);
  if(found.status!=="exact-title-year")return {status:found.status,observations:[]};
  if(id.kind==="episode")return {status:"series-candidate",identity:found.identity,observations:[]};
  return {status:"candidate",identity:found.identity,observations:found.observations};
 }
 return Object.freeze({discover});
})(require('./engine.cjs'),require('./adapters.cjs'));
