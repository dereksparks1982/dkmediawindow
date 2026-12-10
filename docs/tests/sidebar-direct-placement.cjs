"use strict";
const assert=require("node:assert/strict");
const {sidebarCellPlan,sidebarResizePlan,sidebarDropCell}=require("../metro-sidebar.js");
const tiles=[{id:"a"},{id:"b"},{id:"c"},{id:"lock",locked:true}];
const p=new Map([["a",{x:0,y:0,w:2,h:2}],["b",{x:0,y:4,w:2,h:2}],["c",{x:0,y:8,w:2,h:2}],["lock",{x:2,y:8,w:2,h:2}]]);
const beside=sidebarCellPlan(tiles,p,"b",{x:2,y:0,w:2,h:2},4);
assert.deepEqual(beside.positions.get("b"),{x:2,y:0,w:2,h:2});
for(const id of ["a","c","lock"])assert.deepEqual(beside.positions.get(id),p.get(id));
const resize=sidebarResizePlan(tiles,beside.positions,"b",4,3,4);
assert.deepEqual(resize.positions.get("b"),{x:2,y:0,w:2,h:3});
const grow=sidebarResizePlan(tiles,beside.positions,"a",4,2,4);
assert.equal(grow.positions.get("a").x,0);
assert.deepEqual(grow.positions.get("lock"),p.get("lock"));
assert.equal(sidebarCellPlan(tiles,p,"b",{x:2,y:8,w:2,h:2},4),null);
assert.deepEqual(sidebarDropCell(p.get("a"),{x:145,y:30},{left:30,top:10},1,50,50,{x:15,y:20}),{x:2,y:0,w:2,h:2});
for(const plan of [beside,resize,grow]){
 const values=[...plan.positions.values()];
 for(let i=0;i<values.length;i++)for(let j=i+1;j<values.length;j++){
 const a=values[i],b=values[j];assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y));
 }
}
console.log("Direct sidebar cell placement, anchored resize, locked tiles and collision checks passed.");
