"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const live=read("docs/live-tv.js"),home=read("docs/library-home.js"),player=read("docs/player.js");
for(const src of [live,home,player])new vm.Script(src);
const source=live.slice(live.indexOf("async function metroPlayingRadioArtwork("),live.indexOf("async function metroRadioTile("));
const validRadioArt=src=>typeof src==="string"&&/^data:image\/(?:png|jpeg|webp|gif|avif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(src);
(async()=>{
 const calls=[],cache=new Map(),rows=[{internetRadio:true,id:"rb:wrong",logo:"https://wrong.invalid/logo"},{internetRadio:true,id:"rb:right",logo:"https://right.invalid/logo"}];
 const bridge={virtualTV:async(...a)=>{calls.push(a);return "data:image/png;base64,AAAA";},liveTvResource:async(...a)=>{calls.push(a);return {mime:"image/jpeg",base64:"AAAA"};}};
 const lookup=new Function("bridge","validRadioArt","allRadioRows","loadWorldRadio","validURL","logoCache",source+"return metroPlayingRadioArtwork")(bridge,validRadioArt,()=>rows,async()=>{},x=>x,cache);
 assert.equal(await lookup("rb:right"),"data:image/jpeg;base64,AAAA");assert.deepEqual(calls,[["https://right.invalid/logo","logo"]]);
 assert.equal(await lookup("rb:right"),"data:image/jpeg;base64,AAAA");assert.equal(calls.length,1);
 assert.equal(await lookup("rb:unknown"),"");assert.equal(calls.length,1);
 assert.equal(await lookup("local-radio"),"data:image/png;base64,AAAA");assert.deepEqual(calls[1],["radio-artwork","local-radio"]);
 assert(home.includes("metroPlayingRadioArtwork(p.radioStationId)"));assert(home.includes("latest.radioStationId!==p.radioStationId||latest.key!==p.key"));
 console.log("PASS exact radio Player tile artwork");
})().catch(e=>{console.error(e);process.exitCode=1;});
