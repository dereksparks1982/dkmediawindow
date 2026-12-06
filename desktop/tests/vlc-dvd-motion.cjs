"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const host=fs.readFileSync(path.join(__dirname,"../codec-host.cjs"),"utf8"),ui=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const valid=new Function(host.slice(host.indexOf("function validDVDMotion("),host.indexOf("let dvdVM=null;"))+"return validDVDMotion")();
for(const [r,v] of [[{"displayAspect":"4:3"},true],[{"displayAspect":"16:9","clip":""},true],[{"displayAspect":null,"clip":"GkXfoA=="},true],[{"displayAspect":"1:1"},false],[{"displayAspect":null,"clip":"abc="},false],[{"displayAspect":null,"clip":"GkXfoA=x"},false],[{"displayAspect":null,"clip":12},false],[{"displayAspect":null,"clip":"GkXfoA="},false]])assert.equal(valid(r),v);
const policy=ui.match(/const vmActionDisabled=(.*?);\n/)[1],disabled=new Function("vmMenuActions","return "+policy)(new Set(["root","first-play"]));
for(const [a,r,v] of [["motion",null,true],["motion",{kind:"menu",still:true},true],["motion",{kind:"menu",still:false},false],["motion",{kind:"title"},true]])assert.equal(disabled(a,r),v);
console.log("DVD audiovisual menu: twelve fixtures passed");
