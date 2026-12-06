"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../codec-host.cjs"),"utf8");
const choose=new Function(src.slice(src.indexOf("const modernVideoDecoders="),src.indexOf("let modernDecoderInventory="))+"return modernDecoder")();
const list=" V..... libdavs2 AVS2\n V..... libuavs3d AVS3\n V..... libxevd EVC\n";
assert.equal(choose("avs2",list),"libdavs2");assert.equal(choose("avs3",list),"libuavs3d");assert.equal(choose("evc",list),"libxevd");assert.equal(choose("avs2",""),null);
assert.equal(choose("avs2"," V..... avs2 native\n"+list),"avs2");assert.equal(choose("h264",list),null);
console.log("PASS modern video decoder selection");
