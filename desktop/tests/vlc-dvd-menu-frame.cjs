"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const model=src.match(/const vmActionDisabled=(.*?);\n/)[1];
const disabled=new Function("vmMenuActions","return "+model)(new Set(["root","first-play"]));
for(const [action,result,expected] of [["root",null,false],["refresh",null,true],["refresh",{"kind":"menu","still":false},false],["refresh",{"kind":"menu","still":true},true],["skip-still",{"kind":"menu","still":false},true],["skip-still",{"kind":"menu","still":true},false],["activate",{"kind":"menu","still":true,"highlight":{"button":1}},false],["activate",{"kind":"title"},true]])assert.equal(disabled(action,result),expected);
console.log("DVD menu frame control policy: 8 fixtures passed");
