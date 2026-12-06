"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),library=read("desktop/library-host.cjs"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [library,host,player])new vm.Script(src);
const api=new Function(library.slice(library.indexOf("const expandedAudioConversionProfiles="),library.indexOf("// Original DK FLIC writer:"))+"return {expandedAudioConversionProfiles,historicalConversionProfiles,historicalConversionOptions}")();
for(const id of ["raw420","rawnv12","raw422","rawyuy2","rawuyvy","rawrgb","raw32","raw42010","rawgray","rawv210","rawr210","aomav1","mjpeg422"]){const p=api.historicalConversionProfiles[id];assert(p.verifyPixel&&p.verifyAll);assert(api.historicalConversionOptions(p,0).includes(p.pixel));assert(player.includes(JSON.stringify(id)));}
for(const id of ["mp2-twolame","mp3-shine","aiff24","au16","caf24","ac3","wavpack","tta","aes3"]){assert(api.expandedAudioConversionProfiles[id]);assert(player.includes(JSON.stringify(id)));}
const choose=new Function(host.slice(host.indexOf("const modernVideoDecoders="),host.indexOf("let modernDecoderInventory="))+"return modernDecoder")();
assert.equal(choose("av1"," V..... libaom-av1 AV1\n V..... libdav1d AV1"),"libdav1d");assert.equal(choose("av1"," V..... libaom-av1 AV1"),"libaom-av1");assert.equal(choose("av1"," V..... av1 AV1"),"av1");assert.equal(choose("av1",""),null);
assert(library.includes("Output pixel format or codec differs"));assert(library.includes("Output audio codec differs"));assert(host.includes('info.videoCodec==="av1"&&!hardware'));console.log("PASS native format profile and decoder policy");
