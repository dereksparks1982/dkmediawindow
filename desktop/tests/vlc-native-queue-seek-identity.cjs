'use strict';
const fs=require('node:fs'),path=require('node:path');
async function suite(host,player){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const start=host.indexOf(' else if(action==="seek"){',host.indexOf("async function nativeQueueControlTransaction(")),end=host.indexOf(' else if(action==="volume"',start);
 const body=host.slice(start,end).replace(" else if"," if");
 const s={size:2,loopEpoch:4},calls=[];let current="/proc/self/fd/4",duration=120,transition=false;
 const seek=new Function("s","nativeQueue","queueGet","queueRPC","return async (action,value)=>{"+body+"}")(s,s,async(_,k)=>{if(transition)s.loopEpoch++;return k==="path"?current:duration;},async(_,cmd)=>calls.push(cmd));
 const value={sourceIndex:0,epoch:4,seconds:60};
 await seek("seek",value);ck(JSON.stringify(calls[0])===JSON.stringify(["seek",60,"absolute+exact"]),"verified seek");
 const reject=async(v)=>{try{await seek("seek",v);return false;}catch(_){return true;}};
 for(const v of [60,{...value,epoch:3},{...value,sourceIndex:1},{...value,seconds:121},{...value,seconds:-1}])ck(await reject(v),"reject stale or invalid");
 current="/proc/self/fd/04";ck(await reject(value),"noncanonical path");
 current="/proc/self/fd/4";transition=true;ck(await reject(value)&&calls.length===1,"track change while checking");
 ck(player.includes("dragSeekIdentity||seekIdentity")&&player.includes("seconds:Number(seek.value)"),"renderer carries original seek identity");
 const jumpStart=host.indexOf(' else if(action==="jump"){',host.indexOf("async function nativeQueueControlTransaction(")),jumpEnd=host.indexOf(' else if(action==="repeat"',jumpStart);
 const jumpBody=host.slice(jumpStart,jumpEnd).replace(" else if"," if");
 const jump=new Function("s","nativeQueue","queueGet","queueRPC","return async (action,value)=>{"+jumpBody+"}")(s,s,async(_,k)=>{if(transition)s.loopEpoch++;return k==="path"?current:duration;},async(_,cmd)=>calls.push(cmd));
 transition=false;s.loopEpoch=4;current="/proc/self/fd/4";duration=120;
 await jump("jump",{sourceIndex:0,epoch:4,seconds:-10});ck(JSON.stringify(calls.at(-1))===JSON.stringify(["seek",-10,"relative+exact"]),"verified skip");
 const rejectJump=async(v)=>{try{await jump("jump",v);return false;}catch(_){return true;}};
 for(const v of [10,{sourceIndex:0,epoch:3,seconds:10},{sourceIndex:1,epoch:4,seconds:10},{sourceIndex:0,epoch:4,seconds:2}])ck(await rejectJump(v),"reject stale/invalid skip");
 transition=true;ck(await rejectJump({sourceIndex:0,epoch:4,seconds:10})&&calls.length===2,"skip transition rejected");
 ck(player.includes('request("jump",{...seekIdentity,seconds:n})'),"renderer carries skip identity");
 return n;
}
module.exports=suite;
if(require.main===module){const root=path.resolve(__dirname,"../..");suite(fs.readFileSync(path.join(root,"desktop/codec-host.cjs"),"utf8"),fs.readFileSync(path.join(root,"docs/player.js"),"utf8")).then(n=>console.log(n+" seek identity checks passed"),e=>{console.error(e);process.exitCode=1;});}
