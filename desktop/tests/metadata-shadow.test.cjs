'use strict';
const suite=async function suite(make,e,a){
 const sh=make(e,a),names=[];const ck=(n,v)=>{if(!v)throw Error(n);names.push(n);};
 const rec={identity:{kind:"movie",ids:{imdb:"tt0133093"}},values:{title:"The Matrix",poster:"",description:""},locks:{description:true}};
 const o=a.cinema({id:"tt0133093",name:"The Matrix",year:1999,poster:"https://images.metahub.space/p.jpg",description:"Text"},"movie");
 const before=JSON.stringify(rec),row=sh.compareRecord(rec,[o]);
 ck("verified fields fill",row.filled.includes("poster")&&row.filled.includes("year"));
 ck("manual lock preserved",row.locked.includes("description")&&!row.filled.includes("description"));
 ck("read only",JSON.stringify(rec)===before);
 ck("conflicting provider rejected",sh.compareRecord(rec,[o,{...o,identity:{kind:"movie",ids:{imdb:"tt0000001"}}}]).filled.length===0);
 ck("no evidence unmatched",sh.compareRecord(rec,[]).status==="unmatched");
 ck("existing disagreements reported",sh.compareRecord(rec,[{...o,values:{title:"Other"}}]).disagreements.includes("title"));
 let calls=[];const run={submit:async j=>{calls.push(j);return {state:"complete",data:{meta:{id:"tt0133093",name:"The Matrix",year:1999,poster:"https://images.metahub.space/p.jpg"}}};},cancel:()=>{}};
 const report=await sh.run([rec,rec,{identity:{kind:"bad"}}],{runner:run});
 ck("bounded duplicate lookup",calls.length===1&&report.totals.requests===1);
 ck("counts",report.totals.matched===2&&report.totals.invalid===1&&report.totals.records===3);
 ck("cached response counted once",report.providerOutcomes.cinemeta.completed===1);
 ck("film coverage excludes episode-only fields",!row.missing.includes("thumbnail")&&!row.missing.includes("episodeTitle"));
 ck("no personal paths",!JSON.stringify(report).includes("The Matrix"));
 let rejected=false;try{await sh.run(Array(33).fill(rec),{runner:run});}catch(_){rejected=true;}ck("batch cap",rejected);
 const cancel=await sh.run([rec],{runner:run,signal:{aborted:true}});ck("cancel before dispatch",cancel.cancelled&&cancel.totals.requests===0);
 const ep={identity:{kind:"episode",ids:{imdb:"tt0285331",tvmaze:"167"},season:1,episode:1,order:"aired"},values:{}};
 const r=await sh.run([ep],{runner:{cancel(){},async submit(j){return {state:"complete",data:j.provider==="cinemeta"?{meta:{id:"tt0285331",name:"24",videos:[{season:1,episode:1,title:"Pilot"}]}}:j.key.startsWith("series:")?{id:167,name:"24",externals:{imdb:"tt0285331"}}:{season:1,number:1,name:"Pilot",runtime:42}};}}});
 ck("episode coverage excludes parent fields",!r.rows[0].missing.includes("title")&&!r.rows[0].missing.includes("poster"));
 ck("episode aggregation",r.totals.matched===1&&r.rows[0].filled.includes("episodeTitle")&&r.rows[0].filled.includes("runtime"));
 const endpointCase=raw=>sh.run([ep],{runner:{cancel(){},async submit(j){return {state:"complete",data:j.provider==="cinemeta"?{meta:{id:"tt0285331",name:"24",videos:[{season:1,episode:1,title:"Pilot"}]}}:j.key.startsWith("series:")?{id:167,name:"24",externals:{imdb:"tt0285331"}}:raw};}}});
 for(const [raw,reason] of [
  [{season:1,number:2,name:"Wrong episode"},"episode-coordinate-conflict"],
  [{season:1,number:1,name:"Wrong series",_links:{show:{href:"https://api.tvmaze.com/shows/168"}}},"episode-parent-conflict"]
 ]){
  const result=await endpointCase(raw);
  ck(reason+" blocks recovery from both sources",result.totals.conflict===1&&result.totals.filled===0&&result.rows[0].conflicts.some(x=>x.provider==="tvmaze"&&x.reason===reason));
 }
 const missingEpisode=await endpointCase(null);
 ck("missing provider data is not proof of conflict",missingEpisode.totals.matched===1&&missingEpisode.rows[0].filled.includes("episodeTitle"));
 const special={...ep.identity,season:0};
 const specialShow={id:"tt0285331",name:"24",videos:[{season:null,episode:1,title:"Not a special"}]};
 ck("no null-season special match",a.cinemaEpisode(specialShow,special)===null);
 for(const season of ["",false,[]," 0",0,"0"]){
  const accepted=a.cinemaEpisode({...specialShow,videos:[{season,episode:"1",title:"Special"}]},special);
  ck("strict season coordinate "+JSON.stringify(season),Boolean(accepted)===(season===0||season==="0"));
 }
 const statusCases=await sh.run([
  rec,{...rec,identity:{kind:"movie",ids:{imdb:"tt0000001"}}},
  {...rec,identity:{kind:"movie",ids:{imdb:"tt0000002"}}}
 ],{runner:{cancel(){},async submit(j){
  if(j.key.endsWith("tt0000001"))return {state:"failed",status:404};
  if(j.key.endsWith("tt0000002"))return {state:"cancelled"};
  return {state:"failed",status:503};
 }}});
 ck("provider no result distinct from outage and cancellation",JSON.stringify(statusCases.providerOutcomes.cinemeta)===JSON.stringify({completed:0,notFound:1,unavailable:1,cancelled:1}));
 ck("provider failures cannot propose fields",statusCases.totals.filled===0&&statusCases.totals.unmatched===3);
 ck("provider outcomes expose no identities",!JSON.stringify(statusCases.providerOutcomes).includes("tt0"));
 const wrong=await sh.run([rec],{runner:{cancel(){},async submit(){return {state:"complete",data:{meta:{id:"tt0000001",name:"Other"}}};}}});
 ck("wrong response identity visible",wrong.totals.conflict===1&&wrong.totals.filled===0);
 return names.length;
};
suite(()=>require('../metadata/shadow.cjs'),require('../metadata/engine.cjs'),require('../metadata/adapters.cjs')).then(n=>console.log(n+' metadata shadow checks passed'),e=>{console.error(e);process.exitCode=1;});
