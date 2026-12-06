"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),preload=read("desktop/codec-preload.cjs"),player=read("docs/player.js");
for(const src of [host,preload,player])new vm.Script(src);
const {restorationModes,restorationFilters,restorationPlan}=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return {restorationModes,restorationFilters,restorationPlan}")();
const modes=["deflicker","gaussian-blur","native-sharpen","motion-blend","gradient-smooth","native-monochrome","extract-red","extract-green","extract-blue","hold-red","hold-green","hold-blue","vintage-film","analog-vhs"];
for(const mode of modes){for(const src of [host,preload,player])assert(src.includes(JSON.stringify(mode)));const filters=restorationFilters[mode],available=filters.map(f=>f[0]);assert(restorationModes.includes(mode));assert.deepEqual(restorationPlan({hasVideo:true},mode,available).filters,filters.map(f=>f[1]));assert.equal(restorationPlan({hasVideo:true},mode,[]),null);assert.equal(restorationPlan({hasVideo:false},mode,available),null);}
assert.equal(restorationPlan({hasVideo:true},"arbitrary-filter",[]),null);
console.log("PASS native restoration batch policy and source wiring");
