"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const docs=path.join(__dirname,"../../docs"),store=require(path.join(docs,"library-store.js"));
const metadata=require(path.join(docs,"episode-metadata.js"));
const source=fs.readFileSync(path.join(docs,"library-home.js"),"utf8");
const readFunction=(name,next)=>{const start=source.indexOf(name),end=source.indexOf(next,start);assert.ok(start>=0&&end>start);return source.slice(start,end);};
const fingerprint=readFunction("function scanFingerprint(","function scanChanged(");
const confirm=readFunction("async function confirmScanAbsences(","async function scan(manual=");
const ctx=vm.createContext({});vm.runInContext(fingerprint+"\n"+confirm+"\nthis.confirm=confirmScanAbsences;",ctx);
let count=0;
function check(value,message){assert.ok(value,message);count++;}
const rows=Array.from({length:96},(_,i)=>({
 id:"native:"+i.toString(16).padStart(64,"0"),source:"native",kind:"tv",series:"Dexter",season:1+Math.floor(i/12),episode:1+i%12,
 nativePath:"/media/TV/Dexter/S"+(1+Math.floor(i/12))+"/episode"+i+".mkv",nativeRoot:"/media/TV",sourceId:"tv",filename:"episode"+i+".mkv",size:10000000,modified:1000,fileNode:"1:"+i,volumeIdentity:"1:1|/|disk",position:123,lastPlayed:99,profileHistory:{other:{position:234}},missing:false
}));
(async()=>{
 const discovered={complete:true,items:[],rejected:[]};
 const eligible=r=>!store.excludedDiscovery(r);
 const run=(d,checkPath,cancel=()=>false,list=rows)=>ctx.confirm(list,d,checkPath,cancel,eligible);
 check((await run(discovered,async b=>b.map(r=>({id:r.id,state:"present"})))).length===0,"96 existing episodes omitted: none missing");
 check((await run(discovered,async b=>b.map(r=>({id:r.id,state:"unknown"})))).length===0,"unknown is non-destructive");
 check((await run(discovered,async()=>{throw Error("offline");})).length===0,"failed native check");
 check((await run({...discovered,complete:false},async()=>{throw Error("must not call");})).length===0,"partial scan cannot confirm absence");
 check((await run({...discovered,cancelled:true},async()=>{throw Error("must not call");})).length===0,"cancelled scan");
 let cancelled=false;
 check((await run(discovered,async b=>{cancelled=true;return b.map(r=>({id:r.id,state:"missing"}));},()=>cancelled)).length===0,"cancelled in-flight check");
 const proof=await run({...discovered,items:[rows[0]],rejected:[rows[1].id]},async b=>b.map(r=>({id:r.id,state:r.id===rows[2].id?"missing":"present"})));
 check(proof.length===1&&proof[0].id===rows[2].id,"only confirmed omitted path");
 const latest={...rows[2],position:456,lastPlayed:100,profileHistory:{other:{position:789}}};
 const patched=store.confirmedScanMissingPatch(latest,proof[0]);
 check(patched?.missing&&patched.position===456&&patched.profileHistory.other.position===789,"preserve concurrent history");
 check(!store.confirmedScanMissingPatch({...latest,fileNode:"2:1"},proof[0]),"reject replaced file");
 check(!store.confirmedScanMissingPatch({...latest,userHidden:true},proof[0]),"retain explicit removal");
 check(!store.confirmedScanMissingPatch({...latest,scopeExcluded:true},proof[0]),"retain source exclusion");
 check(!store.confirmedScanMissingPatch(latest,{...proof[0],state:"present"}),"positive absence only");
 const evidence={...latest,previousSourceId:latest.sourceId,previousFileNode:latest.fileNode,previousVolumeIdentity:latest.volumeIdentity};
 const restored=store.cachedReconnectPatch({...latest,missing:true},evidence);
 check(restored?.missing===false&&restored.position===456&&restored.profileHistory.other.position===789,"unchanged missing file restored with history");
 check(!store.cachedReconnectPatch({...latest,missing:true,userHidden:true},evidence),"do not resurrect explicit removal");
 const missingOrPresent=[...rows,...rows.map((r,i)=>({...r,id:"other:"+i}))];
 let checkedCount=0;await run(discovered,async b=>{check(b.length<=128,"bounded filesystem status batch");checkedCount+=b.length;return [];},()=>false,missingOrPresent);
 check(checkedCount===192,"all omitted candidates considered");
 check(metadata.matchesSearch("Dexter","dexter"),"exact case-insensitive Dexter");
 check(metadata.matchesSearch("Dexter: New Blood","Dexter"),"spin-off matches");
 check(!metadata.matchesSearch("Dexter's Laboratory","dexter")&&!metadata.matchesSearch("Dexters Laboratory","dexter"),"possessive/plural excluded");
 check(source.includes("confirmedMissing=await confirmScanAbsences")&&source.includes("store.ingestNative({...finalDiscovery,confirmedMissing})"),"production scan passes evidence");
 console.log("Library scan integrity: "+count+" assertions passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
