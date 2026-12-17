/* Pure catalogue view: no writes or new identity rules. */
(function(root){
"use strict";
function mixedTitles(rows,{movieKey,seriesKey,preferred}){const films=new Map(),shows=new Map();for(const row of rows){if(row.kind==="movie"){const key=movieKey(row)||row.id;const group=films.get(key)||[];group.push(row);films.set(key,group);}else if(row.kind==="tv"){const key=seriesKey(row)||row.id;const old=shows.get(key);if(!old||((old.missing||old.unavailable)&&!row.missing&&!row.unavailable))shows.set(key,row);}}return [...Array.from(films.values(),g=>preferred(g)?.[0]||g[0]),...shows.values()];}
function tabTarget(key,index,count){if(!Number.isInteger(index)||!Number.isInteger(count)||count<1||index<0||index>=count)return null;switch(key){case "ArrowRight":return(index+1)%count;case "ArrowLeft":return(index+count-1)%count;case "Home":return 0;case "End":return count-1;default:return null;}}
// Presentation only. The combined catalogue stays available, with its
// duplicate grid collapsed initially so Movies and TV are directly accessible.
function librarySectionFolds(raw){return {all:raw?.all!==false,movie:raw?.movie===true,tv:raw?.tv===true};}
function toggleSectionFold(raw,key){const next=librarySectionFolds(raw);if(Object.hasOwn(next,key))next[key]=!next[key];return next;}
function titleSections(cards){return {all:cards,movie:cards.filter(r=>r.kind==="movie"),tv:cards.filter(r=>r.kind==="tv")};}
// Discovery lanes never change playback state, and use actual catalogue
// admission dates rather than file modification dates or scan timestamps.
const shelfLabels={added:"Recently Added",released:"Recently Released",aired:"Recently Aired",start:"Start Watching",rediscover:"Rediscover",rated:"Top Rated",director:"By Director",genre:"By Genre",collection:"Collection Shelf"};
const shelfKeys=Object.keys(shelfLabels),day=86400000;
function shelfPreferences(raw){
 const order=[...new Set((Array.isArray(raw?.order)?raw.order:[]).filter(k=>shelfKeys.includes(k)))];
 for(const k of shelfKeys)if(!order.includes(k))order.push(k);
 return {order,hidden:Object.fromEntries(order.map(k=>[k,raw?.hidden?.[k]===true])),folded:Object.fromEntries(order.map(k=>[k,raw?.folded?.[k]!==false])),director:String(raw?.director||"").slice(0,120),genre:String(raw?.genre||"").slice(0,120),collection:String(raw?.collection||"").slice(0,180)};
}
function knownDate(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(v))return 0;const day=v.slice(0,10),n=Date.parse(day+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===day?n:0;}
function discoveryShelves(rows,allRows,cards,options){
 const {identity,progress,details,rating,preferred=g=>g[0],collectionIds=new Set(),now=Date.now(),prefs=shelfPreferences(null)}=options;
 const groups=new Map();
 for(const r of allRows){const k=identity(r);let g=groups.get(k);if(!g)groups.set(k,g=[]);g.push(r);}
 const actual=r=>Math.max(Number(r.lastPlayed)||0,Number(r.sequenceStartedAt)||0);
 const available=r=>!r.missing&&!r.unavailable&&!r.userHidden&&!r.scopeExcluded&&!r.resetArchived;
 const matches=new Set(rows.filter(available).map(r=>r.id));
 const active=cards.filter(available),stats=new Map();
 for(const r of active){const g=groups.get(identity(r))||[r],local=g.filter(x=>matches.has(x.id));stats.set(r.id,{added:Math.max(0,...local.map(x=>Number(x.firstAddedAt)||0)),played:Math.max(0,...g.map(actual)),started:g.some(x=>actual(x)>0||progress(x)>2||x.completed===true),unfinished:g.some(x=>x.completed!==true)});}
 const recent=(n,days)=>n>0&&n<=now&&now-n<=days*day;
 const sorted=(list,score)=>list.slice().sort((a,b)=>score(b)-score(a)||String(a.id).localeCompare(String(b.id)));
 const filmDate=r=>knownDate(details(r).releaseDate),airDate=r=>knownDate(r.episodeDetails?.releaseDate||r.episodeDetails?.airDate);
 const matchesValue=(values,value)=>!!value&&(Array.isArray(values)?values:[values]).some(x=>String(x||"").trim().toLowerCase()===value.trim().toLowerCase());
 const airingSlots=new Map();for(const r of rows){if(r.kind!=="tv"||!available(r)||!(Number(r.episode)>0)||!recent(airDate(r),90))continue;const k=identity(r)+":"+r.season+":"+r.episode;const g=airingSlots.get(k)||[];g.push(r);airingSlots.set(k,g);}
 const results={
   added:sorted(active.filter(r=>recent(stats.get(r.id).added,90)),r=>stats.get(r.id).added),
   released:sorted(active.filter(r=>r.kind==="movie"&&recent(filmDate(r),365)),filmDate),
   aired:sorted([...airingSlots.values()].map(preferred).filter(Boolean),airDate),
   start:active.filter(r=>!stats.get(r.id).started),
   rediscover:sorted(active.filter(r=>{const s=stats.get(r.id);return s.played>0&&now-s.played>=30*day&&s.unfinished;}),r=>stats.get(r.id).played),
   rated:sorted(active.filter(r=>rating(r)>=7),rating),
   director:sorted(active.filter(r=>r.kind==="movie"&&matchesValue(details(r).directors||details(r).director,prefs.director)),rating),
   genre:sorted(active.filter(r=>matchesValue(details(r).genres,prefs.genre)),rating),
   collection:active.filter(r=>collectionIds.has(r.id))
 };
 return results;
}
const api={mixedTitles,tabTarget,librarySectionFolds,toggleSectionFold,titleSections,shelfLabels,shelfPreferences,discoveryShelves,knownDate};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKUnifiedLibrary=api;
})(typeof globalThis==="object"?globalThis:this);
