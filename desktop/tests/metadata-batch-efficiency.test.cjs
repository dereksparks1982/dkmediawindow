'use strict';
const shadow=require('../metadata/shadow.cjs'),store=require('../metadata/canonical-store.cjs');
async function suite(){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const imdb="tt0285331",tvmaze="167";
 const records=Array.from({length:12},(_,i)=>({identity:{kind:"episode",ids:{imdb,tvmaze},season:1,episode:i+1,order:"aired"},values:{}}));
 const calls=[],report=await shadow.run(records,{runner:{cancel(){},async submit(j){
  calls.push(j.key);
  return {state:"complete",data:j.provider==="cinemeta"?{meta:{id:imdb,name:"24",videos:records.map(r=>({season:1,episode:r.identity.episode,title:"Fixture "+r.identity.episode}))}}:j.key.startsWith("series:")?{id:167,name:"24",externals:{imdb}}:{season:1,number:Number(j.key.split(":").at(-1)),name:"Fixture",runtime:42}};
 }}});
 ck(report.totals.matched===12,"all episodes match");
 ck(calls.filter(k=>k.startsWith("series:")).length===2,"parent responses retained");
 ck(report.totals.requests===14&&report.totals.cacheHits===22&&report.totals.cacheEvictions===10,"bounded cache counters");
 ck(!JSON.stringify(report).includes(imdb),"no identity in report");
 const bad=await shadow.run([records[0]],{runner:{cancel(){},async submit(){throw Error("offline");}}});
 ck(bad.totals.unmatched===1&&bad.providerOutcomes.cinemeta.unavailable===1,"rejected transport counted");
 let now=1000,writes=0;const files=new Map(),s=store({io:{read:async k=>files.get(k)??null,write:async(k,v)=>{writes++;files.set(k,v);}},now:()=>now,capacity:3,limit:4096,ttl:1000});
 const id=x=>({kind:"movie",ids:{imdb:x}}),a=id("tt0133093"),b=id("tt0381061"),c=id("tt0061452"),d=id("tt0000001");
 const row=(identity,description="Fixture")=>({identity,observations:[{identity,provider:"cinemeta",values:{description}}]});
 const rejects=async(fn)=>{try{await fn();return false;}catch(_){return true;}};
 ck((await s.putMany([row(a),row(b)])).count===2&&writes===1,"batch one primary write");
 ck((await s.getMany([b,c,a])).map(x=>!!x).join()==="true,false,true","read order and missing");
 const before=files.get("primary"),w=writes;
 ck(await rejects(()=>s.putMany([row(c),row(c)]))&&writes===w,"duplicate rejected atomically");
 ck(await rejects(()=>s.putMany([row(c),{...row(d),observations:row(a).observations}]))&&files.get("primary")===before,"invalid last row no partial write");
 ck(await rejects(()=>s.putMany([row(c,"x".repeat(3000)),row(d,"x".repeat(3000))]))&&writes===w,"oversized indivisible batch refused");
 ck((await s.putMany([row(c),row(d)],{signal:{aborted:true}})).status==="cancelled"&&writes===w,"cancelled batch no writes");
 await s.putMany([row(c),row(d)]);
 ck((await s.getMany([a,b,c,d])).map(x=>!!x).join()==="false,true,true,true","evict older rows only");
 ck(files.get("backup")===before,"backup prior whole snapshot");
 now+=1001;ck((await s.getMany([b,c,d])).every(x=>x===null),"batch expiry");
 return n;
}
module.exports=suite;
if(require.main===module)suite().then(n=>console.log(n+" batch efficiency checks passed"),e=>{console.error(e);process.exitCode=1;});
