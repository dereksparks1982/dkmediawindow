/* DK Media Window shared local Discover selection. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DKLocalDiscover=api;})(typeof window!=="undefined"?window:globalThis,function engine(){
 const eligible=r=>!!r?.id&&!r.missing&&!r.unavailable&&!r.userHidden&&!r.libraryExcluded&&!r.scopeExcluded&&!r.resetArchived&&!/(?:^|[ ._-])sample(?:[ ._-]|$)/i.test(r.filename||"");
 const stamp=r=>Math.max(Number(r.lastPlayed)||0,Number(r.sequenceStartedAt)||0,Number(r.watchedChangedAt)||0);
 const started=(r,progress)=>!!r.completed||progress(r)>0||Number(r.watchedSeconds)>0||Number(r.sequenceStartedAt)>Number(r.watchResetAt||0);
 const valid=r=>Number.isInteger(Number(r.season))&&Number(r.season)>0&&Number.isInteger(Number(r.episode))&&Number(r.episode)>0;
 const compare=(a,b)=>Number(a.season)-Number(b.season)||Number(a.episode)-Number(b.episode);
 const chronological=(rows,progress)=>{const slots=new Map();for(const r of rows.filter(valid).sort((a,b)=>compare(a,b)||String(a.id).localeCompare(String(b.id)))){const k=Number(r.season)+":"+Number(r.episode),old=slots.get(k);if(!old||Number(started(r,progress))>Number(started(old,progress))||started(r,progress)&&stamp(r)>stamp(old))slots.set(k,r);}return [...slots.values()];};
 const progressDefault=r=>Number(r.position)||0;
 function episode(rows,progress=progressDefault){const ordered=chronological(rows,progress),last=ordered.filter(r=>started(r,progress)).sort((a,b)=>stamp(b)-stamp(a)||compare(b,a))[0];if(!last)return ordered[0]||null;if(!last.completed)return last;return ordered.slice(ordered.indexOf(last)+1).find(r=>!r.completed)||ordered.find(r=>!r.completed)||ordered[0]||null;}
 function next(rows,current,seriesKey,progress=progressDefault){if(!current||current.kind!=="tv"||!valid(current))return null;const identity=seriesKey(current);if(!identity)return null;return chronological(rows.filter(r=>eligible(r)&&r.kind==="tv"&&seriesKey(r)===identity),progress).find(r=>compare(r,current)>0)||null;}
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
 function build(rows,{seriesKey,movieKey=r=>r.id,preferred=a=>a,progress=progressDefault,accept=()=>true,seed="0"}={}){
  const groups=new Map();for(const r of rows){if(!eligible(r)||!accept(r)||!["movie","tv"].includes(r.kind))continue;const identity=r.kind==="tv"?seriesKey(r):movieKey(r)||r.id;if(!identity)continue;const key=(r.kind==="tv"?"tv:":"movie:")+identity;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const pool=[];for(const [key,group] of groups){const row=group[0].kind==="tv"?episode(group,progress):preferred(group.slice().sort((a,b)=>Number(b.size||0)-Number(a.size||0)||String(a.id).localeCompare(String(b.id))))[0];if(row)pool.push({key,row});}
  return pool.sort((a,b)=>hash(seed+"|"+a.key)-hash(seed+"|"+b.key)||a.key.localeCompare(b.key));
 }
 function seed(refresh=false){const key=globalThis.DKProfile?.key("dk-media-window.discover.seed.v1")||"dk-media-window.discover.seed.v1";try{let value=localStorage.getItem(key);if(refresh||!value){value=String(Date.now())+":"+String(Math.random());localStorage.setItem(key,value);}return value;}catch(_){return "0";}}
 function pick(pool,previous,exclude=[]){const start=pool.findIndex(x=>x.key===previous),blocked=new Set(exclude);for(let i=1;i<=pool.length;i++){const x=pool[(start+i)%pool.length];if(!blocked.has(x.key))return x;}return null;}
 function seriesQueue(rows,current,seriesKey,progress=progressDefault){
  if(!current||current.kind!=="tv"||!valid(current)||!eligible(current))return [];
  const identity=seriesKey(current);if(!identity)return [];
  const same=rows.filter(r=>eligible(r)&&r.kind==="tv"&&seriesKey(r)===identity&&valid(r));
  const slot=r=>Number(r.season)+":"+Number(r.episode);
  const ordered=chronological(same,progress).filter(r=>slot(r)!==slot(current));
  // Retain the exact playing edition/file even when another version has history.
  return [...ordered,current].sort(compare);
 }
 return Object.freeze({eligible,episode,next,seriesQueue,build,seed,pick});
});
