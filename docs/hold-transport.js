/* Pure helpers for pointer hold transport. No DOM or persisted playback state. */
(function(root){
"use strict";
function normalize(raw){return {enabled:raw?.enabled!==false,speed:[1.5,2,3].includes(raw?.speed)?raw.speed:2};}
function direction(x,left,width){return Number.isFinite(x)&&Number.isFinite(left)&&Number.isFinite(width)&&width>0&&x>=left&&x<=left+width?(x<left+width/2?-1:1):0;}
function target(start,elapsed,speed,dir,duration){if(![start,elapsed,speed,duration].every(Number.isFinite)||duration<=0||elapsed<0||speed<=0||![1,-1].includes(dir))return null;return Math.max(0,Math.min(Math.max(0,duration-.05),start+elapsed*speed*dir));}
function moved(x,y,startX,startY){return Math.hypot(x-startX,y-startY)>12;}
const api={normalize,direction,target,moved};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKHoldTransport=api;
})(typeof globalThis==="object"?globalThis:this);
