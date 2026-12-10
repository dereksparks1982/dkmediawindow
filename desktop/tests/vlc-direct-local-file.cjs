"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm");
const root=path.resolve(__dirname,"../..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const h=read("desktop/codec-host.cjs"),pre=read("desktop/codec-preload.cjs"),worker=read("docs/continuous-disc-vlc.py");
new vm.Script(h);new vm.Script(pre);
const open=new Function("fs","Buffer",h.slice(h.indexOf("function nativeContainer("),h.indexOf("async function continuousFileStart("))+"return openDirectVideo")(fs,Buffer);
const openAudio=new Function("fs","Buffer",h.slice(h.indexOf("function nativeAudioContainer("),h.indexOf("async function continuousFileStart("))+"return openDirectAudio")(fs,Buffer);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"dk-direct-mkv-"));
try{
 const good=path.join(temp,"good.mkv"),bad=path.join(temp,"bad.mkv"),link=path.join(temp,"link.mkv"),wrong=path.join(temp,"wrong.txt");
 fs.writeFileSync(good,Buffer.from([0x1a,0x45,0xdf,0xa3,1,2,3,4]));
 fs.writeFileSync(bad,"#EXTM3U");fs.copyFileSync(good,wrong);fs.symlinkSync(good,link);
 const {fd,container}=open(good);assert.equal(container,"ebml");
 try{const data=Buffer.alloc(4);assert.equal(fs.readSync(fd,data,0,4,null),4);assert.equal(data.readUInt32BE(0),0x1a45dfa3);}finally{fs.closeSync(fd);}
 for(const name of [bad,link,wrong,temp])assert.throws(()=>open(name));
 const ts=Buffer.alloc(400);ts[0]=ts[188]=ts[376]=0x47;
 const m2ts=Buffer.alloc(400);m2ts[4]=m2ts[196]=m2ts[388]=0x47;
 const ogg=Buffer.alloc(27);ogg.write("OggS");
 const flv=Buffer.from("464c56010500000009","hex");
 const formats=[
  ["video.webm",Buffer.from("1a45dfa3","hex"),"ebml"],
  ["video.mp4",Buffer.from("00000018667479706d703432","hex"),"isobmff"],
  ["video.mov",Buffer.from("000000087769646500000000","hex"),"isobmff"],
  ["video.avi",Buffer.from("524946461000000041564920","hex"),"avi"],
  ["video.ogv",ogg,"ogg"],["video.flv",flv,"flv"],
  ["video.wmv",Buffer.from("3026b2758e66cf11a6d900aa0062ce6c","hex"),"asf"],
  ["video.mpg",Buffer.from("000001ba","hex"),"mpeg-ps"],
  ["video.ts",ts,"mpeg-ts"],["video.m2ts",m2ts,"mpeg-ts"],
  ["video.mxf",Buffer.from("060e2b34020501010d010201","hex"),"mxf"]
 ];
 for(const [name,data,kind] of formats){
  const file=path.join(temp,name);fs.writeFileSync(file,data);
  const result=open(file);try{assert.equal(result.container,kind);}finally{fs.closeSync(result.fd);}
  fs.writeFileSync(file,"#EXTM3U\nhttps://example.invalid/stream");assert.throws(()=>open(file));
 }
 const voc=Buffer.alloc(26);voc.write("Creative Voice File\x1a","ascii");voc.writeUInt16LE(26,20);
 const audioFormats=[
  ["sample.mka",Buffer.from("1a45dfa3","hex"),"matroska-audio"],
  ["sample.caf",Buffer.from("6361666600010000","hex"),"caf"],
  ["sample.tta",Buffer.concat([Buffer.from("TTA1"),Buffer.alloc(18)]),"tta"],
  ["sample.tak",Buffer.from("7442614b00000000","hex"),"tak"],
  ["sample.voc",voc,"voc"],
  ["sample.amr",Buffer.from("#!AMR\n"),"amr-nb"],
  ["sample.awb",Buffer.from("#!AMR-WB\n"),"amr-wb"],
  ["sample.ac3",Buffer.from("0b770000004000","hex"),"ac3"],
  ["sample.eac3",Buffer.from("0b77000f008000","hex"),"eac3"],
  ["sample.ec3",Buffer.from("0b77000f008000","hex"),"eac3"]
 ];
 for(const [name,data,kind] of audioFormats){
  const file=path.join(temp,name);fs.writeFileSync(file,data);
  const result=openAudio(file);try{assert.equal(result.container,kind);}finally{fs.closeSync(result.fd);}
  fs.writeFileSync(file,"#EXTM3U\nhttps://example.invalid/stream");assert.throws(()=>openAudio(file));
  fs.writeFileSync(file,data.subarray(0,3));assert.throws(()=>openAudio(file));
 }
 const wrongAc3=path.join(temp,"wrong.ac3");fs.writeFileSync(wrongAc3,Buffer.from("0b77000f008000","hex"));assert.throws(()=>openAudio(wrongAc3));
 const wrongAmr=path.join(temp,"wrong.amr");fs.writeFileSync(wrongAmr,Buffer.from("#!AMR-WB\n"));assert.throws(()=>openAudio(wrongAmr));
 const mismatch=path.join(temp,"wrong.mp4");fs.writeFileSync(mismatch,Buffer.from("1a45dfa3","hex"));assert.throws(()=>open(mismatch));
 assert(h.includes("continuous-file-start"));
 assert(pre.includes('ipcRenderer.invoke("dk-codec:continuous-file-start",value,rect)'));
 assert(worker.includes("media = instance.media_new_fd(3) if direct else"));
 assert(worker.includes('not stat.S_ISREG(os.fstat(3).st_mode)'));
 assert(worker.includes("player.video_set_mouse_input(not direct)"));
 console.log("PASS native multi-container descriptor and source wiring; no LibVLC decode claimed");
}finally{fs.rmSync(temp,{recursive:true,force:true});}
