"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"../..",p),"utf8");
const host=read("desktop/library-host.cjs"),player=read("docs/player.js");
const start=host.indexOf("const conversionTextSubs="),end=host.indexOf("\n}",host.indexOf("function conversionTrackOptions("))+2;
assert(start>=0&&end>start);
const convert=Function(host.slice(start,end)+"\nreturn conversionTrackOptions;")();
const run=(codecs,fmt="mkv",sub=-3,copy=false)=>convert({tracks:[{index:0,type:"video"},...codecs.map((codec,i)=>({index:4+i*2,type:"subtitle",codec}))]},{subtitleTrack:sub},true,fmt,["-map","0","-sn"],copy);
const mixed=["hdmv_pgs_subtitle","mov_text","ass"];
assert.deepEqual(run(mixed),["-map","0:0","-map","0:4","-map","0:6","-map","0:8","-c:s:0","copy","-c:s:1","srt","-c:s:2","copy"]);
assert.deepEqual(run(mixed,"mkv",6).slice(-4),["-map","0:6","-c:s:0","srt"]);
assert.deepEqual(run(mixed,"mkv",-2),["-map","0:0"]);
assert.deepEqual(run(mixed,"mkv",-3,true).slice(-2),["-map","0:8"]);
assert.deepEqual(run(["ass","dvd_subtitle"]).slice(-2),["-c:s","copy"]);
assert.throws(()=>run(mixed,"mp4"),/incompatible/);
assert.throws(()=>run(["unknown"]),/incompatible/);
assert.throws(()=>run(mixed,"mkv",1),/unavailable/);
const text=JSON.parse(host.match(/const conversionTextSubs=new Set\((\[.*?\])\)/)[1]);
assert.deepEqual(text,JSON.parse(player.match(/const textSubs=new Set\((\[.*?\])\)/)[1]));
for(const c of text){
 assert.equal(run([c],"mp4").at(-1),"mov_text");
 assert.equal(run([c],"webm").at(-1),"webvtt");
 assert(["srt","copy"].includes(run([c]).at(-1)));
}
const side=require("../subtitle-sidecar.cjs");
assert.equal(side.choose("/tmp/film.mkv",["film.en.usf","other.usf"]).length,1);
assert(require("../../docs/subtitle-text.js").supportsFilename("film.USF"));
assert(read("docs/index.html").includes(".usf,"));
console.log("Subtitle mappings passed for",text.length,"text codecs");
