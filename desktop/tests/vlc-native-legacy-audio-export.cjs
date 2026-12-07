"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),os=require("node:os"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/library-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const p=new Function(host.slice(host.indexOf("const expandedAudioConversionProfiles="),host.indexOf("// Original DK FLIC writer:"))+"return expandedAudioConversionProfiles")();
const expected={"legacy_adx":{"ext":"adx","muxer":"adx","encoder":"adpcm_adx","codec":"adpcm_adx","demuxer":"adx","extra":["-ac","2","-ar","44100"],"verifyAudio":{"rate":44100,"channels":2}},"legacy_alp":{"ext":"alp","muxer":"alp","encoder":"adpcm_ima_alp","codec":"adpcm_ima_alp","demuxer":"alp","extra":["-ac","1","-ar","22050"],"verifyAudio":{"rate":22050,"channels":1,"layout":"mono"}},"legacy_apm":{"ext":"apm","muxer":"apm","encoder":"adpcm_ima_apm","codec":"adpcm_ima_apm","demuxer":"apm","extra":["-ac","1","-ar","22050"],"verifyAudio":{"rate":22050,"channels":1,"layout":"mono"}},"legacy_argo":{"ext":"asf","muxer":"argo_asf","encoder":"adpcm_argo","codec":"adpcm_argo","demuxer":"argo_asf","extra":["-ac","1","-ar","22050"],"verifyAudio":{"rate":22050,"channels":1,"layout":"mono"}},"legacy_flash_adpcm":{"ext":"flv","muxer":"flv","encoder":"adpcm_swf","codec":"adpcm_swf","demuxer":"flv","extra":["-ac","2","-ar","22050"],"verifyAudio":{"rate":22050,"channels":2,"layout":"stereo"}},"legacy_nelly":{"ext":"flv","muxer":"flv","encoder":"nellymoser","codec":"nellymoser","demuxer":"flv","extra":["-ac","1","-ar","22050"],"verifyAudio":{"rate":22050,"channels":1,"layout":"mono"}},"legacy_voc":{"ext":"voc","muxer":"voc","encoder":"pcm_u8","codec":"pcm_u8","demuxer":"voc","extra":["-ac","1","-ar","8000"],"verifyAudio":{"rate":8000,"channels":1}},"legacy_smaf":{"ext":"mmf","muxer":"mmf","encoder":"adpcm_yamaha","codec":"adpcm_yamaha","demuxer":"mmf","extra":["-ac","1","-ar","8000"],"verifyAudio":{"rate":8000,"channels":1,"layout":"mono"}}};
for(const [id,v] of Object.entries(expected)){assert.deepEqual(p[id],v);assert(player.includes(JSON.stringify(id)));}
if(process.argv.includes("--ffmpeg")){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-legacy-audio-"));
 const run=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:30000});
 try{for(const [id,v] of Object.entries(expected)){
 const out=path.join(dir,id+"."+v.ext),e=v.verifyAudio;
 run(process.env.FFMPEG||"ffmpeg",["-v","error","-f","lavfi","-i","sine=frequency=440:sample_rate=48000:duration=1","-c:a",v.encoder,...v.extra,"-f",v.muxer,out]);
 run(process.env.FFMPEG||"ffmpeg",["-v","error","-xerror","-abort_on","empty_output","-protocol_whitelist","file","-i",out,"-map","0:a:0","-vn","-f","null","-"]);
 const st=JSON.parse(run(process.env.FFPROBE||"ffprobe",["-v","error","-protocol_whitelist","file","-format_whitelist","adx,alp,apm,argo_asf,flv,voc,mmf","-show_streams","-of","json",out])).streams;
 assert.equal(st.length,1);assert.equal(st[0].codec_name,v.codec);assert.equal(+st[0].sample_rate,e.rate);assert.equal(st[0].channels,e.channels);if(e.layout)assert.equal(st[0].channel_layout,e.layout);
 }}finally{fs.rmSync(dir,{recursive:true,force:true});}
}
console.log("PASS legacy audio export profiles");
