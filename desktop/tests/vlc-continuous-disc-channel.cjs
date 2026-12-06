"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js"),worker=read("docs/continuous-disc-vlc.py");
new vm.Script(host);new vm.Script(player);
const start=host.indexOf("async function continuousDiscControl("),end=host.indexOf("function frameRate(",start);
assert(start>=0&&end>start);
const sender={},session={owner:sender,id:"disc",source:"test"};
const control=new Function("continuousDisc","onlyWindow","verifyDVD","discRPC","opticalPictureValue",host.slice(start,end)+"return continuousDiscControl")(session,()=>true,()=>{},async(_s,cmd)=>cmd,()=>false);
(async()=>{
 for(const value of [1,2,3,4,5])assert.deepEqual(await control({sender},"disc","audio-channel",value),{action:"audio-channel",value});
 for(const value of [0,-1,6,"1",true,null])await assert.rejects(control({sender},"disc","audio-channel",value));
 assert.equal(await control({sender:{}},"disc","audio-channel",1),null);
 assert(worker.includes("player.audio_get_channel()"));
 assert(worker.includes("player.audio_set_channel(value) != 0"));
 assert(worker.includes('"audioChannel": disc_audio_channel(player)'));
 assert(player.includes('discRequest("audio-channel",Number(discAudioChannel.value))'));
 console.log("PASS optical channel mode source and host validation");
})().catch(error=>{console.error(error);process.exitCode=1;});
