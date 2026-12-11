'use strict';
// Isolated source scaffold; deliberately not connected to live library routes.
module.exports = (function createEngine(){
  'use strict';
  const providers=Object.freeze([
    ['local','existing','local','identity,metadata,artwork'],
    ['cinemeta','existing','keyless','identity,metadata,artwork'],
    ['tvmaze','existing','keyless','identity,metadata,episodes,artwork'],
    ['streamx','partial','keyless','credits'],
    ['wikidata','partial','keyless','identity,metadata,credits'],
    ['metahub','existing','keyless','artwork'],
    ['apple','existing','keyless','metadata,artwork'],
    ['jellyfin','existing','local','identity,metadata,artwork'],
    ['tmdb','optional','token','identity,metadata,artwork'],
    ['cadrame','candidate','unverified','identity,fingerprints'],
    ['ofdb','candidate','unverified','identity,metadata,collections'],
    ['wikipedia','candidate','unverified','metadata'],
    ['commons','candidate','unverified','artwork']
  ].map(([id,status,access,caps])=>Object.freeze({id,status,access,capabilities:Object.freeze(caps.split(','))})));
  const idPatterns={imdb:/^tt\d{6,11}$/,tvmaze:/^[1-9]\d{0,11}$/,tmdb:/^[1-9]\d{0,11}$/,wikidata:/^Q[1-9]\d{0,13}$/};
  const fields=Object.freeze(['title','year','description','genres','cast','directors','runtime','rating','poster','backdrop','thumbnail','collection','episodeTitle']);
  const ranks=Object.freeze({local:100,cinemeta:80,tvmaze:75,wikidata:65,streamx:60,jellyfin:55,metahub:50,apple:45,tmdb:70,cadrame:60,ofdb:50,wikipedia:40,commons:40});
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function identity(input){
    if(!input||!['movie','series','episode'].includes(input.kind))throw new TypeError('Invalid media kind');
    const ids={};
    for(const [key,pattern] of Object.entries(idPatterns)){
      if(input.ids&&own(input.ids,key)){
        const v=String(input.ids[key]);
        if(!pattern.test(v))throw new TypeError('Invalid '+key+' ID');
        ids[key]=v;
      }
    }
    const out={kind:input.kind,ids};
    if(input.kind==='episode'){
      if(!Number.isSafeInteger(input.season)||input.season<0||!Number.isSafeInteger(input.episode)||input.episode<0)throw new TypeError('Invalid episode coordinates');
      if(!['aired','dvd','absolute'].includes(input.order))throw new TypeError('Episode ordering required');
      Object.assign(out,{season:input.season,episode:input.episode,order:input.order});
    }
    return out;
  }
  function compare(a,b){
    a=identity(a);b=identity(b);
    if(a.kind!==b.kind)return 'conflict';
    if(a.kind==='episode'&&(a.season!==b.season||a.episode!==b.episode||a.order!==b.order))return 'conflict';
    let shared=false;
    for(const key of Object.keys(a.ids)){
      if(!own(b.ids,key))continue;
      if(a.ids[key]!==b.ids[key])return 'conflict';
      shared=true;
    }
    return shared?'verified':'unverified';
  }
  function usable(field,v){
    if(v===null||v===undefined)return false;
    if(['year','runtime'].includes(field))return Number.isSafeInteger(v)&&v>0&&(field!=='year'||v>=1800&&v<=2200);
    if(['genres','cast','directors'].includes(field))return Array.isArray(v)&&v.length>0&&v.length<=500&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=500);
    if(['poster','backdrop','thumbnail'].includes(field))return typeof v==='string'&&v.length<=2000&&/^https:\/\//i.test(v);
    return typeof v==='string'&&v.trim().length>0&&v.length<=20000;
  }
  function reconcile(record,observations){
    const canonical=identity(record.identity);
    const values={},provenance={},locks={},rejected=[];
    for(const f of fields){
      if(own(record.values||{},f))values[f]=record.values[f];
      if(own(record.provenance||{},f))provenance[f]=record.provenance[f];
      if(record.locks?.[f]===true)locks[f]=true;
    }
    const candidates=[];
    for(const o of observations){
      if(!o||!own(ranks,o.provider)){rejected.push({provider:o?.provider||'unknown',reason:'unknown-provider'});continue;}
      if(!providers.some(p=>p.id===o.provider&&['existing','partial','optional'].includes(p.status))){rejected.push({provider:o.provider,reason:'disabled-provider'});continue;}
      let match;try{match=compare(canonical,o.identity);}catch(_){match='invalid';}
      if(match!=='verified'){rejected.push({provider:o.provider,reason:match});continue;}
      candidates.push(o);
    }
    // A shared canonical ID must not hide contradictory secondary mappings.
    for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++)if(compare(candidates[i].identity,candidates[j].identity)==='conflict'){
      rejected.push({provider:candidates[j].provider,reason:'cross-provider-conflict'});
      return {identity:canonical,values,provenance,locks,rejected};
    }
    candidates.sort((a,b)=>ranks[b.provider]-ranks[a.provider]||a.provider.localeCompare(b.provider));
    for(const o of candidates){
      for(const f of fields){
        if(locks[f]||usable(f,values[f])||(['poster','thumbnail','backdrop'].includes(f)&&values[f]==='existing-artwork')||!usable(f,o.values?.[f]))continue;
        const v=o.values[f];values[f]=Array.isArray(v)?v.slice():v;
        provenance[f]={provider:o.provider};
      }
    }
    return {identity:canonical,values,provenance,locks,rejected};
  }
  function plan({needed=[],available=[],signal,limit=3}={}){
    if(signal?.aborted)return [];
    const want=new Set(needed), ready=new Set(available);
    const n=Number.isSafeInteger(limit)?Math.min(4,Math.max(0,limit)):3;
    return providers.filter(p=>ready.has(p.id)&&['existing','partial'].includes(p.status)&&p.access!=='token'&&p.capabilities.some(c=>want.has(c))).slice(0,n).map(p=>p.id);
  }
  return Object.freeze({providers,fields,identity,compare,reconcile,plan});
})();
