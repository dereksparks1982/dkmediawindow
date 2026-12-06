"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js");new vm.Script(host);new vm.Script(player);
const start=host.indexOf("async function nativeQueueControl("),end=host.indexOf("async function digitalAudioDiagnostics()",start);
const owner={},nativeQueue={owner,id:"q",ready:true,size:2},calls=[];
const properties={"playlist-pos":0,playlist:[{filename:"/proc/self/fd/4"},{filename:"/proc/self/fd/5"}],"audio-params":{format:"float",samplerate:48000,channels:"5.1","channel-count":6},"audio-out-params":{format:"s16",samplerate:48000,channels:"stereo","channel-count":2},"audio-bitrate":320000,"current-ao":"pulse","track-list":[{type:"audio",selected:true,codec:"aac"}]};
const control=new Function("nativeQueue","onlyWindow","queueRPC","queueGet",host.slice(start,end)+"return nativeQueueControl")(nativeQueue,()=>true,async(_s,cmd)=>calls.push(cmd),async(_s,k)=>properties[k]??null);
(async()=>{const e={sender:owner};const r=await control(e,"q","audio-layout","stereo");assert.equal(r.audioLayout,"stereo");assert.equal(r.audioInfo.decoded.channelCount,6);assert.equal(r.audioInfo.output.channelCount,2);assert.equal(r.audioInfo.codec,"aac");assert.deepEqual(calls,[["set_property","audio-channels","stereo"]]);await assert.rejects(control(e,"q","audio-layout","auto"));assert.equal((await control(e,"q","status")).audioInfo,undefined);assert.equal(await control({sender:{}},"q","audio-info"),null);console.log("PASS native audio layout and information fixture");})().catch(e=>{console.error(e);process.exitCode=1;});
