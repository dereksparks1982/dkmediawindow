"use strict";
const assert=require("node:assert/strict"),{watchHover,hoverHeld,canRotate}=require("../live-tile-engine.js");
let now=100;const n={events:{},addEventListener(k,v){this.events[k]=v;},matches(){return false;}};
watchHover(n,()=>now);assert.equal(hoverHeld(n),false);n.events.pointerenter({pointerType:"mouse"});assert.equal(hoverHeld(n),true);
for(const id of ["libraryRadio","libraryLiveTV","next","discover","tabMovies","tabTV"])assert.equal(canRotate(id,true,false,hoverHeld(n)),false);
now=100000;n.events.pointerleave({pointerType:"mouse"});now+=9999;assert.equal(hoverHeld(n),true);n.events.pointerenter({pointerType:"mouse"});now+=100000;assert.equal(hoverHeld(n),true);n.events.pointerleave({pointerType:"mouse"});now+=10000;assert.equal(hoverHeld(n),false);assert.equal(canRotate("libraryRadio",true,false,false),true);assert.equal(canRotate("resume",true,false,false),false);assert.equal(canRotate("showPlayer",true,false,true),true);
console.log("Hover hold, re-entry and ten-second grace passed.");
