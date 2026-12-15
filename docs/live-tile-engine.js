/* Shared live tile policy, media acquisition, history, artwork and TV preview ownership. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DKLiveTileEngine=api;})(globalThis,function(){
"use strict";
const artwork=Object.freeze({dkNavHome:"windows",tabTV:"tv",dkNavCollections:"collections",tabMovies:"movies",dkNavProfiles:"profiles",dkNavWatch:"favourites",discover:"discover",resume:"resume",next:"next",dkNavLibrary:"library",dkNavStudio:"studio",dkNavRecordings:"dvr",librarySettings:"settings",dkSidebarServer:"server",showPlayer:"player",libraryLiveTV:"livetv",libraryRadio:"radio"});
const rotating=Object.freeze(["tabMovies","tabTV","dkNavWatch","dkNavCollections","discover","resume","next","libraryRadio","dkNavLibrary"]);
const interval=id=>id==="showPlayer"?4000:id==="resume"?90000:60000;
const enabled=(layout,tile)=>layout?.liveTiles!==false&&!!tile&&tile.live!==false;
const artURL=id=>{if(id==="librarySettings")return "./assets/local-utility-art/settings.webp?v=smokedglassHD1";if(id==="dkSidebarServer")return "./assets/local-utility-art/server.webp?v=smokedglassHD1";if(id==="dkNavRecordings")return "./assets/local-utility-art/dvr.webp?v=smokedglassHD1";if(id==="dkNavProfiles")return "./assets/local-utility-art/profiles.webp?v=smokedglassHD1";if(id==="libraryRadio")return "./assets/local-utility-art/radio.webp?v=smokedglassHD1";if(id==="dkNavStudio")return "./assets/local-utility-art/studio.webp?v=smokedglassHD1";if(id==="tabMovies")return "./assets/local-utility-art/movies.webp?v=smokedglassHD1";if(id==="tabTV")return "./assets/local-utility-art/tv.webp?v=smokedglassHD1";if(id==="showPlayer")return "./assets/local-utility-art/player.webp?v=smokedglassHD1";if(id==="dkNavLibrary")return "./assets/local-utility-art/library.webp?v=smokedglassHD1";if(id==="dkNavCollections")return "./assets/local-utility-art/collections.webp?v=smokedglassHD1";if(id==="dkNavWatch")return "./assets/local-utility-art/favourites.webp?v=smokedglassHD1";if(id==="discover")return "./assets/local-utility-art/discover.webp?v=smokedglassHD2";if(id==="libraryLiveTV")return "./assets/local-utility-art/livetv.webp?v=smokedglass1";if(id==="next")return "./assets/local-utility-art/next.webp?v=smokedglass1";if(id==="resume")return "./assets/local-utility-art/resume.webp?v=smokedglass1";if(id==="dkNavHome")return "./icons/dk-media-player-512.png?v=flat-threepane-v1";const name=artwork[id];return name?"./assets/local-utility-art/"+name+".webp"+(name==="studio"?"?v=smallstudio3":(["library","discover"].includes(name)?"?v=neon3":(["dvr","settings","server"].includes(name)?"?v=neon2":"?v=neon1"))):"";};
function remember(h,item,limit=5,key=x=>x.key){h=h||{items:[],index:-1};if(h.index>=0&&key(h.items[h.index])===key(item))h.items[h.index]=item;else{h.items=h.items.slice(0,h.index+1);h.items.push(item);if(h.items.length>limit)h.items.shift();h.index=h.items.length-1;}return h;}
function step(h,dir,valid=()=>true){if(!h)return null;for(let i=h.index+dir;i>=0&&i<h.items.length;i+=dir){if(valid(h.items[i])){h.index=i;return h.items[i];}}return null;}
const hoverStates=new WeakMap(),HOVER_GRACE_MS=10000;
function watchHover(node,now=()=>Date.now()){
 if(!node||hoverStates.has(node))return;
 const s={hovered:false,until:0,now};hoverStates.set(node,s);
 node.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch")s.hovered=true;});
 const leave=e=>{if(e.pointerType!=="touch"){s.hovered=false;s.until=now()+HOVER_GRACE_MS;}};
 node.addEventListener("pointerleave",leave);node.addEventListener("pointercancel",leave);
}
function hoverHeld(node){const s=node&&hoverStates.get(node);return !!(s&&(s.hovered||s.now()<s.until)||node?.matches?.(":hover"));}
function canRotate(id,hasFace,blocked,held){return !(id==="resume"&&hasFace)&&!blocked&&!(hasFace&&id!=="showPlayer"&&held);}
function dueAt(id,item,now=Date.now()){return now+(!item||item.cached?1500:!item.blob&&id!=="showPlayer"?10000:interval(id));}
function hasArtwork(item){return item?.blob instanceof Blob&&item.blob.size>0&&!item.selection?.fallbackArtwork;}
async function usableArtwork(blob){if(!(blob instanceof Blob)||!blob.size)return false;if(typeof Image!=="function")return true;const url=URL.createObjectURL(blob),image=new Image();let timer;try{image.src=url;await Promise.race([image.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Artwork timed out")),3000);})]);return image.naturalWidth>0&&image.naturalHeight>0;}catch(_){return false;}finally{clearTimeout(timer);URL.revokeObjectURL(url);}}
async function acquireFace({getMedia,id,faces,previous,direction=1,valid,available}){const item=await getMedia(id,[...faces.entries()].filter(([k])=>k!==id).map(([,v])=>v?.key).filter(Boolean),previous,direction);if(!valid())return {stale:true};let result=item?.selection&&available(item,id)!==false?item:null;if(result?.blob&&!await usableArtwork(result.blob))result={...result,blob:null};if(!valid())return {stale:true};const old=faces.get(id);if(!result&&["tabMovies","tabTV","dkNavWatch","dkNavCollections","discover","libraryRadio","dkNavLibrary"].includes(id)&&hasArtwork(old)&&available(old,id)!==false)return {item:old};return {item:result};}
// Give optional source discovery and artwork a bounded foreground wait.
function bounded(promise,ms,fallback){
 let timer;return Promise.race([Promise.resolve(promise).catch(()=>fallback),new Promise(resolve=>{timer=setTimeout(()=>resolve(fallback),ms);})]).finally(()=>clearTimeout(timer));
}
let lease=null,queue=Promise.resolve();
function serial(task){const result=queue.then(task,task);queue=result.catch(()=>{});return result;}
function acquireTV(owner,bridge,row,valid){return serial(async()=>{if(!valid())return null;if(lease){await lease.bridge.metroTVPreview("stop").catch(()=>{});lease=null;}if(!valid())return null;const grant=await bridge.metroTVPreview("start",row);if(!valid()){await bridge.metroTVPreview("stop").catch(()=>{});return null;}if(!grant?.src){await bridge.metroTVPreview("stop").catch(()=>{});return null;}lease={owner,bridge};return grant;});}
function releaseTV(owner){return serial(async()=>{if(lease?.owner!==owner)return;const old=lease;lease=null;await old.bridge.metroTVPreview("stop").catch(()=>{});});}
return Object.freeze({artwork,rotating,interval,enabled,artURL,remember,step,watchHover,hoverHeld,HOVER_GRACE_MS,canRotate,dueAt,hasArtwork,usableArtwork,acquireFace,bounded,acquireTV,releaseTV});
});