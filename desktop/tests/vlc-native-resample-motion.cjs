"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const a=host.indexOf("const graphs=Object.freeze("),b=host.indexOf(";",a);
const graphs=new Function(host.slice(a,b)+";return graphs")();
for(const [id,graph] of Object.entries({"fast-resample":"aresample=48000:resampler=swr:filter_size=0:phase_shift=0:linear_interp=0","bandlimited-44100":"aresample=44100:resampler=swr:filter_size=64:phase_shift=10:cutoff=0.95","bandlimited-96000":"aresample=96000:resampler=swr:filter_size=64:phase_shift=10:cutoff=0.95","stereo-wide":"aformat=channel_layouts=stereo,stereowiden=delay=20:feedback=0.25:crossfeed=0.3:drymix=0.8"})){assert.equal(graphs[id],graph);assert(player.includes(JSON.stringify(id)));}
const plan=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return restorationPlan")();
assert.deepEqual(plan({hasVideo:true},"motion-vectors",["mestimate","codecview"]).filters,["mestimate=method=epzs:mb_size=16:search_param=7","codecview=mv=pf+bf+bb"]);
assert.equal(plan({hasVideo:true},"motion-vectors",["mestimate"]),null);
assert(player.includes('"motion-vectors"'));
console.log("PASS native resampling, stereo and motion plans");
