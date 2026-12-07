"use strict";
const assert=require("node:assert/strict"),api=require("../experimental.js");
const tiles=[{"id":"a"},{"id":"b"},{"id":"c"},{"id":"locked","locked":true}],pos=new Map([["a",{"x":0,"y":0,"w":2,"h":2}],["b",{"x":2,"y":0,"w":2,"h":2}],["c",{"x":0,"y":4,"w":2,"h":2}],["locked",{"x":4,"y":0,"w":2,"h":2}]]);
const menu=api.resizePlan(tiles,pos,"a",4,2,6,12,12),drag=api.resizeFromDrag(pos.get("a"),100,0,50,50,12,12);
assert.deepEqual(drag,{w:4,h:2});assert.deepEqual(menu.positions,api.resizePlan(tiles,pos,"a",drag.w,drag.h,6,12,12).positions);assert.deepEqual(menu.positions.get("c"),pos.get("c"));assert.deepEqual(menu.positions.get("locked"),pos.get("locked"));assert.equal(api.resizePlan(tiles,pos,"a",6,2,6,12,12),null);
assert.deepEqual(api.normalize({groups:[{id:"media",name:"Media Centre",tiles:[{"id":"dkNavWatch","size":"medium","x":4,"y":2,"color":"#7935b8","live":true},{"id":"favoritesAll","x":0,"y":4,"size":"medium"}]}]}).groups[0].tiles.map(t=>[t.id,t.x,t.y]),[["dkNavWatch",4,2]]);
console.log("PASS shared resize plan, snap, protected tiles and duplicate cleanup");
