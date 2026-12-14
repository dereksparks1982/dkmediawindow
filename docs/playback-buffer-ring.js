/* Standalone picture overlay; no playback, network or decoder mutations. */
(function(root){
"use strict";
function bufferPercent(ahead,goal,ready){if(!Number.isFinite(ahead)||ahead<0||!Number.isFinite(goal)||goal<=0||ready<1)return null;if(ahead>=goal&&ready<3)return null;return Math.min(99,Math.floor(ahead/goal*100));}
function bufferGoal(gate,remaining){if(Number.isFinite(gate)&&gate>0)return gate;if(Number.isFinite(remaining)&&remaining>0)return Math.min(2,remaining);return null;}
function bufferVisible(snapshot){return !!(snapshot.item&&!snapshot.audio&&!snapshot.stopped&&!snapshot.ended&&!snapshot.empty&&(!snapshot.paused||snapshot.preparing||snapshot.gated));}
function attach({media,ring,readState}){
 if(!media||!ring)return null;
 const arc=ring.querySelector(".dk-buffer-progress"),number=ring.querySelector(".dk-buffer-number");
 let session=null,interval=null;
 const clear=()=>{session=null;clearInterval(interval);interval=null;ring.hidden=true;ring.classList.remove("dk-buffer-unknown");number.textContent="";ring.removeAttribute("aria-valuenow");};
 function update(){
  if(!session)return;
  const s=readState();
  if(s.item!==session.item||s.epoch!==session.epoch||!bufferVisible({...s,preparing:session.preparing})){clear();return;}
  if(performance.now()-session.started<180)return;
  const p=bufferPercent(s.ahead,bufferGoal(s.gateTarget,s.remaining),s.ready);
  ring.hidden=false;ring.classList.toggle("dk-buffer-unknown",p===null);
  if(p===null){number.textContent="";ring.removeAttribute("aria-valuenow");arc.style.strokeDasharray="25 100";}
  else{number.textContent=p+"%";ring.setAttribute("aria-valuenow",String(p));arc.style.strokeDasharray=p+" 100";}
 }
 function begin(preparing=false){
  const s=readState();if(!bufferVisible({...s,preparing}))return;
  if(session&&session.item===s.item&&session.epoch===s.epoch){session.preparing=session.preparing||preparing;update();return;}
  clear();session={item:s.item,epoch:s.epoch,started:performance.now(),preparing};interval=setInterval(update,120);update();
 }
 media.addEventListener("play",()=>{begin(false);if(session)session.preparing=false;});
 media.addEventListener("waiting",()=>{if(!media.paused)begin(false);});
 media.addEventListener("stalled",()=>{if(!media.paused&&media.readyState<3)begin(false);});
 media.addEventListener("seeking",()=>{if(!media.paused&&media.readyState<3)begin(false);});
 media.addEventListener("playing",()=>{if(readState().gated)begin(true);else clear();});
 media.addEventListener("pause",()=>{if(media.paused&&!session?.preparing&&!readState().gated)clear();});
 for(const event of ["progress","loadeddata","canplay","durationchange"])media.addEventListener(event,update);
 for(const event of ["ended","error","abort"])media.addEventListener(event,()=>{if(!session?.preparing||event!=="abort")clear();});
 media.addEventListener("emptied",()=>{if(!session?.preparing)clear();});
 window.addEventListener("pagehide",clear);
 return {begin,clear};
}
const api={bufferPercent,bufferGoal,bufferVisible,attach};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKPlaybackBufferRing=api;
})(typeof globalThis==="object"?globalThis:this);
