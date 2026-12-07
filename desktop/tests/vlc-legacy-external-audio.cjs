"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
new vm.Script(host);new vm.Script(player);
const a=host.indexOf("const externalAudioExtensions="),b=host.indexOf("function externalAudioRange(",a);
const api=new Function("path",host.slice(a,b)+"return {externalAudioExtensions,externalAudioDemuxers,externalAudioAllowed}")(path);
for(const ext of ["awb","qcp","mmf","gsm","voc","oma","aa3","at3","at9","shn","dsf","dff","dss","spx","ra","loas","m4r","g726","g729"])assert(api.externalAudioAllowed("track."+ext.toUpperCase()),ext);
for(const name of ["track.m3u","track.concat","track.exe","track","track.wav.exe"])assert(!api.externalAudioAllowed(name));
const accepted=player.match(/fileInput\.accept="audio\/\*,([^"]+)"/)[1].split(",").map(x=>x.slice(1));
assert.deepEqual(new Set(accepted),api.externalAudioExtensions);
for(const fmt of ["amr","qcp","mmf","gsm","voc","oma","shn","dsf","iff","dss","rm","loas"])assert(api.externalAudioDemuxers.split(",").includes(fmt));
assert(host.includes('"file,pipe","-format_whitelist",allowed'));
console.log("PASS legacy external soundtrack source policy and picker alignment");

for(const fmt of ["acm","ads","aea","afc","aix","bfstm","boa","bonk","brstm","fsb","hca","hcom","iss","kvag","mca","msf","mtaf","musx","nsp","rsd","sds","sdx","svag","vag","vpk","wady","wsd","xmd","xvag","xwma","spdif","g722","aptx","aptx_hd"]){assert(api.externalAudioAllowed("track."+fmt.toUpperCase()),fmt);assert(api.externalAudioDemuxers.split(",").includes(fmt),fmt);}
assert(api.externalAudioAllowed("track.aptxhd"));
console.log("PASS console, speech and digital audio extension policy");

for(const ext of ["8svx","svx","iff","sol","xa","epaf"])assert(api.externalAudioAllowed("track."+ext.toUpperCase()),ext);
for(const fmt of ["iff","sol","xa","epaf"])assert(api.externalAudioDemuxers.split(",").includes(fmt),fmt);
assert(!api.externalAudioAllowed("track.aud")); // Westwood AUD strict demux failure remains unresolved.
console.log("PASS Amiga and legacy soundtrack candidate policy");
