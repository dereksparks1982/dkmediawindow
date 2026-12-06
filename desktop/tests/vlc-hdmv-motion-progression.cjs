"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const allowed=new Function("return "+src.match(/const canBDMotion=(.*?);\n/)[1])();
const r={kind:"bd-preview",menuVisible:true,still:false,playlist:0};
assert(allowed(r,0));assert(!allowed({...r,still:true},0));assert(allowed({...r,menuVisible:false},0));assert(allowed(r,0,0));assert(!allowed(r,0,1));assert(!allowed({...r,playlist:-1},0));assert(!allowed({...r,playlist:100000},0));assert(!allowed({...r,playlist:null},0));assert(!allowed(r,120));
console.log("PASS HDMV moving-menu progression policy");
