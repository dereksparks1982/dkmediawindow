/* Existing Library artwork resolver, shared by the real queue and Discover.
 * No new metadata provider or independent cache. Requests are bounded and
 * the native bridge returns only an existing IndexedDB artwork key. */
(function(root,factory){const api=factory(root);if(typeof module==="object"&&module.exports)module.exports=api;else root.DKSharedQueueArtwork=api;})(typeof window!=="undefined"?window:globalThis,function(root){
"use strict";
function create({store,recover,limit=2,maxPending=32}={}){
 const pending=new Map(),waiting=[];let active=0;
 const read=async key=>{try{const art=await store.artwork(key);return art?.blob?.size?art:null;}catch(_){return null;}};
 function pump(){while(active<limit&&waiting.length){const job=waiting.shift();active++;void job.run().then(job.resolve,()=>job.resolve(null)).finally(()=>{active--;pending.delete(job.id);pump();});}}
 async function get(row,{seriesKey=null}={}){
  if(!row?.id||!["movie","tv"].includes(row.kind)||row.missing||row.unavailable||row.userHidden)return null;
  const keys=[seriesKey,row.kind==="movie"?row.id:null].filter(Boolean);
  for(const key of keys){const art=await read(key);if(art)return art;}
  if(pending.has(row.id))return pending.get(row.id);
  if(waiting.length>=maxPending)return null;
  const promise=new Promise(resolve=>waiting.push({id:row.id,resolve,run:async()=>{
    try{const key=await recover(row.id);if(key){const art=await read(key);if(art)return art;}}catch(_){}
    for(const key of [row.id,seriesKey&&"backdrop:"+seriesKey,"backdrop:"+row.id].filter(Boolean)){const art=await read(key);if(art)return art;}return null;
  }}));pending.set(row.id,promise);pump();return promise;
 }
 return {get};
}
let shared=null;
return Object.freeze({create,get:(row,options)=>{if(!root.DKLibraryStore||!root.DKPlayerEpisodeNavigation?.recoverArtwork)return Promise.resolve(null);if(!shared)shared=create({store:root.DKLibraryStore,recover:id=>root.DKPlayerEpisodeNavigation.recoverArtwork(id)});return shared.get(row,options);}});
});
