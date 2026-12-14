'use strict';
// Convert snapshots of current IndexedDB entry/hierarchy/art shapes; no writes or path access.
module.exports=(function mappingFactory(engine){
 const patterns={imdb:/^tt\d{6,11}$/,tvmaze:/^[1-9]\d{0,11}$/,tmdb:/^[1-9]\d{0,11}$/,wikidata:/^Q[1-9]\d{0,13}$/};
 const text=(v,n=20000)=>typeof v==="string"?v.trim().slice(0,n):"";
 const year=v=>{const n=Number(v);return Number.isInteger(n)&&n>=1800&&n<=2200?n:null;};
 const number=v=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0?v:null;
 const list=v=>Array.isArray(v)?v.filter(x=>typeof x==="string"&&x.trim()).slice(0,500).map(x=>text(x,500)):[];
 function idsOf(...sources){
  const ids={};
  for(const src of sources){
   if(!src||typeof src!=="object"||Array.isArray(src))continue;
   for(const [name,value] of Object.entries(src)){
    const key=name.toLowerCase();
    if(!Object.hasOwn(patterns,key)||value==null||value==="")continue;
    const val=String(value);
    if(!patterns[key].test(val))throw Error("Invalid provider identifier");
    if(ids[key]&&ids[key]!==val)throw Error("Conflicting provider identifiers");
    ids[key]=val;
   }
  }
  return ids;
 }
 function map(item){
  const row=item?.entry,series=item?.series?.record,art=item?.artwork;
  if(!row||!["movie","tv"].includes(row.kind)||row.source!=="native"||["userHidden","missing","unavailable","scopeExcluded","libraryExcluded","resetArchived"].some(k=>row[k]))return {status:"excluded"};
  try{
   const film=row.kind==="movie",details=(film?row.movieDetails:row.episodeDetails)||{};
   let ids;
   if(film){
    const manual=row.manualMatch?.providerIds;
    // Manual selection takes precedence over stale automated matches.
    ids=manual?idsOf(manual):idsOf(row.movieMetadataVerified?row.jellyfinIdentity?.providerIds:null,row.movieMetadataVerified&&details.imdbId?{imdb:details.imdbId}:null);
   }else{
    // Jellyfin item IDs on TV rows describe the episode, not its series.
    ids=row.manualMatch?.providerIds?idsOf(row.manualMatch.providerIds):idsOf(series?.providerIds);
   }
   const identity=film?engine.identity({kind:"movie",ids}):engine.identity({kind:"episode",ids,season:row.season,episode:row.episode,order:item.episodeOrder??"aired"});
   const values={title:text(film?row.title:series?.title||row.series,180),year:year(film?row.year:series?.year),description:film?text(details.description):row.manualFields?.description===true?text(row.episodeDescription??details.description):text(row.episodeDescription)||text(details.description),genres:list(details.genres),cast:list(details.cast),directors:list(details.directors),runtime:number(details.runtime),rating:text(details.rating,80),backdrop:text(details.backdrop,2000),collection:text(details.collectionName,180)};
   if(!film)values.episodeTitle=text(row.episodeTitle,180);
   // Existing artwork may be local data or cached URLs. Preserve presence,
   // never send actual artwork contents or local paths to the provider.
   if(art?.present||art?.url||art?.data||art?.manual)values[film?"poster":"thumbnail"]="existing-artwork";
   const locks={};
   for(const field of engine.fields)if(row.manualFields?.[field]===true)locks[field]=true;
   if(!film&&row.manualFields?.title===true){delete locks.title;locks.episodeTitle=true;}
   if(!film&&item.series?.manualFields?.title===true)locks.title=true;
   if(!film&&item.series?.manualFields?.year===true)locks.year=true;
   if(row.manualMatch){locks.title=true;locks.year=true;}
   if(art?.manual)locks[film?"poster":"thumbnail"]=true;
   const record={identity,values,locks,queryTitle:values.title,queryYear:values.year};
   if(!film)record.seriesTitle=values.title;
   return {status:"mapped",record};
  }catch(_){return {status:"invalid"};}
 }
 function batch(items){
  if(!Array.isArray(items)||items.length>32)throw Error("At most 32 library records per benchmark");
  const records=[],indices=[],skipped=[];
  items.forEach((item,index)=>{const result=map(item);if(result.status==="mapped"){records.push(result.record);indices.push(index);}else skipped.push({index,status:result.status});});
  return {records,indices,skipped};
 }
 return Object.freeze({map,batch});
})(require('./engine.cjs'));
