"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const allowed=new Function("return "+src.match(/const canVMMotion=(.*?);\n/)[1])();
assert(allowed({kind:"menu",highlight:{button:1},still:false},0));
assert(!allowed({kind:"menu",highlight:{button:1},still:true},0));
assert(!allowed({kind:"menu",highlight:null,still:false},0));
assert(!allowed({kind:"title"},0));assert(!allowed({kind:"menu",highlight:{},still:false},120));
console.log("PASS DVD moving-menu progression policy");
