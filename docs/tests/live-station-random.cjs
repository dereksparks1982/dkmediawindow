"use strict";
const assert=require("node:assert/strict"),{randomIndex,pickStation}=require("../live-tv-sources.js");
let samples=[4294967295,5],calls=0;assert.equal(randomIndex(3,a=>{a[0]=samples[calls++];}),2);assert.equal(calls,2);
const rows=[{id:"a"},{id:"b"},{id:"b"},{id:"c"}],key=r=>r.id;
for(let i=0;i<3;i++)assert.equal(pickStation(rows,key,"",a=>{a[0]=i;}).id,["a","b","c"][i]);
for(let i=0;i<2;i++)assert.equal(pickStation(rows,key,"b",a=>{a[0]=i;}).id,["a","c"][i]);
assert.equal(pickStation([{id:"a"}],key,"a").id,"a");assert.equal(pickStation([],key),null);
console.log("Shared uniform station selection: rejection, deduplication and immediate repeat exclusion passed.");
