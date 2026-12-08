/* Shared live tile policy, media acquisition, history, artwork and TV preview ownership. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DKLiveTileEngine=api;})(globalThis,function(){
"use strict";
const artwork=Object.freeze({dkNavHome:"windows",tabTV:"tv",dkNavCollections:"collections",tabMovies:"movies",dkNavProfiles:"profiles",dkNavWatch:"favourites",discover:"discover",resume:"resume",next:"next",dkNavLibrary:"library",dkNavStudio:"studio",dkNavRecordings:"dvr",librarySettings:"settings",dkSidebarServer:"server",showPlayer:"player",libraryLiveTV:"livetv",libraryRadio:"radio"});
const rotating=Object.freeze(["tabMovies","tabTV","dkNavWatch","dkNavCollections","discover","resume","next","libraryRadio","dkNavLibrary"]);
const interval=id=>id==="showPlayer"?4000:id==="resume"?90000:60000;
const enabled=(layout,tile)=>layout?.liveTiles!==false&&!!tile&&tile.live!==false;
const artURL=id=>{if(id==="discover")return "./assets/local-utility-art/discover.webp?v=smokedglassHD2";if(id==="libraryLiveTV")return "./assets/local-utility-art/livetv.webp?v=smokedglass1";if(id==="next")return "./assets/local-utility-art/next.webp?v=smokedglass1";if(id==="resume")return "./assets/local-utility-art/resume.webp?v=smokedglass1";if(id==="dkNavHome")return "./icons/dk-media-player-512.png?v=smokedglass1";const name=artwork[id];return name?"./assets/local-utility-art/"+name+".webp"+(name==="studio"?"?v=smallstudio3":(["library","discover"].includes(name)?"?v=neon3":(["dvr","settings","server"].includes(name)?"?v=neon2":"?v=neon1"))):"";};
function remember(h,item,limit=5,key=x=>x.key){h=h||{items:[],index:-1};if(h.index>=0&&key(h.items[h.index])===key(item))h.items[h.index]=item;else{h.items=h.items.slice(0,h.index+1);h.items.push(item);if(h.items.length>limit)h.items.shift();h.index=h.items.length-1;}return h;}
function step(h,dir,valid=()=>true){if(!h)return null;for(let i=h.index+dir;i>=0&&i<h.items.length;i+=dir){if(valid(h.items[i])){h.index=i;return h.items[i];}}return null;}
function canRotate(id,hasFace,blocked,hovered){return !(id==="resume"&&hasFace)&&!blocked&&!(hasFace&&id!=="next"&&id!=="showPlayer"&&hovered);}
function dueAt(id,item,now=Date.now()){return now+(!item||item.cached?1500:interval(id));}
async function acquireFace({getMedia,id,faces,previous,direction=1,valid,available}){const item=await getMedia(id,[...faces.entries()].filter(([k])=>k!==id).map(([,v])=>v?.key).filter(Boolean),previous,direction);if(!valid())return {stale:true};return {item:item?.selection&&available(item,id)!==false?item:null};}
let lease=null,queue=Promise.resolve();
function serial(task){const result=queue.then(task,task);queue=result.catch(()=>{});return result;}
function acquireTV(owner,bridge,row,valid){return serial(async()=>{if(!valid())return null;if(lease){await lease.bridge.metroTVPreview("stop").catch(()=>{});lease=null;}if(!valid())return null;const grant=await bridge.metroTVPreview("start",row);if(!valid()){await bridge.metroTVPreview("stop").catch(()=>{});return null;}lease={owner,bridge};return grant;});}
function releaseTV(owner){return serial(async()=>{if(lease?.owner!==owner)return;const old=lease;lease=null;await old.bridge.metroTVPreview("stop").catch(()=>{});});}
return Object.freeze({artwork,rotating,interval,enabled,artURL,remember,step,canRotate,dueAt,acquireFace,acquireTV,releaseTV});
});