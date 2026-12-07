"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),os=require("node:os"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/library-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const p=new Function(host.slice(host.indexOf("const expandedAudioConversionProfiles="),host.indexOf("// Original DK FLIC writer:"))+"return expandedAudioConversionProfiles")();
const expected={"flac71_48":{"ext":"flac","muxer":"flac","encoder":"flac","codec":"flac","demuxer":"flac","extra":["-ac","8","-channel_layout","7.1","-ar","48000","-sample_fmt","s32","-bits_per_raw_sample","24"],"verifyAudio":{"rate":48000,"channels":8,"layout":"7.1","bits":24}},"flac71_96":{"ext":"flac","muxer":"flac","encoder":"flac","codec":"flac","demuxer":"flac","extra":["-ac","8","-channel_layout","7.1","-ar","96000","-sample_fmt","s32","-bits_per_raw_sample","24"],"verifyAudio":{"rate":96000,"channels":8,"layout":"7.1","bits":24}},"flac71_192":{"ext":"flac","muxer":"flac","encoder":"flac","codec":"flac","demuxer":"flac","extra":["-ac","8","-channel_layout","7.1","-ar","192000","-sample_fmt","s32","-bits_per_raw_sample","24"],"verifyAudio":{"rate":192000,"channels":8,"layout":"7.1","bits":24}},"wav71_24":{"ext":"wav","muxer":"wav","encoder":"pcm_s24le","codec":"pcm_s24le","demuxer":"wav","extra":["-ac","8","-channel_layout","7.1","-ar","48000","-sample_fmt","s32"],"verifyAudio":{"rate":48000,"channels":8,"layout":"7.1","bits":24}},"wav71_f32":{"ext":"wav","muxer":"wav","encoder":"pcm_f32le","codec":"pcm_f32le","demuxer":"wav","extra":["-ac","8","-channel_layout","7.1","-ar","96000","-sample_fmt","flt"],"verifyAudio":{"rate":96000,"channels":8,"layout":"7.1"}},"wv71":{"ext":"wv","muxer":"wv","encoder":"wavpack","codec":"wavpack","demuxer":"wv","extra":["-ac","8","-channel_layout","7.1","-ar","96000","-sample_fmt","s32p"],"verifyAudio":{"rate":96000,"channels":8,"layout":"7.1","bits":32}},"opus71":{"ext":"opus","muxer":"ogg","encoder":"libopus","codec":"opus","demuxer":"ogg","extra":["-ac","8","-channel_layout","7.1","-ar","48000","-sample_fmt","flt","-mapping_family","1","-b:a","512k"],"verifyAudio":{"rate":48000,"channels":8,"layout":"7.1"}},"alac71wide":{"ext":"m4a","muxer":"ipod","encoder":"alac","codec":"alac","demuxer":"mov","extra":["-ac","8","-channel_layout","7.1(wide)","-ar","96000","-sample_fmt","s32p"],"verifyAudio":{"rate":96000,"channels":8,"layout":"7.1(wide)","bits":24}}};
for(const [id,v] of Object.entries(expected)){assert.deepEqual(p[id],v);assert(player.includes(JSON.stringify(id)));}
const probe=host.slice(host.indexOf("function conversionTimecodeProbe("),host.indexOf("let conversionSource="));
assert(probe.includes(",flac,")||probe.includes(',flac"'));
if(process.argv.includes("--ffmpeg")){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-eight-channel-"));
 const run=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:30000});
 try{for(const [id,v] of Object.entries(expected)){
  const out=path.join(dir,id+"."+v.ext),e=v.verifyAudio;
  const tones=[220,330,440,55,550,660,770,880].map(n=>"0.1*sin(2*PI*"+n+"*t)").join("|");
  run(process.env.FFMPEG||"ffmpeg",["-v","error","-f","lavfi","-i","aevalsrc="+tones+":s="+e.rate+":c="+e.layout,"-t","0.3","-c:a",v.encoder,...v.extra,"-f",v.muxer,out]);
  run(process.env.FFMPEG||"ffmpeg",["-v","error","-xerror","-i",out,"-map","0:a:0","-f","null","-"]);
  const st=JSON.parse(run(process.env.FFPROBE||"ffprobe",["-v","error","-show_streams","-of","json",out])).streams;
  assert.equal(st.length,1);assert.equal(st[0].codec_name,v.codec);assert.equal(+st[0].sample_rate,e.rate);assert.equal(st[0].channels,e.channels);assert.equal(st[0].channel_layout,e.layout);if(e.bits)assert.equal(+st[0].bits_per_raw_sample,e.bits);
 }}finally{fs.rmSync(dir,{recursive:true,force:true});}
}
console.log("PASS eight-channel export profiles");
