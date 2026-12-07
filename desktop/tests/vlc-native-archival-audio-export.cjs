"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),os=require("node:os"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/library-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const p=new Function(host.slice(host.indexOf("const expandedAudioConversionProfiles="),host.indexOf("// Original DK FLIC writer:"))+"return expandedAudioConversionProfiles")();
const expected={"aifc32be":{"ext":"aifc","muxer":"aiff","encoder":"pcm_f32be","codec":"pcm_f32be","demuxer":"aiff","extra":["-ar","96000","-ac","2"],"verifyAudio":{"rate":96000,"channels":2}},"aifc64be":{"ext":"aifc","muxer":"aiff","encoder":"pcm_f64be","codec":"pcm_f64be","demuxer":"aiff","extra":["-ar","96000","-ac","2"],"verifyAudio":{"rate":96000,"channels":2}},"wav64pcm":{"ext":"wav","muxer":"wav","encoder":"pcm_s64le","codec":"pcm_s64le","demuxer":"wav","extra":["-ar","48000","-ac","2"],"verifyAudio":{"rate":48000,"channels":2,"layout":"stereo"}},"au32float":{"ext":"au","muxer":"au","encoder":"pcm_f32be","codec":"pcm_f32be","demuxer":"au","extra":["-ar","48000","-ac","2"],"verifyAudio":{"rate":48000,"channels":2}},"au64float":{"ext":"au","muxer":"au","encoder":"pcm_f64be","codec":"pcm_f64be","demuxer":"au","extra":["-ar","48000","-ac","2"],"verifyAudio":{"rate":48000,"channels":2}},"caf_alaw":{"ext":"caf","muxer":"caf","encoder":"pcm_alaw","codec":"pcm_alaw","demuxer":"caf","extra":["-ar","8000","-ac","1"],"verifyAudio":{"rate":8000,"channels":1,"layout":"mono"}},"caf_mulaw":{"ext":"caf","muxer":"caf","encoder":"pcm_mulaw","codec":"pcm_mulaw","demuxer":"caf","extra":["-ar","8000","-ac","1"],"verifyAudio":{"rate":8000,"channels":1,"layout":"mono"}},"caf_ima":{"ext":"caf","muxer":"caf","encoder":"adpcm_ima_qt","codec":"adpcm_ima_qt","demuxer":"caf","extra":["-ar","44100","-ac","2"],"verifyAudio":{"rate":44100,"channels":2,"layout":"stereo"}},"speech_g723":{"ext":"g723_1","muxer":"g723_1","encoder":"g723_1","codec":"g723_1","demuxer":"g723_1","extra":["-ar","8000","-ac","1"],"verifyAudio":{"rate":8000,"channels":1,"layout":"mono"}},"wav_dfpwm":{"ext":"wav","muxer":"wav","encoder":"dfpwm","codec":"dfpwm","demuxer":"wav","extra":["-ar","48000","-ac","1"],"verifyAudio":{"rate":48000,"channels":1,"layout":"mono"}},"aac_latm":{"ext":"latm","muxer":"latm","encoder":"aac","codec":"aac_latm","demuxer":"loas","extra":["-ar","48000","-ac","2"],"verifyAudio":{"rate":48000,"channels":2,"layout":"stereo"}}};
for(const [id,v] of Object.entries(expected)){assert.deepEqual(p[id],v);assert(player.includes(JSON.stringify(id)));}
const whitelist=host.match(/function conversionTimecodeProbe\(file\)\{[\s\S]*?"-format_whitelist","([^"]+)"/)[1];
for(const v of Object.values(expected))assert(whitelist.split(",").includes(v.demuxer));
if(process.argv.includes("--ffmpeg")){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-archival-audio-"));
 const run=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:30000});
 try{for(const [id,v] of Object.entries(expected)){
 const out=path.join(dir,id+"."+v.ext),e=v.verifyAudio;
 run(process.env.FFMPEG||"ffmpeg",["-v","error","-f","lavfi","-i","sine=frequency=440:sample_rate=48000:duration=1","-c:a",v.encoder,...v.extra,"-f",v.muxer,out]);
 run(process.env.FFMPEG||"ffmpeg",["-v","error","-xerror","-abort_on","empty_output","-protocol_whitelist","file","-i",out,"-map","0:a:0","-vn","-f","null","-"]);
 const st=JSON.parse(run(process.env.FFPROBE||"ffprobe",["-v","error","-protocol_whitelist","file","-format_whitelist",whitelist,"-show_streams","-of","json",out])).streams;
 assert.equal(st.length,1);assert.equal(st[0].codec_name,v.codec);assert.equal(+st[0].sample_rate,e.rate);assert.equal(st[0].channels,e.channels);if(e.layout)assert.equal(st[0].channel_layout,e.layout);
 }}finally{fs.rmSync(dir,{recursive:true,force:true});}
}
console.log("PASS archival audio export profiles");
