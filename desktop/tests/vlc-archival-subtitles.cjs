"use strict";
const assert=require("node:assert/strict"),api=require("../../docs/subtitle-text.js"),sidecar=require("../subtitle-sidecar.cjs");
const cases=[
 ["film.psb","{0:0:1}{0:00:03}One|Two","00:00:01.000 --> 00:00:03.000\nOne\nTwo"],
 ["film.dks","[00:00:01]One[br]Two\n[00:00:03]","00:00:01.000 --> 00:00:03.000\nOne\nTwo"],
 ["film.sub","******** START SCRIPT ********\n[DELAY]\n2\n[00:00:01]\nOne\n[00:00:03]\n\n","00:00:03.000 --> 00:00:05.000\nOne"],
 ["film.sub","******** START SCRIPT ********\n[DELAY]\n-2\n[00:00:01]\nOne\n[00:00:04]\n\n","00:00:00.000 --> 00:00:02.000\nOne"],
 ["film.sub","{0:00:01}{0:00:02}<b>A</b> & B","A &amp; B"],
 ["film.txt","[00:00:01]One\n[00:00:02]","00:00:01.000 --> 00:00:02.000\nOne"],
 ["film.sub","{25}{50}MicroDVD","00:00:01.000 --> 00:00:02.000\nMicroDVD"]
];
for(const [filename,input,expected] of cases)assert(api.toWebVTT(input,filename,{fps:25}).includes(expected),filename);
for(const [filename,input] of [["x.psb","8BPS binary"],["x.psb","{0:00:03}{0:00:01}bad"],["x.dks","[00:77:02]bad"],["x.sub","******** START SCRIPT ********\n[DELAY]\nnot-a-number\n[00:00:01]\nOne"]])assert.throws(()=>api.toWebVTT(input,filename));
for(const [filename,input,expected] of [["x.psb","8BPS\0binary",false],["x.psb",cases[0][1],true],["x.dks",cases[1][1],true],["x.sub",cases[2][1],true],["x.sub","\0binary",false]])assert.equal(sidecar.ambiguousTextSubtitle(filename,Buffer.from(input)),expected);
assert.deepEqual(sidecar.choose("/films/Test.mkv",["Test.psb","Test.en.dks","Test.srt"]).map(x=>x.name),["Test.srt","Test.psb","Test.en.dks"]);
console.log("PASS archival subtitle fixtures");
