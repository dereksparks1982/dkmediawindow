"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../docs/player.js"),"utf8");
const code=src.slice(src.indexOf("  const isLiveTeletext="),src.indexOf("  const nativeSubtitleAvailable="));
const api=new Function(code+"return {isRecordedTeletext,isBitmapTeletext}")();
const track={codec:"dvb_teletext"};
for(const [item,expected] of [[{kind:"network"},true],[{kind:"file",file:{},teletextBitmap:true},true],[{kind:"file",file:{}},false],[{kind:"file",file:{dvdToken:"disc"},teletextBitmap:true},false],[{kind:"file",teletextBitmap:true},false]])assert.equal(Boolean(api.isBitmapTeletext(item,track)),expected);
console.log("Recorded teletext rendering routing passed");
