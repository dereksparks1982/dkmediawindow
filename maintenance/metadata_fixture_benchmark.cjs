'use strict';
// Explicit maintainer CLI; only known public fixtures, no library, media paths,
// credentials, catalogue writes, downloads of artwork or arbitrary URL arguments.
const shadow=require('../desktop/metadata/shadow.cjs');
const makeEndpoints=require('../desktop/metadata/endpoints.cjs');
const makeRunner=require('../desktop/metadata/runner.cjs');
function fixtures(){
 return [
  {label:"The Matrix (1999)",identity:{kind:"movie",ids:{imdb:"tt0133093"}},values:{title:"The Matrix",year:1999},required:["description"]},
  {label:"Casino Royale (1967)",identity:{kind:"movie",ids:{imdb:"tt0061452"}},values:{title:"Casino Royale",year:1967},required:["description"]},
  {label:"Casino Royale (2006)",identity:{kind:"movie",ids:{imdb:"tt0381061"}},values:{title:"Casino Royale",year:2006},required:["description"]},
  {label:"24 (series)",identity:{kind:"series",ids:{imdb:"tt0285331"}},values:{title:"24",year:2001},required:["description"]},
  {label:"Breaking Bad S01E01",identity:{kind:"episode",ids:{imdb:"tt0903747"},season:1,episode:1,order:"aired"},values:{episodeTitle:"Pilot"},required:["description"]}
 ];
}
function assess(input,report){
 const rows=input.map((fixture,index)=>{
  const row=report.rows.find(r=>r.index===index);
  const disagreement=(row?.disagreements||[]).filter(k=>Object.hasOwn(fixture.values,k));
  const required=fixture.required.every(k=>row?.filled?.includes(k));
  const status=row?.status==="conflict"||disagreement.length?"fail":row?.status==="matched"&&required?"pass":"inconclusive";
  return {fixture:fixture.label,status,identityStatus:row?.status||"not-run",expectedFieldDisagreements:disagreement,requiredFieldsRecovered:required,providers:row?.providers||[]};
 });
 const counts={pass:0,fail:0,inconclusive:0};for(const row of rows)counts[row.status]++;
 return {counts,rows,cancelled:!!report.cancelled,providerOutcomes:report.providerOutcomes,requests:report.totals.requests,qualification:counts.fail?"failed":counts.inconclusive||report.cancelled?"inconclusive":"fixture-pass"};
}
async function run({runner,signal}){
 const input=fixtures();
 return assess(input,await shadow.run(input,{runner,signal,batch:"public-fixtures"}));
}
// Called only by the typed endpoint adapter. Limit the one documented TVmaze
// lookup redirect to an HTTPS numeric show endpoint; do not follow other redirects.
function redirectAllowed(from,to){
 return from.protocol==="https:"&&from.hostname==="api.tvmaze.com"&&!from.username&&!from.password&&!from.port&&!from.hash&&from.pathname==="/lookup/shows"&&/^\?imdb=tt\d{6,11}$/.test(from.search)&&to.protocol==="https:"&&to.hostname==="api.tvmaze.com"&&!to.username&&!to.password&&!to.port&&!to.hash&&!to.search&&/^\/shows\/[1-9]\d{0,11}$/.test(to.pathname);
}
function retryAfter(header,now=Date.now()){
 const v=String(header||"").trim();const delay=/^\d+$/.test(v)?Number(v)*1000:Date.parse(v)-now;
 return Number.isFinite(delay)?Math.max(30000,Math.min(86400000,delay)):30000;
}
function makeRequest(fetcher=fetch){
 return async (url,kind,signal)=>{
  if(kind!=="json"||signal?.aborted)return {ok:false,status:signal?.aborted?499:400};
  const limit=3*1024*1024;
  try{
   let target=new URL(url);
   // Only the two built-in metadata sources; no user-supplied URL in CLI.
   if(target.protocol!=="https:"||!["api.tvmaze.com","v3-cinemeta.strem.io"].includes(target.hostname)||target.username||target.password||target.port||target.hash)return {ok:false,status:400};
   const timeout=AbortSignal.timeout(6000),requestSignal=signal?AbortSignal.any([signal,timeout]):timeout;
   const options={redirect:"manual",credentials:"omit",signal:requestSignal,headers:{Accept:"application/json"}};
   let response=await fetcher(target,options);
   if([301,302,303,307,308].includes(response.status)){
    const next=new URL(response.headers.get("location")||"",target);
    await response.body?.cancel().catch(()=>{});
    if(!redirectAllowed(target,next))return {ok:false,status:502};
    response=await fetcher(next,options);
   }
   if(response.status!==200){await response.body?.cancel().catch(()=>{});return {ok:false,status:response.status,retryAfterMs:response.status===429||response.status>=500?retryAfter(response.headers.get("retry-after")):0};}
   if(Number(response.headers.get("content-length"))>limit){await response.body?.cancel().catch(()=>{});return {ok:false,status:413};}
   const reader=response.body?.getReader();if(!reader)return {ok:false,status:502};
   const chunks=[];let size=0;
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();return {ok:false,status:413};}chunks.push(Buffer.from(value));}
   return signal?.aborted?{ok:false,status:499}:{ok:true,status:200,text:Buffer.concat(chunks).toString("utf8")};
  }catch(_){return {ok:false,status:signal?.aborted?499:502};}
 };
}
async function main(){
 if(process.argv.length!==2)throw Error("This benchmark accepts no arguments");
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),90000);
 const runner=makeRunner({transport:makeEndpoints(makeRequest()).transport,schedulerOptions:{concurrency:2,spacing:{cinemeta:1000,tvmaze:1000}}});
 try{const report=await run({runner,signal:ctl.signal});console.log(JSON.stringify(report,null,2));process.exitCode=report.qualification==="fixture-pass"?0:report.qualification==="failed"?1:2;}
 finally{clearTimeout(timer);runner.close();}
}
module.exports={fixtures,assess,run,redirectAllowed,retryAfter,makeRequest};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
