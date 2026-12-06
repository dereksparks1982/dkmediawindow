"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const code=src.slice(src.indexOf("  function seamlessClockPlan("),src.indexOf("  const startSeamlessHandoff="));
const plan=new Function(code+"\nreturn seamlessClockPlan")();
for(const c of [[0,0,100,0,[[0,100]],"switch"],[2,2.04,100,0,[[0,100]],"switch"],[2,0,100,0,[[0,100]],"seek"],[2,0,100,1,[[3,100]],"wait"],[2,0,100,3,[[0,100]],"fallback"],[99.98,98,100,0,[[0,100]],"fallback"],[-1,0,100,0,[[0,100]],"wait"],[2,0,100,0,[],"wait"],[2,0,100,2,[[0,100]],"seek"]])assert.equal(plan(...c.slice(0,5)).action,c[5]);
assert.equal(plan(2,0,100,0,[[0,100]]).position,2);
console.log("Continuous audio: nine clock-plan fixtures passed");
