'use strict';
// Shadow adapters only; no network, file writes or active library routing.
module.exports = (function createAdapters(engine){
 const titleKey=v=>String(v??"").normalize("NFKC").toLowerCase().replace(/['’]/gu,"").replace(/&/gu," and ").replace(/[^\p{L}\p{N}\p{M}]+/gu," ").trim();
 const yearOf=v=>Number(String(v??"").match(/^(?:18|19|20|21)\d{2}(?!\d)/)?.[0])||null;
 const coordinate=v=>Number.isSafeInteger(v)&&v>=0?v:typeof v==="string"&&/^(?:0|[1-9]\d*)$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):null;
 const clean=v=>typeof v==="string"?v.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,20000):"";
 const list=v=>Array.isArray(v)?v.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim().slice(0,500)).slice(0,500):[];
 const image=(v,hosts)=>typeof v==="string"&&v.length<=2000&&hosts.some(h=>v.startsWith("https://"+h+"/"))?v:null;
 const cimArt=v=>image(v,["images.metahub.space","image.tmdb.org"]);
 const tvArt=v=>image(v,["static.tvmaze.com","images.tvmaze.com"]);
 function cinema(raw,kind){
  if(!raw||!["movie","series"].includes(kind)||(raw.type&&raw.type!==kind)||!/^tt\d{6,11}$/.test(raw.id||"")||(raw.imdb_id&&raw.imdb_id!==raw.id)||!titleKey(raw.name))return null;
  return {provider:"cinemeta",identity:engine.identity({kind,ids:{imdb:raw.id}}),values:{title:clean(raw.name),year:yearOf(raw.year||raw.releaseInfo||raw.released),description:clean(raw.description),genres:list(raw.genres),cast:list(raw.cast),directors:list(raw.director),poster:cimArt(raw.poster),backdrop:cimArt(raw.background),rating:clean(raw.imdbRating)}};
 }
 function cinemaEpisode(show,expected){
  const parent=cinema(show,"series");
  if(!parent||!expected||expected.kind!=="episode"||expected.order!=="aired"||!Number.isSafeInteger(expected.season)||expected.season<0||!Number.isSafeInteger(expected.episode)||expected.episode<1)return null;
  const identity=engine.identity({...parent.identity,kind:"episode",season:expected.season,episode:expected.episode,order:"aired"});
  try{if(engine.compare(identity,expected)!=="verified")return null;}catch(_){return null;}
  const rows=(Array.isArray(show.videos)?show.videos:[]).filter(r=>r&&coordinate(r.season)===expected.season&&coordinate(r.episode??r.number)===expected.episode);
  if(rows.length!==1)return null;
  const row=rows[0],title=clean(row.title||row.name);
  if(row.id&&row.id!==parent.identity.ids.imdb+":"+expected.season+":"+expected.episode)return null;
  if(!title||/^(?:episode\s*\d+|tba|tbd|untitled)$/i.test(title))return null;
  return {provider:"cinemeta",identity,values:{episodeTitle:title,description:clean(row.overview||row.description),runtime:Number.isSafeInteger(row.runtime)?row.runtime:null,thumbnail:cimArt(row.thumbnail)}};
 }
 function tvShow(raw){
  if(!raw||!Number.isSafeInteger(raw.id)||raw.id<1||!titleKey(raw.name))return null;
  const ids={tvmaze:String(raw.id)};
  if(/^tt\d{6,11}$/.test(raw.externals?.imdb||""))ids.imdb=raw.externals.imdb;
  try{return {provider:"tvmaze",identity:engine.identity({kind:"series",ids}),values:{title:clean(raw.name),year:yearOf(raw.premiered),description:clean(raw.summary),genres:list(raw.genres),runtime:Number.isSafeInteger(raw.averageRuntime)?raw.averageRuntime:null,poster:tvArt(raw.image?.original)||tvArt(raw.image?.medium)}};}catch(_){return null;}
 }
 function tvEpisodeConflict(show,raw,expected){
  if(!raw||!expected||expected.order!=="aired")return null;
  const parent=raw._links?.show?.href;
  if(parent&&parent!==`https://api.tvmaze.com/shows/${show.id}`&&parent!==`https://www.tvmaze.com/shows/${show.id}`)return "episode-parent-conflict";
  if(Number.isSafeInteger(raw.season)&&raw.season>=0&&Number.isSafeInteger(raw.number)&&raw.number>0&&(raw.season!==expected.season||raw.number!==expected.episode))return "episode-coordinate-conflict";
  return null;
 }
 function tvEpisode(show,raw,expected){
  const parent=tvShow(show);
  if(!parent||!raw||!expected||expected.order!=="aired"||!Number.isSafeInteger(raw.season)||!Number.isSafeInteger(raw.number)||raw.number<1||raw.season<0||raw.season!==expected.season||raw.number!==expected.episode)return null;
  if(tvEpisodeConflict(show,raw,expected))return null;
  const identity=engine.identity({...parent.identity,kind:"episode",season:raw.season,episode:raw.number,order:"aired"});
  try{if(engine.compare(identity,expected)!=="verified")return null;}catch(_){return null;}
  return {provider:"tvmaze",identity,values:{episodeTitle:clean(raw.name),description:clean(raw.summary),runtime:Number.isSafeInteger(raw.runtime)?raw.runtime:null,thumbnail:tvArt(raw.image?.original)||tvArt(raw.image?.medium)}};
 }
 function resolve(query,observations){
  const target=engine.identity(query.identity);
  const explicit=Object.keys(target.ids).length>0;
  const key=titleKey(query.title), year=yearOf(query.year);
  const eligible=[];
  for(const o of observations){
   if(!o||!["cinemeta","tvmaze"].includes(o.provider))continue;
   let identity;try{identity=engine.identity(o.identity);}catch(_){continue;}
   if(identity.kind!==target.kind||!Object.keys(identity.ids).length)continue;
   if(explicit){if(engine.compare(target,identity)!=="verified")continue;}
   else{
    if(target.kind==="episode"||!key||!year||titleKey(o.values?.title)!==key||o.values?.year!==year)continue;
   }
   eligible.push({...o,identity});
  }
  if(!eligible.length)return {status:"unmatched",observations:[]};
  // Every pair must agree. Do not infer cross-provider identities from title/year alone.
  for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
   if(engine.compare(eligible[i].identity,eligible[j].identity)!=="verified")return {status:"ambiguous",observations:[]};
  }
  const ids={...target.ids};
  for(const o of eligible)Object.assign(ids,o.identity.ids);
  return {status:explicit?"verified-id":"exact-title-year",identity:engine.identity({...target,ids}),observations:eligible};
 }
 return {titleKey,cinema,cinemaEpisode,tvShow,tvEpisode,tvEpisodeConflict,resolve};
})(require('./engine.cjs'));
