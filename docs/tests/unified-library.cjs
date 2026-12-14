"use strict";
const assert=require("node:assert/strict");
const {mixedTitles}=require("../unified-library.js");
const data=[{"id":"a","kind":"movie","k":"x"},{"id":"b","kind":"movie","k":"x","best":true},{"id":"c","kind":"movie","k":"y"},{"id":"d","kind":"tv","k":"x","missing":true},{"id":"e","kind":"tv","k":"x"},{"id":"f","kind":"tv","k":"z"},{"id":"g","kind":"other","k":"z"}];
const opts={movieKey:r=>r.k,seriesKey:r=>r.k,preferred:g=>[...g].sort((a,b)=>Number(!!b.best)-Number(!!a.best))};
assert.deepEqual(mixedTitles(data,opts).map(r=>r.id),["b","c","e","f"]);
assert.equal(mixedTitles([],opts).length,0);
assert.equal(data.map(r=>r.id).join(""),"abcdefg");
assert.equal(mixedTitles([{id:"a",kind:"movie"},{id:"b",kind:"movie"}],opts).length,2);
assert.equal(mixedTitles([{id:"1",kind:"tv",k:"a"},{id:"2",kind:"tv",k:"a"}],opts)[0].id,"1");
assert.equal(mixedTitles([{id:"1",kind:"tv",k:"a",unavailable:true},{id:"2",kind:"tv",k:"a"}],opts)[0].id,"2");
console.log("6 unified library checks passed");

const {tabTarget}=require("../unified-library.js");
for(const [key,index,count,expected] of [["ArrowRight",0,5,1],["ArrowRight",4,5,0],["ArrowLeft",0,5,4],["ArrowLeft",3,5,2],["Home",3,5,0],["End",0,5,4],["Enter",1,5,null],["ArrowRight",0,1,0],["ArrowLeft",-1,5,null],["End",0,0,null]])assert.equal(tabTarget(key,index,count),expected);
console.log("10 tab navigation checks passed");
