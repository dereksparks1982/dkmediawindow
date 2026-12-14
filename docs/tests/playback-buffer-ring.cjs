"use strict";
const assert=require("node:assert/strict");
const {bufferPercent:p,bufferGoal:g,bufferVisible:v}=require("../playback-buffer-ring.js");
assert.equal(p(1.44,2,2),72);assert.equal(p(0,2,1),0);assert.equal(p(2,2,3),99);assert.equal(p(2,2,2),null);assert.equal(p(1,2,0),null);assert.equal(p(NaN,2,2),null);assert.equal(p(1,0,2),null);assert.equal(p(-1,2,2),null);
assert.equal(g(5,1),5);assert.equal(g(null,100),2);assert.equal(g(null,.5),.5);assert.equal(g(null,Infinity),null);assert.equal(g(null,0),null);
assert.equal(v({item:true,paused:true}),false);assert.equal(v({item:true,paused:true,preparing:true}),true);assert.equal(v({item:true,paused:true,gated:true}),true);assert.equal(v({item:true,audio:true}),false);assert.equal(v({item:true,stopped:true}),false);assert.equal(v({item:true,ended:true}),false);assert.equal(v({item:true,empty:true}),false);assert.equal(v({item:true,paused:false}),true);
console.log("21 buffer ring helper checks passed");
