"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),worker=read("docs/continuous-disc-vlc.py"),player=read("docs/player.js");
for(const action of ["jump","loop-a","loop-b","loop-clear"])for(const src of [host,worker,player])assert(src.includes('"'+action+'"'));
assert(host.includes("Invalid optical repeat range"));
assert(worker.includes("now - loop_a < 1000"));
assert(worker.includes("player.get_title() != loop_title"));
assert(worker.includes("time.monotonic() - loop_pending >= 2"));
assert(worker.includes("player.set_time(loop_a)"));
assert(worker.includes("value not in (-60, -10, 10, 60)"));
assert(player.includes("paintDiscRepeat(result)"));
assert(player.includes("discRepeat,volumeLabel"));
assert(worker.includes('player.get_title() != expected_title'));
assert(player.includes('discDragTitle??discSeekTitle'));
async function suite(){
 let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++;};
 const owner={},s={owner,id:"disc",source:{directFile:false}},calls=[];
 const code=host.slice(host.indexOf("async function continuousDiscControl("),host.indexOf("function frameRate("));
 const control=new Function("continuousDisc","onlyWindow","opticalSourceValid","verifyDVD","closeContinuousDisc","discRPC",code+"return continuousDiscControl;")(s,()=>true,()=>{},()=>{},()=>{},async(_s,cmd)=>{calls.push(cmd);return cmd;});
 const e={sender:owner};
 for(const [action,input,out] of [["seek",{title:2,seconds:50},{action:"seek",expectedTitle:2,value:50}],["jump",{title:2,seconds:-10},{action:"jump",expectedTitle:2,value:-10}],["loop-a",{title:2},{action:"loop-a",expectedTitle:2}],["loop-b",{title:2},{action:"loop-b",expectedTitle:2}],["loop-clear",{title:2},{action:"loop-clear",expectedTitle:2}]]){const v=await control(e,"disc",action,input);check(Object.keys(out).every(k=>v[k]===out[k]),action);}
 for(const [action,input] of [["seek",20],["jump",10],["loop-a",null],["seek",{title:-1,seconds:10}],["jump",{title:2,seconds:15}],["loop-b",{title:2,extra:1}]]){
  const before=calls.length;let rejected=false;try{await control(e,"disc",action,input);}catch(_){rejected=true;}check(rejected&&calls.length===before,"invalid "+action);
 }
 s.source.directFile=true;check((await control(e,"disc","seek",20)).value===20,"direct seek");check((await control(e,"disc","jump",10)).value===10,"direct jump");check((await control(e,"disc","loop-a",null)).action==="loop-a","direct repeat");
 return n;
}
module.exports=suite;
if(require.main===module)suite().then(n=>console.log(n+" optical control checks passed"),e=>{console.error(e);process.exitCode=1;});
