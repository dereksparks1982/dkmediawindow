"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js"),worker=read("docs/continuous-disc-vlc.py");
new vm.Script(host);new vm.Script(player);
const a=host.indexOf("function opticalDeviceId("),b=host.indexOf("function frameRate(",a);
const sender={},session={owner:sender,id:"disc",source:"test"};
const control=new Function("continuousDisc","onlyWindow","verifyDVD","discRPC","opticalPictureValue",host.slice(a,b)+"return continuousDiscControl")(session,()=>true,()=>{},async(_s,cmd)=>cmd,()=>false);
(async()=>{
 assert.deepEqual(await control({sender},"disc","equalizer-presets",null),{action:"equalizer-presets"});
 for(const value of [-1,0,63])assert.deepEqual(await control({sender},"disc","equalizer",value),{action:"equalizer",value});
 for(const value of [-2,64,0.5,"1",null,true])await assert.rejects(control({sender},"disc","equalizer",value));
 assert(worker.includes("vlc.libvlc_audio_equalizer_release(eq)"));
 assert(worker.includes("player.set_equalizer(None)"));
 assert(player.includes('discRequest("equalizer",Number(discEQ.value))'));
 console.log("PASS native optical equalizer source and host validation");
})().catch(error=>{console.error(error);process.exitCode=1;});
