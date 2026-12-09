/* Bounded LibVLC memory-frame presenter. No independent media clock. */
(function(root){
"use strict";
function dimensions(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const scale=Math.min(1,960/width,540/height),w=Math.max(16,Math.floor(width*scale/8)*8),h=Math.max(16,Math.round(height*scale));
 return {width:w,height:h,aspect:width/height};
}
function unpack(frame,out,width,height){
 if(!frame||frame.width!==width||frame.height!==height||frame.format!=="BGRX"||!(frame.pixels instanceof Uint8Array)||frame.pixels.length!==out.length||out.length!==width*height*4||typeof frame.sequence!=="string"||!/^[0-9]{1,20}$/.test(frame.sequence))return false;
 const src=frame.pixels;
 for(let i=0;i<src.length;i+=4){out[i]=src[i+2];out[i+1]=src[i+1];out[i+2]=src[i];out[i+3]=255;}
 return true;
}
function present(canvas,bridge,id,size,onError){
 const {width,height,aspect}=size,ctx=canvas.getContext("2d",{alpha:false});
 if(!ctx)throw Error("Native canvas unavailable");
 canvas.width=width;canvas.height=height;
 canvas.style.cssText="display:block;width:100%;height:100%;object-fit:contain;aspect-ratio:"+aspect+";background:#000;pointer-events:none";
 const image=ctx.createImageData(width,height);
 let stopped=false,handle=0,busy=false,last=-Infinity,sequence=0n;
 function stop(){stopped=true;cancelAnimationFrame(handle);}
 async function tick(now){
  if(stopped)return;
  handle=requestAnimationFrame(tick);
  if(document.hidden||busy||now-last<30)return;
  busy=true;last=now;
  try{
   const frame=await bridge.continuousMemoryFrame(id);
   if(stopped||!frame)return;
   if(!unpack(frame,image.data,width,height))throw Error("Invalid native video frame");
   const next=BigInt(frame.sequence);
   if(next<=sequence||next%2n)return;
   sequence=next;ctx.putImageData(image,0,0);
  }catch(error){if(!stopped){stop();onError(error);}}
  finally{busy=false;}
 }
 handle=requestAnimationFrame(tick);
 return {stop,hasFrame:()=>sequence>0n};
}
const api={dimensions,unpack,present};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKNativeVLCFrame=api;
})(typeof window!=="undefined"?window:globalThis);
