"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../..");
const s=fs.readFileSync(path.join(root,"docs/library-home.js"),"utf8"),t=fs.readFileSync(path.join(root,"docs/experimental.js"),"utf8");
new vm.Script(s);new vm.Script(t);
const part=(name,next)=>s.slice(s.indexOf("function "+name+"("),s.indexOf("function "+next+"("));
const source=part("currentProgress","coverShell")+part("continueStartStamp","compareContinueRecency")+s.slice(s.indexOf("function compareContinueRecency("),s.indexOf("// Both horizontal shelves"))+part("orderedContinueRows","shelfArrowTarget")+part("hasStartedMedia","nextRecommendations")+part("nextRecommendations","paintLibraryUpNext")+s.slice(s.indexOf("function selectContinueTileRows("),s.indexOf("window.DKContinueTileHead="));
const all=[{id:"e20",kind:"tv",series:"A",season:5,episode:20,position:0},{id:"e3",kind:"tv",series:"A",season:5,episode:3,position:50,sequenceStartedAt:100,continueSelectedAt:999},{id:"e4",kind:"tv",series:"A",season:5,episode:4,position:0},{id:"m",kind:"movie",position:60,sequenceStartedAt:200},{id:"e2",kind:"tv",series:"A",season:2,episode:7,position:25,sequenceStartedAt:300}];
const api=new Function("nativeBridge","all","visibleLibraryItem","seriesIdentity","legacyProgressById",source+";return {orderedContinueRows,selectContinueTileRows,nextRecommendations};")(true,all,()=>true,r=>r.series,new Map());
const ids=()=>api.orderedContinueRows().map(r=>r.id);
assert.deepEqual(ids(),["e2","m","e3"]);
assert.equal(api.selectContinueTileRows(api.orderedContinueRows())[0].id,"e2");
assert.equal(api.selectContinueTileRows(api.orderedContinueRows(),"episode-item:e2")[0].id,"m");
assert.equal(api.selectContinueTileRows(api.orderedContinueRows(),"episode-item:m",-1)[0].id,"e2");
assert.equal(api.selectContinueTileRows(api.orderedContinueRows(),"episode-item:e3")[0].id,"e2");
assert.ok(api.orderedContinueRows().every(r=>r.position>0));
all[4].completed=true;
assert.deepEqual(ids(),["m","e3"]);
assert.equal(api.nextRecommendations(all.slice(0,4),[],x=>x,x=>x.id,r=>r.position||0)[0].row.id,"e4");
all[1].completed=true;assert.deepEqual(ids(),["m"]);
assert.equal(api.selectContinueTileRows(api.orderedContinueRows(),"episode-item:m")[0].id,"m");
assert.ok(s.includes('if(id!=="resume"&&id!=="next"&&!previous&&'));
const rotate=t.slice(t.indexOf("function rotate()"),t.indexOf("let tvPreview="));
const calls=[],tileDue=new Map(),tiles=()=>[{id:"resume",live:true},{id:"next",live:true}];
const run=new Function("disposed","document","menu","drag","tiles","rotatingTiles","media","controlsVisible","nodes","arm","pending","tileDue","refreshOne",rotate+";rotate();");
const media=new Map([["resume",{key:"episode-item:m"}],["next",{key:"episode-item:e4"}]]);
for(let i=0;i<3;i++)run(false,{hidden:false,querySelector:()=>null},null,null,tiles,new Set(["resume","next"]),media,()=>false,new Map(),()=>{},new Set(),tileDue,x=>calls.push(x.id));
assert.deepEqual(calls,["next","next","next"]);
media.delete("resume");calls.length=0;
run(false,{hidden:false,querySelector:()=>null},null,null,tiles,new Set(["resume","next"]),media,()=>false,new Map(),()=>{},new Set(),tileDue,x=>calls.push(x.id));
assert.ok(calls.includes("resume"),"Empty tile can load the current head");
console.log("Continue Watching pinned history regression passed");

const history=[
{id:"a1",kind:"tv",series:"A",season:1,episode:1,position:30,sequenceStartedAt:300},
{id:"a2",kind:"tv",series:"A",season:1,episode:2,position:0},
{id:"b1",kind:"tv",series:"B",season:1,episode:1,completed:true,lastPlayed:200},
{id:"b2",kind:"tv",series:"B",season:1,episode:2,position:0},
{id:"c1",kind:"tv",series:"C",season:1,episode:1,position:0}
];
const recommendations=api.nextRecommendations(history,[],x=>x,x=>x.id,r=>r.position||0).map(x=>x.row);
assert.deepEqual(recommendations.map(r=>r.id),["a2","b2"]);
assert.equal(api.selectContinueTileRows(recommendations)[0].id,"a2");
assert.equal(api.selectContinueTileRows(recommendations,"episode-item:a2")[0].id,"b2");
assert.equal(api.selectContinueTileRows(recommendations,"episode-item:b2")[0].id,"a2");
assert.equal(api.selectContinueTileRows(recommendations,"episode-item:b2",-1)[0].id,"a2");
assert.ok(s.includes('id==="next"?selectContinueTileRows(nextTileRows(),previous,direction)'));
assert.ok(s.includes('new Set(id==="resume"||id==="next"?[]:exclude)'));
console.log("Independent Up Next viewing-history cycle regression passed");
