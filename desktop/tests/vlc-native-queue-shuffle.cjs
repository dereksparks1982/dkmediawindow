"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
new vm.Script(host);new vm.Script(player);
const start=host.indexOf("function queueSnapshotStable("),end=host.indexOf("async function digitalAudioDiagnostics()",start);
const owner={},nativeQueue={owner,id:"q",ready:true,size:3},calls=[];
let order=[0,1,2],pos=1,bad=false,loseAck=false;
const control=new Function("nativeQueue","onlyWindow","queueRPC","queueGet",host.slice(start,end)+"return nativeQueueControl")(nativeQueue,()=>true,async(_s,cmd)=>{
 calls.push(cmd);const current=order[pos];
 if(cmd[0]==="playlist-shuffle"){order=[2,0,1];pos=order.indexOf(current);if(loseAck){loseAck=false;throw Error("lost acknowledgement");}}
 if(cmd[0]==="playlist-unshuffle"){order=[0,1,2];pos=order.indexOf(current);}
 if(cmd[0]==="set_property"&&cmd[1]==="playlist-pos")pos=cmd[2];
},async(_s,key)=>key==="playlist"?order.map(i=>({filename:bad?"/invalid":"/proc/self/fd/"+(i+4)})):key==="playlist-pos"?pos:null);
(async()=>{
 const e={sender:owner};
 const shuffled=await control(e,"q","shuffle",true);assert.deepEqual(shuffled.order,[2,0,1]);assert.equal(shuffled.index,1);
 await control(e,"q","shuffle",true);assert.equal(calls.filter(c=>c[0]==="playlist-shuffle").length,1);
 assert.equal((await control(e,"q","select",2)).index,2);assert.deepEqual(calls.at(-1),["set_property","playlist-pos",0]);
 bad=true;await assert.rejects(control(e,"q","select",0));assert.equal((await control(e,"q","status")).index,null);bad=false;
 assert.deepEqual((await control(e,"q","shuffle",false)).order,[0,1,2]);
 bad=true;await assert.rejects(control(e,"q","select",0));assert.equal((await control(e,"q","status")).index,null);bad=false;
 loseAck=true;await assert.rejects(control(e,"q","shuffle",true));const uncertain=await control(e,"q","status");assert.equal(uncertain.shuffleUncertain,true);assert.equal(uncertain.orderUncertain,true);assert.deepEqual(uncertain.order,[2,0,1]);const restored=await control(e,"q","shuffle",false);assert.equal(restored.shuffleUncertain,false);assert.deepEqual(restored.order,[0,1,2]);
 await control(e,"q","jump",-10);assert.deepEqual(calls.at(-1),["seek",-10,"relative+exact"]);await assert.rejects(control(e,"q","jump",7));
 assert.equal(await control({sender:{}},"q","shuffle",true),null);
 console.log("PASS native queue shuffle identity and seek fixture");
})().catch(e=>{console.error(e);process.exitCode=1;});
