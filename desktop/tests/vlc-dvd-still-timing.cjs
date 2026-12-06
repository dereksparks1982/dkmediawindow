"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const h=fs.readFileSync(path.join(__dirname,"../codec-host.cjs"),"utf8"),u=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const valid=new Function(h.slice(h.indexOf("function validDVDStill("),h.indexOf("let dvdVM=null;"))+"return validDVDStill")();
const delay=new Function(u.slice(u.indexOf("    function vmStillDelay("),u.indexOf("    const scheduleVMStill="))+"return vmStillDelay")();
for(const [r,v,d] of [[{"kind":"menu","still":true,"stillRemainingMs":0},true,100],[{"kind":"menu","still":true,"stillRemainingMs":5000},true,5050],[{"kind":"menu","still":true,"stillRemainingMs":254000},true,254050],[{"kind":"menu","still":true,"stillRemainingMs":null},true,null],[{"kind":"menu","still":false,"stillRemainingMs":null},true,null],[{"kind":"menu","still":false,"stillRemainingMs":1},false,null],[{"kind":"menu","still":true,"stillRemainingMs":255000},false,null],[{"kind":"menu","still":true,"stillRemainingMs":-1},false,null],[{"kind":"menu","still":true},false,null],[{"kind":"menu","still":true,"stillRemainingMs":2.5},false,null]]){assert.equal(valid(r),v);assert.equal(delay(r),d);}
console.log("DVD authored still timing: ten fixtures passed");
