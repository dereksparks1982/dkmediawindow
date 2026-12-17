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
const api={mixedTitles,tabTarget,librarySectionFolds,toggleSectionFold,titleSections};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKUnifiedLibrary=api;
})(typeof globalThis==="object"?globalThis:this);
