"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const plan=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return restorationPlan")();
for(const [id,filters] of Object.entries({"blue-key-matte":[["format","format=yuva444p"],["chromakey","chromakey=0x0000ff:0.15:0.08"],["alphaextract","alphaextract"],["format","format=yuv420p"]],"green-key-matte":[["format","format=yuva444p"],["chromakey","chromakey=0x00ff00:0.15:0.08"],["alphaextract","alphaextract"],["format","format=yuv420p"]],"clone-grid":[["geq","geq=lum='lum(mod(X*2,W),mod(Y*2,H))':cb='cb(mod(X*2,W),mod(Y*2,H))':cr='cr(mod(X*2,W),mod(Y*2,H))'"]],"clone-side":[["geq","geq=lum='lum(mod(X*2,W),Y)':cb='cb(mod(X*2,W),Y)':cr='cr(mod(X*2,W),Y)'"]]})){
 const available=[...new Set(filters.map(([name])=>name))];
 assert.deepEqual(plan({hasVideo:true},id,available).filters,filters.map(([,graph])=>graph));
 assert.equal(plan({hasVideo:true},id,available.slice(1)),null);
 assert.equal(plan({hasVideo:false},id,available),null);
 assert(player.includes(JSON.stringify(id)));
}
console.log("PASS key matte and clone filter plans");
