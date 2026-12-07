"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/library-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const {historicalConversionProfiles:p,historicalConversionOptions:opts}=new Function(host.slice(host.indexOf("const expandedAudioConversionProfiles="),host.indexOf("// Original DK FLIC writer:"))+"return {historicalConversionProfiles,historicalConversionOptions}")();
for(const [id,expected] of Object.entries({"es_mjpeg":{"ext":"mjpg","muxer":"mjpeg","encoder":"mjpeg","codec":"mjpeg","pixel":"yuvj420p","demuxer":"mjpeg","extra":["-q:v","4"],"videoOnly":true,"verifyAll":true,"verifyPixel":true},"es_mpeg1":{"ext":"m1v","muxer":"mpeg1video","encoder":"mpeg1video","codec":"mpeg1video","pixel":"yuv420p","demuxer":"mpegvideo","extra":["-r","25","-q:v","4"],"videoOnly":true,"verifyAll":true,"verifyPixel":true},"es_mpeg2":{"ext":"m2v","muxer":"mpeg2video","encoder":"mpeg2video","codec":"mpeg2video","pixel":"yuv420p","demuxer":"mpegvideo","extra":["-r","25","-q:v","4"],"videoOnly":true,"verifyAll":true,"verifyPixel":true},"es_h264":{"ext":"h264","muxer":"h264","encoder":"libx264","codec":"h264","pixel":"yuv420p","demuxer":"h264","extra":["-preset","fast","-crf","23"],"videoOnly":true,"verifyAll":true,"verifyPixel":true},"es_hevc":{"ext":"hevc","muxer":"hevc","encoder":"libx265","codec":"hevc","pixel":"yuv420p","demuxer":"hevc","extra":["-preset","fast","-crf","23","-x265-params","pools=1:frame-threads=1:log-level=error"],"videoOnly":true,"verifyAll":true,"verifyPixel":true}})){
 assert.deepEqual(p[id],expected);
 const args=opts(p[id],0);assert(args.includes("-an"));assert(!args.includes("-c:a"));assert(!args.includes("0:a:0?"));assert(args.includes(expected.encoder));assert(args.includes(expected.muxer));assert(player.includes(JSON.stringify(id)));
}
const old=opts(p.wmv1,0);assert(old.includes("-c:a"));assert(old.includes("0:a:0?"));
console.log("PASS elementary video export profiles");
