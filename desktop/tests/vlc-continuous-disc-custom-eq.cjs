"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js"),worker=read("docs/continuous-disc-vlc.py");
new vm.Script(host);new vm.Script(player);
const a=host.indexOf("function opticalEqualizerValue("),b=host.indexOf("function frameRate(",a);
const sender={},session={owner:sender,id:"disc",source:"test"};
const control=new Function("continuousDisc","onlyWindow","verifyDVD","discRPC","opticalPictureValue",host.slice(a,b)+"return continuousDiscControl")(session,()=>true,()=>{},async(_s,cmd)=>cmd,()=>false);
(async()=>{
 const value={preamp:-3,bands:[0,2,-4,20,-20]};
 assert.deepEqual(await control({sender},"disc","equalizer-custom",value),{action:"equalizer-custom",value});
 for(const invalid of [null,{preamp:21,bands:[0]},{preamp:0,bands:[]},{preamp:0,bands:[NaN]},{preamp:0,bands:[true]},{preamp:0,bands:Array(33).fill(0)}])await assert.rejects(control({sender},"disc","equalizer-custom",invalid));
 assert(worker.includes("len(bands) != len(frequencies)"));
 assert(worker.includes("vlc.libvlc_audio_equalizer_set_preamp"));
 assert(worker.includes("vlc.libvlc_audio_equalizer_set_amp_at_index"));
 assert(player.includes('discRequest("equalizer-custom",{preamp,bands})'));
 console.log("PASS native optical custom equalizer validation");
})().catch(error=>{console.error(error);process.exitCode=1;});
