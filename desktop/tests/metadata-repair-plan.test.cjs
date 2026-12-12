'use strict';
const planner=require('../metadata/repair-plan.cjs'),makeStore=require('../metadata/canonical-store.cjs');
async function suite(){
 let n=0,writes=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const files=new Map(),store=makeStore({io:{read:async k=>files.get(k)??null,write:async(k,v)=>{writes++;files.set(k,v);}}});
 const id={kind:"movie",ids:{imdb:"tt0133093"}};
 const item={entry:{kind:"movie",source:"native",title:"The Matrix",year:1999,movieMetadataVerified:true,movieDetails:{imdbId:"tt0133093"},manualFields:{description:true},watched:true,resume:234,path:"/private/movie.mkv"}};
 await store.put(id,[{provider:"cinemeta",identity:id,values:{title:"Other title",year:2000,description:"Locked",genres:["Science fiction"],runtime:136,poster:"https://images.metahub.space/p.jpg",backdrop:"https://images.metahub.space/b.jpg"}}]);
 const before=JSON.stringify(item),w=writes;
 const out=await planner.prepare([item,{entry:{...item.entry,missing:true}},{entry:{...item.entry,movieMetadataVerified:false}},{entry:{...item.entry,movieDetails:{imdbId:"tt0381061"}}}],{store});
 ck(out.rows.map(r=>r.status).join()==="ready,excluded,unidentified,miss","original indices and dispositions");
 const plan=out.rows[0].plan;
 ck(plan.fields.includes("poster")&&plan.fields.includes("runtime")&&!plan.fields.includes("description")&&!plan.fields.includes("title")&&!plan.fields.includes("year"),"missing fields only");
 ck(!JSON.stringify(out).includes("tt0133093")&&!JSON.stringify(out).includes("/private")&&!JSON.stringify(out).includes("Science fiction"),"opaque report");
 const patch=planner.materialize(item,plan);
 ck(patch.status==="ready"&&patch.patch.runtime===136&&patch.provenance.poster==="cinemeta","actual canonical patch");
 ck(JSON.stringify(item)===before&&writes===w,"no mutation or writes");
 patch.patch.genres.push("tampered");ck(planner.materialize(item,plan).patch.genres.length===1,"returned values isolated");
 ck(planner.materialize(item,{...plan}).status==="invalid-plan","forged plan rejected");
 for(const changed of [
  {...item,entry:{...item.entry,movieDetails:{imdbId:"tt0381061"}}},
  {...item,artwork:{present:true}},
  {...item,entry:{...item.entry,manualFields:{description:true,poster:true}}},
  {...item,entry:{...item.entry,movieDetails:{...item.entry.movieDetails,runtime:140}}},
  {...item,entry:{...item.entry,userHidden:true}}
 ])ck(planner.materialize(changed,plan).status==="changed","stale plan refused");
 ck(planner.materialize(item,plan,{signal:{aborted:true}}).status==="cancelled","materialize cancel");
 ck((await planner.prepare([item],{store,signal:{aborted:true}})).cancelled,"prepare cancel");
 const ep={kind:"episode",ids:{imdb:"tt0285331"},season:1,episode:1,order:"aired"};
 await store.put(ep,[{provider:"cinemeta",identity:ep,values:{episodeTitle:"Pilot",description:"Episode",poster:"https://images.metahub.space/p.jpg",thumbnail:"https://images.metahub.space/t.jpg"}}]);
 const episode={entry:{kind:"tv",source:"native",series:"24",season:1,episode:1},series:{record:{title:"24",year:2001,providerIds:{imdb:"tt0285331"}}}};
 const e=(await planner.prepare([episode],{store})).rows[0].plan;
 ck(e.fields.includes("episodeTitle")&&e.fields.includes("thumbnail")&&!e.fields.includes("poster"),"episode scope only");
 ck(planner.materialize({...episode,episodeOrder:"dvd"},e).status==="changed","episode order protected");
 ck(planner.materialize({...episode,entry:{...episode.entry,episode:2}},e).status==="changed","episode coordinate protected");
 return n;
}
module.exports=suite;
if(require.main===module)suite().then(n=>console.log(n+" repair plan checks passed"),e=>{console.error(e);process.exitCode=1;});
