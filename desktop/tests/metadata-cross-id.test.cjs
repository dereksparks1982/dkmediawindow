'use strict';
const shadow=require('../metadata/shadow.cjs'),endpoint=require('../metadata/endpoints.cjs');
async function suite(){
 let n=0;const ck=(v,name)=>{if(!v)throw Error(name);n++;};
 const imdb="tt0285331",tvmaze="167",tv={id:167,name:"24",externals:{imdb},premiered:"2001-11-06",averageRuntime:42};
 const cinema={meta:{id:imdb,name:"24",year:2001,description:"Fixture",videos:[{season:1,episode:1,title:"Pilot"}]}},episode={season:1,number:1,name:"Pilot",runtime:42};
 const run=async(ids,{kind="episode",tvData=tv,cinemaData=cinema,epData=episode,order="aired",tvMissing=false}={})=>{
  const calls=[];
  const report=await shadow.run([{identity:{kind,ids,...(kind==="episode"?{season:1,episode:1,order}:{})},values:{}}],{runner:{cancel(){},async submit(j){calls.push(j.key);if(j.provider==="tvmaze"&&!j.key.startsWith("episode:")&&tvMissing)return {state:"failed",status:404};return {state:"complete",data:j.provider==="cinemeta"?cinemaData:j.key.startsWith("episode:")?epData:tvData};}}});
  return {report,calls,row:report.rows[0]};
 };
 let x=await run({imdb});ck(x.calls.includes("imdb:"+imdb)&&x.calls.includes("episode:167:1:1"),"IMDb cross lookup and episode");ck(x.row.filled.includes("runtime")&&x.row.providers.length===2,"IMDb-only episode enriched");
 x=await run({tvmaze});ck(x.calls.includes("series:"+imdb)&&x.row.providers.length===2,"TVmaze-only episode enriched by Cinemeta");
 x=await run({imdb},{kind:"series"});ck(x.row.filled.includes("runtime")&&x.row.providers.length===2,"IMDb-only series enriched");
 x=await run({tvmaze},{kind:"series"});ck(x.row.filled.includes("description")&&x.row.providers.length===2,"TVmaze-only series enriched");
 x=await run({imdb},{tvData:{...tv,externals:{imdb:"tt0000001"}}});ck(x.row.status==="conflict"&&x.row.filled.length===0&&!x.calls.some(k=>k.startsWith("episode:")),"wrong IMDb mapping blocks fills");
 x=await run({imdb},{tvData:{...tv,externals:{}}});ck(x.row.providers.length===1&&!x.calls.some(k=>k.startsWith("episode:")),"missing external identity is not trusted");
 x=await run({imdb},{tvMissing:true});ck(x.row.status==="matched"&&x.report.providerOutcomes.tvmaze.notFound===1,"missing lookup permits Cinemeta");
 x=await run({tvmaze},{cinemaData:{meta:{id:"tt0000001",name:"Wrong"}}});ck(x.row.status==="conflict"&&x.row.filled.length===0,"wrong Cinemeta response blocks fills");
 x=await run({imdb,tvmaze},{tvData:{...tv,id:168}});ck(x.row.status==="conflict"&&x.row.filled.length===0,"wrong TVmaze ID blocks fills");
 x=await run({imdb},{order:"dvd"});ck(!x.calls.some(k=>k.startsWith("episode:"))&&x.row.filled.length===0,"no aired episode lookup for DVD order");
 x=await run({imdb},{epData:{...episode,number:2}});ck(x.row.status==="conflict"&&x.row.filled.length===0,"mapped wrong episode blocked");
 const e=endpoint(async()=>({ok:true,status:200,text:JSON.stringify(tv)}));
 ck(e.endpoint("tvmaze","imdb:"+imdb)==="https://api.tvmaze.com/lookup/shows?imdb="+imdb,"typed lookup");
 for(const key of ["imdb:tt123","imdb:tt0285331&x=1","imdb:tt0285331/","imdb:tt0285331#x"])ck(e.endpoint("tvmaze",key)===null,"reject "+key);
 ck((await e.transport({provider:"tvmaze",key:"imdb:"+imdb})).data.id===167,"lookup response shape");
 return n;
}
module.exports=suite;
if(require.main===module)suite().then(n=>console.log(n+" cross-ID checks passed"),e=>{console.error(e);process.exitCode=1;});
