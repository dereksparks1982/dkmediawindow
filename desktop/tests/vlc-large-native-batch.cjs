"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),lib=read("desktop/library-host.cjs"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [lib,host,player])new vm.Script(src);
const api=new Function(lib.slice(lib.indexOf("const expandedAudioConversionProfiles="),lib.indexOf("// Original DK FLIC writer:"))+"return {expandedAudioConversionProfiles,historicalConversionProfiles,historicalConversionOptions}")();
for(const id of ["h26410","hevc10","h264rgb","vp8","vp910","theora","xvid","mjpeg444","raw444","raw42210","rawgbr10","pngvideo","j2kvideo","snow","asv1","asv2","msmpeg4v2","msmpeg4v3"]){const p=api.historicalConversionProfiles[id];assert(p.verifyAll&&p.verifyPixel);assert(api.historicalConversionOptions(p,0).includes(p.pixel));assert(player.includes(JSON.stringify(id)));}
for(const id of ["alaw","mulaw","imaadpcm","msadpcm","yamahaadpcm","imaqt","gsm","gsmms","speex","vorbis","opus","eac3","g722","caf32f","wav24","wav32f","alac","codec2"]){assert(api.expandedAudioConversionProfiles[id]);assert(player.includes(JSON.stringify(id)));}
assert.equal(api.historicalConversionProfiles.h264rgb.expectedPixel,"gbrp");
assert.equal(api.historicalConversionProfiles.theora.audio,"libvorbis");
const plan=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return restorationPlan")();
for(const [id,filter,graph] of [["motion-difference","tblend","tblend=all_mode=difference"],["edge-map","edgedetect","edgedetect=low=0.05:high=0.15"],["negative-image","negate","negate"],["pixel-blocks","pixelize","pixelize=w=12:h=12"],["light-trails","lagfun","lagfun=decay=0.95"],["vibrance","vibrance","vibrance=intensity=0.5"],["soft-focus","unsharp","unsharp=5:5:-1:5:5:0"]]){assert.deepEqual(plan({hasVideo:true},id,[filter]).filters,[graph]);assert.equal(plan({hasVideo:true},id,[]),null);assert(player.includes(JSON.stringify(id)));}
assert(lib.includes("canReopen(p)"));assert(lib.includes("historical.expectedPixel||historical.pixel"));console.log("PASS expanded native conversion and picture presets");
