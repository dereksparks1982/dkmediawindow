"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../library-home.js"),"utf8");new vm.Script(source);
const body=source.slice(source.indexOf("function dismissNextRecommendation("),source.indexOf("function dismissLibraryUpNext("));
const test=new Function("body",`let dismissedNext={},metroPools={},saved="",paints=0;const all=[],window={},seriesKey=x=>x.id,currentProgress=()=>0,nextDismissKey="test",localStorage={setItem:(k,v)=>saved=v},paintLibraryUpNext=()=>paints++,nextRecommendations=()=>[{row:{id:"e2"},reason:"e1|e2"},{row:{id:"b2"},reason:"b1|b2"}];`+body+`return {dismiss:dismissNextRecommendation,get:()=>({dismissedNext,saved,paints,metroPools})};`)(body);
assert.equal(test.dismiss({id:"e2"}),true);assert.equal(test.dismiss({id:"e2"}),false);assert.equal(test.dismiss({id:"unknown"}),false);
const result=test.get();assert.deepEqual(Object.keys(result.dismissedNext),["e1|e2"]);assert.deepEqual(JSON.parse(result.saved),result.dismissedNext);assert.equal(result.paints,1);assert.equal(result.metroPools,null);
assert(source.includes('if(command==="remove-next")return dismissNextRecommendation(row)'));
console.log("PASS Up Next shared recommendation dismissal");
