"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),os=require("node:os"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const source of [host,player])new vm.Script(source);
const a=host.indexOf("const externalAudioExtensions="),b=host.indexOf("let externalAudioInventoryPromise",a);
const api=new Function("path","EXTERNAL_AUDIO_SECONDS",host.slice(a,b)+"return {externalAudioExtensions,externalAudioDemuxers,externalAudioAllowed,externalAudioProbeInfo}")(path,21600);
const accepted=player.match(/fileInput\.accept="audio\/\*,([^"]+)"/)[1].split(",").map(x=>x.slice(1));
assert.deepEqual(new Set(accepted),api.externalAudioExtensions);
for(const ext of ["adx","alp","apm","rso","sox","w64","sf","ast","sbc","mod","xm","s3m","it","669","mtm","stm","ult","med","okt","far","nsf","nsfe","spc","gbs","gym","hes","kss","sap","vgm","vgz","ay","mpc","mp+","mpp","asf","flv"])assert(api.externalAudioAllowed("sample."+ext.toUpperCase()),ext);
for(const name of ["track.m3u","track.concat","track.exe","track.wav.exe"])assert(!api.externalAudioAllowed(name));
const rows=[["adx","adx","adpcm_adx",44100,2],["alp","alp","adpcm_ima_alp",22050,1],["apm","apm","adpcm_ima_apm",22050,1],["argo_asf","asf","adpcm_argo",22050,1],["rso","rso","pcm_u8",8000,1],["sox","sox","pcm_s32le",48000,2],["w64","w64","pcm_s24le",48000,2],["ircam","sf","pcm_f32le",48000,2],["ast","ast","pcm_s16be_planar",32000,2],["sbc","sbc","sbc",48000,2],["flv","flv","nellymoser",22050,1]];
if(process.argv.includes("--ffmpeg")){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-legacy-soundtracks-"));
 const run=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:30000});
 const ff=process.env.FFMPEG||"ffmpeg",probe=process.env.FFPROBE||"ffprobe";
 const convert=(input,fmt)=>{
  const allowed=api.externalAudioDemuxers.split(",");assert(allowed.includes(fmt));
  api.externalAudioProbeInfo(run(probe,["-v","error","-protocol_whitelist","file,pipe","-format_whitelist",fmt,"-show_entries","stream=codec_type,codec_name:format=format_name,duration","-of","json",input]),allowed);
  const out=input+".ogg";run(ff,["-v","error","-y","-xerror","-protocol_whitelist","file,pipe","-format_whitelist",fmt,"-i",input,"-map","0:a:0","-vn","-sn","-dn","-t","2","-c:a","libopus","-ac","2","-ar","48000","-f","ogg",out]);
  assert(+run(probe,["-v","error","-show_entries","format=duration","-of","csv=p=0",out])>0);
 };
 try{for(const [mux,ext,codec,rate,channels] of rows){const input=path.join(dir,mux+"."+ext);run(ff,["-v","error","-y","-f","lavfi","-i","sine=frequency=440:duration=1:sample_rate=48000","-c:a",codec,"-ar",String(rate),"-ac",String(channels),"-f",mux,input]);convert(input,mux);}
  const mod=Buffer.alloc(1084+1024+32);mod.write("DK TEST MOD",0);mod.writeUInt16BE(16,42);mod[45]=64;mod.writeUInt16BE(16,48);mod[950]=1;mod.write("M.K.",1080);Buffer.from([1,172,16,0]).copy(mod,1084);mod.fill(32,mod.length-32,mod.length-16);mod.fill(224,mod.length-16);const modPath=path.join(dir,"tone.mod");fs.writeFileSync(modPath,mod);convert(modPath,"libopenmpt");
  const cmds=Buffer.from([0x50,0x80,0x50,0x10,0x50,0x90,0x61,0x44,0xac,0x66]),h=Buffer.alloc(64);h.write("Vgm ");h.writeUInt32LE(h.length+cmds.length-4,4);h.writeUInt32LE(0x150,8);h.writeUInt32LE(3579545,12);h.writeUInt32LE(44100,0x18);h.writeUInt32LE(12,0x34);const vgmPath=path.join(dir,"tone.vgm");fs.writeFileSync(vgmPath,Buffer.concat([h,cmds]));convert(vgmPath,"libgme");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
console.log("PASS legacy soundtrack and game music source policy");
