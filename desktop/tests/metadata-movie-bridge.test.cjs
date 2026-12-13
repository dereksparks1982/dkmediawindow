'use strict';
const fs=require('node:fs'),path=require('node:path');
async function suite(host,home){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const movie={entry:{kind:"movie",source:"native"}},items=[movie,movie];
 const source=host.slice(host.indexOf("async function movieRepairEvidence("),host.indexOf("module.exports={movieRepairEvidence"));
 let warmStatus="stored",warmCalls=0,prepared=0;
 const native=new Function("require","warmCanonicalMetadata","prepareCanonicalRepairs","materializeCanonicalRepair",source+"return movieRepairEvidence;")(()=>({batch:()=>({records:[]})}),async()=>{warmCalls++;return {status:warmStatus};},async()=>{prepared++;return {rows:[{index:0,status:"ready",plan:{}},{index:1,status:"miss"}]};},()=>({status:"ready",patch:{description:"Fixture",runtime:136,poster:"https://images.metahub.space/p.jpg",title:"Wrong",cast:["Person"]},provenance:{description:"cinemeta",runtime:"cinemeta",poster:"cinemeta",title:"cinemeta",cast:"unknown"}}));
 const result=await native(items);ck(result.rows[0].patch.description==="Fixture"&&Object.keys(result.rows[0].patch).join()==="description,runtime"&&warmCalls===0,"cache-only and scoped evidence");
 warmStatus="conflict";ck((await native(items,{refresh:true})).rows.every(r=>r.status==="conflict")&&prepared===1,"conflict stops batch");
 warmStatus="inconclusive";ck((await native(items,{refresh:true})).warmStatus==="inconclusive","outage stops batch");
 ck((await native(items,{signal:{aborted:true}})).cancelled,"pre-cancel");
 const code=home.slice(home.indexOf("let shadowBenchmark=null;"),home.indexOf("function openMetadataAudit(){"));
 const window={},all=[{id:"a",kind:"movie",source:"native"},{id:"b",kind:"movie",source:"native"},{id:"c",kind:"tv",source:"native"}];let writes=0,refreshArg,stop=false;
 const bridge={async movieRepairEvidence(s,r){refreshArg=r;if(stop)window.DKCancelMetadataBenchmark();return result;},cancelMetadataShadow(){}};
 const store={async prepareCanonicalMovieSnapshot(id){return {snapshot:{id}};},async commitCanonicalMovieRepair(token,row){writes++;return {status:"stored"};}};
 class Controller{constructor(){this.signal={aborted:false};}abort(){this.signal.aborted=true;}}
 new Function("window","all","store","nativeBridge","AbortController","scanning","maintaining","profileSwitchPreparing",code)(window,all,store,bridge,Controller,false,false,false);
 let r=await window.DKRunMovieMetadataRepair();ck(r.applied===0&&writes===0&&refreshArg===false&&r.rows[0].fields.includes("runtime")&&!JSON.stringify(r).includes("Fixture"),"default dry run redacted");
 r=await window.DKRunMovieMetadataRepair({apply:true,refresh:true});ck(r.applied===1&&writes===1&&refreshArg===true,"explicit apply only");
 stop=true;r=await window.DKRunMovieMetadataRepair({apply:true});ck(r.cancelled&&writes===1,"cancel between IPC and transaction");
 stop=false;bridge.movieRepairEvidence=async()=>({rows:[{index:0,status:"ready",patch:{runtime:1}},{index:0,status:"ready",patch:{runtime:1}}]});let rejected=false;try{await window.DKRunMovieMetadataRepair({apply:true});}catch(_){rejected=true;}ck(rejected&&writes===1,"duplicate reply rejected");
 return n;
}
module.exports=suite;
if(require.main===module){const root=path.resolve(__dirname,"../..");suite(fs.readFileSync(path.join(root,"desktop/library-host.cjs"),"utf8"),fs.readFileSync(path.join(root,"docs/library-home.js"),"utf8")).then(n=>console.log(n+" movie bridge checks passed"),e=>{console.error(e);process.exitCode=1;});}
