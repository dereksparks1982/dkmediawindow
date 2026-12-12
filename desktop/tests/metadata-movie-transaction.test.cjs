'use strict';
const fs=require('node:fs'),path=require('node:path');
async function suite(source){
 let n=0,writes=0,notices=0,abortNext=false;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const id="native:"+"a".repeat(64),copy=v=>JSON.parse(JSON.stringify(v));
 let row={id,kind:"movie",source:"native",nativePath:"/films/test.mkv",size:123,modified:456,movieMetadataVerified:true,movieDetails:{imdbId:"tt0133093"},position:22,profileHistory:{other:{position:31}},manualFields:{title:true}},art=null;
 const makeDB=()=>({transaction(names,mode){
  const tx={error:null,aborted:false,abort(){this.aborted=true;this.onabort?.();},objectStore(name){return {get(){const req={};Promise.resolve().then(()=>{if(tx.aborted)return;req.result=copy(name==="entries"?row:art);req.onsuccess?.();if(name==="art")Promise.resolve().then(()=>{if(!tx.aborted)tx.oncomplete?.();});});return req;},put(next){if(abortNext){abortNext=false;tx.abort();return;}row=copy(next);writes++;}};}};
  return tx;
 }});
 const start=source.indexOf("function snapshotProject("),end=source.indexOf("async function artworkPresenceBatch(",start);
 const api=new Function("open","excludedDiscovery","changed",source.slice(start,end)+";return {prepare:prepareCanonicalMovieSnapshot,commit:commitCanonicalMovieRepair,patch:movieRepairPatch};")(()=>Promise.resolve(makeDB()),r=>!!(r.userHidden||r.scopeExcluded||r.libraryExcluded||r.resetArchived),()=>notices++);
 const patch={status:"ready",patch:{description:"Verified",runtime:136,title:"Wrong",poster:"https://images.metahub.space/a.jpg"},provenance:{description:"cinemeta",runtime:"cinemeta",title:"cinemeta",poster:"cinemeta"}};
 const token=await api.prepare(id);
 ck(token.snapshot.entry.movieDetails.imdbId==="tt0133093"&&!JSON.stringify(token).includes("/films/"),"snapshot private source omitted");
 row.position=55;row.profileHistory.other.position=66;
 ck((await api.commit(token,patch)).status==="stored"&&writes===1&&notices===1,"transaction commits");
 ck(row.movieDetails.description==="Verified"&&row.movieDetails.runtime===136&&row.position===55&&row.profileHistory.other.position===66&&!row.title&&!row.movieDetails.poster,"only supported fields and current history");
 ck((await api.commit(token,patch)).status==="invalid-plan","single use");
 const clean=()=>{row.movieDetails={imdbId:"tt0133093"};row.manualFields={title:true};art=null;};
 clean();let t=await api.prepare(id);row.movieDetails.description="Manual";ck((await api.commit(t,patch)).status==="changed","new description protected");
 clean();t=await api.prepare(id);row.manualFields.runtime=true;ck((await api.commit(t,patch)).status==="changed","new lock protected");
 clean();t=await api.prepare(id);row.nativePath="/films/replaced.mkv";ck((await api.commit(t,patch)).status==="changed","source replacement protected");
 clean();t=await api.prepare(id);art={manual:true,data:"existing"};ck((await api.commit(t,patch)).status==="changed","new art protected");
 clean();t=await api.prepare(id);ck((await api.commit(t,{...patch,patch:{runtime:99999}})).status==="no-safe-fields","invalid field refused");
 clean();t=await api.prepare(id);ck((await api.commit(t,patch,{signal:{aborted:true}})).status==="cancelled","cancel before write");
 clean();t=await api.prepare(id);abortNext=true;let rejected=false;try{await api.commit(t,patch);}catch(_){rejected=true;}ck(rejected&&writes===1&&notices===1,"aborted write no notification");
 clean();row.kind="tv";ck(await api.prepare(id)===null,"episode writes gated");
 row.kind="movie";row.userHidden=true;ck(await api.prepare(id)===null,"hidden excluded");
 ck((await api.commit({},patch)).status==="invalid-plan","forged token rejected");
 return n;
}
module.exports=suite;
if(require.main===module)suite(fs.readFileSync(path.resolve(__dirname,'../../docs/library-store.js'),'utf8')).then(n=>console.log(n+" movie transaction checks passed"),e=>{console.error(e);process.exitCode=1;});
