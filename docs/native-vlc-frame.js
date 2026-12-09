/* Bounded LibVLC memory-frame presenter. No independent media clock.
 * WebGL swizzles BGRX on the GPU; Canvas2D remains the software fallback.
 * Neither path is zero-copy: the private worker still publishes CPU frames.
 */
(function(root){
"use strict";
function dimensions(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const scale=Math.min(1,960/width,540/height),w=Math.max(16,Math.floor(width*scale/8)*8),h=Math.max(16,Math.round(height*scale));
 return {width:w,height:h,aspect:width/height};
}
function validate(frame,width,height){
 return !!frame&&frame.width===width&&frame.height===height&&frame.format==="BGRX"&&
  frame.pixels instanceof Uint8Array&&frame.pixels.length===width*height*4&&
  typeof frame.sequence==="string"&&/^[0-9]{1,20}$/.test(frame.sequence);
}
function unpack(frame,out,width,height){
 if(!validate(frame,width,height)||out.length!==width*height*4)return false;
 const src=frame.pixels;
 for(let i=0;i<src.length;i+=4){out[i]=src[i+2];out[i+1]=src[i+1];out[i+2]=src[i];out[i+3]=255;}
 return true;
}
function sequenceOf(frame,width,height,last){
 if(!validate(frame,width,height))throw Error("Invalid native video frame");
 const next=BigInt(frame.sequence);
 return next>last&&next%2n===0n?next:null;
}
function software(canvas,width,height){
 const ctx=canvas.getContext("2d",{alpha:false});
 if(!ctx)throw Error("Native canvas unavailable");
 const image=ctx.createImageData(width,height);
 return {draw(frame){if(!unpack(frame,image.data,width,height))throw Error("Invalid native video frame");ctx.putImageData(image,0,0);},close(){}};
}
function accelerated(canvas,width,height){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 let vertex=null,fragment=null,program=null,buffer=null,texture=null,closed=false;
 function close(){
  if(closed)return;closed=true;
  if(texture)gl.deleteTexture(texture);
  if(buffer)gl.deleteBuffer(buffer);
  if(program)gl.deleteProgram(program);
  if(vertex)gl.deleteShader(vertex);
  if(fragment)gl.deleteShader(fragment);
 }
 function shader(type,source){
  const obj=gl.createShader(type);
  if(!obj)throw Error("Native GPU shader unavailable");
  gl.shaderSource(obj,source);gl.compileShader(obj);
  if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS)){gl.deleteShader(obj);throw Error("Native GPU shader compilation failed");}
  return obj;
 }
 try{
  vertex=shader(gl.VERTEX_SHADER,"attribute vec2 p; varying vec2 uv; void main(){gl_Position=vec4(p,0.,1.);uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);}");
  fragment=shader(gl.FRAGMENT_SHADER,"precision mediump float; varying vec2 uv; uniform sampler2D video; void main(){vec4 bgrx=texture2D(video,uv);gl_FragColor=vec4(bgrx.bgr,1.);}");
  program=gl.createProgram();if(!program)throw Error("Native GPU programme unavailable");
  gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Native GPU programme link failed");
  gl.useProgram(program);
  buffer=gl.createBuffer();texture=gl.createTexture();
  if(!buffer||!texture)throw Error("Native GPU buffer unavailable");
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,"p");
  const sampler=gl.getUniformLocation(program,"video");
  if(position<0||sampler===null)throw Error("Native GPU inputs unavailable");
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(sampler,0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.viewport(0,0,width,height);
  if(gl.getError()!==gl.NO_ERROR)throw Error("Native GPU texture unavailable");
  return {draw(frame){
   if(closed||gl.isContextLost())throw Error("Native GPU context lost");
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,frame.pixels);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error("Native GPU frame upload failed");
  },close};
 }catch(error){close();throw error;}
}
function present(canvas,bridge,id,size,onError){
 const {width,height,aspect}=size;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>960||height>540||!Number.isFinite(aspect)||aspect<=0)throw Error("Invalid native presentation size");
 canvas.width=width;canvas.height=height;
 canvas.style.cssText="display:block;width:100%;height:100%;object-fit:contain;aspect-ratio:"+aspect+";background:#000;pointer-events:none";
 let stopped=false,handle=0,busy=false,last=-Infinity,sequence=0n,renderer=null,gpu=false;
 function fallback(replace){
  if(renderer)renderer.close();
  // A canvas that acquired WebGL cannot subsequently acquire a 2D context.
  // Replace only the preview canvas, preserving dimensions and accessibility.
  if(replace){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;}
  renderer=software(canvas,width,height);gpu=false;
 }
 try{renderer=accelerated(canvas,width,height);if(renderer)gpu=true;else fallback(false);}
 catch(_){fallback(true);}
 function stop(){
  if(stopped)return;
  stopped=true;cancelAnimationFrame(handle);
  if(renderer){renderer.close();renderer=null;}
 }
 async function tick(now){
  if(stopped)return;
  handle=requestAnimationFrame(tick);
  if(document.hidden||busy||now-last<30)return;
  busy=true;last=now;
  try{
   const frame=await bridge.continuousMemoryFrame(id);
   if(stopped||!frame)return;
   const next=sequenceOf(frame,width,height,sequence);
   if(next===null)return;
   try{renderer.draw(frame);}catch(error){if(!gpu)throw error;fallback(true);renderer.draw(frame);}
   sequence=next;
  }catch(error){if(!stopped){stop();onError(error);}}
  finally{busy=false;}
 }
 handle=requestAnimationFrame(tick);
 return {stop,hasFrame:()=>sequence>0n};
}
const api={dimensions,unpack,validate,sequenceOf,present};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKNativeVLCFrame=api;
})(typeof window!=="undefined"?window:globalThis);
