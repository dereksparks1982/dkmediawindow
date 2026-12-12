'use strict';
const fixture=require('../../maintenance/metadata_fixture_benchmark.cjs');
async function suite(){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const input=fixture.fixtures(),expected=new Map(input.map(x=>[x.identity.ids.imdb,x]));
 const report=await fixture.run({runner:{cancel(){},async submit(j){
  const id=j.key.split(":").at(-1);
  if(j.provider==="tvmaze")return {state:"failed",status:404};
  const x=expected.get(id),ep=x.identity.kind==="episode";
  return {state:"complete",data:{meta:{id,name:ep?"Breaking Bad":x.values.title,year:ep?2008:x.values.year,description:"Fixture",videos:ep?[{season:1,episode:1,title:"Pilot",overview:"Fixture"}]:[]}}};
 }}});
 ck(report.qualification==="fixture-pass"&&report.counts.pass===5,"known identities pass");
 ck(report.rows[1].fixture!==report.rows[2].fixture,"remakes separate");
 ck(report.providerOutcomes.tvmaze.notFound===2,"provider misses recorded");
 ck(!JSON.stringify(report).includes("tt0133093"),"no raw identifiers in output");
 const synthetic={rows:input.map((_,index)=>({index,status:"matched",filled:["description"],disagreements:[],providers:["cinemeta"]})),totals:{requests:5}};
 synthetic.rows[0].disagreements=["year"];synthetic.rows[1].status="conflict";synthetic.rows[2].filled=[];
 const assessed=fixture.assess(input,synthetic);
 ck(assessed.counts.fail===2&&assessed.counts.inconclusive===1&&assessed.qualification==="failed","wrong identity and expected field disagreements fail");
 const outage=await fixture.run({runner:{cancel(){},async submit(){return {state:"failed",status:503};}}});
 ck(outage.counts.inconclusive===5&&outage.qualification==="inconclusive","outage not a false failure or pass");
 ck(fixture.assess(input,{rows:[],totals:{requests:0},cancelled:true}).counts.inconclusive===5,"cancelled fixtures inconclusive");
 ck(fixture.retryAfter("120",0)===120000&&fixture.retryAfter("garbage",0)===30000&&fixture.retryAfter("999999999",0)===86400000,"bounded retry delay");
 return n;
}
module.exports=suite;
if(require.main===module)suite().then(n=>console.log(n+" public metadata fixture checks passed"),e=>{console.error(e);process.exitCode=1;});
