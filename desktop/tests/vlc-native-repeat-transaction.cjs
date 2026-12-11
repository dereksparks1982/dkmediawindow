'use strict';
const fs=require('node:fs'),path=require('node:path');const h=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');const {mode,change}=new Function(h.slice(h.indexOf('function repeatMode('),h.indexOf('async function nativeQueueControl('))+';return {mode:repeatMode,change:changeRepeat};')();
const suite=async function repeatSuite(mode,change){
 let n=0;const ck=(m,v)=>{if(!v)throw Error(m);n++;};
 ck("off",mode("no",false)==="off");ck("track",mode("inf","no")==="track");ck("queue",mode(false,"inf")==="queue");ck("ambiguous",mode("inf","inf")===null);ck("unknown",mode(null,"no")===null);
 const p={"loop-file":"no","loop-playlist":"no"},calls=[],get=async k=>p[k],set=async(k,v)=>{calls.push(k);p[k]=v;};
 ck("track set",await change(get,set,"track")==="track");ck("disable other first",calls[0]==="loop-playlist");ck("queue set",await change(get,set,"queue")==="queue");
 let rejected=false,once=true;try{await change(get,async(k,v)=>{if(k==="loop-file"&&v==="inf"&&once){once=false;throw Error("Fail");}await set(k,v);},"track");}catch(_){rejected=true;}
 ck("failed rejected",rejected);ck("rollback",mode(...Object.values(p))==="queue");
 rejected=false;try{await change(get,async()=>{},"track");}catch(_){rejected=true;}ck("readback mismatch",rejected);ck("off set",await change(get,set,"off")==="off");return n;
};
suite(mode,change).then(n=>console.log(n+' repeat checks passed'),e=>{console.error(e);process.exitCode=1;});
