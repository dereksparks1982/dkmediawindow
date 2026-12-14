"use strict";
const assert=require("node:assert/strict");
const {previewHit,previewControlSelector:s}=require("../metro-media-preview.js");
const t={contains:x=>x?.inside===true},body={inside:true,closest:()=>null},arrow={inside:true,closest:()=>({})},outside={inside:false,closest:()=>null};
assert.equal(previewHit(t,body,s),true);assert.equal(previewHit(t,arrow,s),false);assert.equal(previewHit(t,outside,s),false);assert.equal(previewHit(t,null,s),false);assert.equal(previewHit(null,body,s),false);assert.equal(previewHit(t,{inside:true},s),true);
console.log("6 preview hit checks passed");
