"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm");
const root=path.resolve(__dirname,"../..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const h=read("desktop/codec-host.cjs"),pre=read("desktop/codec-preload.cjs"),worker=read("docs/continuous-disc-vlc.py");
new vm.Script(h);new vm.Script(pre);
const open=new Function("fs","Buffer",h.slice(h.indexOf("function openDirectMKV("),h.indexOf("async function continuousFileStart("))+"return openDirectMKV")(fs,Buffer);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"dk-direct-mkv-"));
try{
 const good=path.join(temp,"good.mkv"),bad=path.join(temp,"bad.mkv"),link=path.join(temp,"link.mkv"),wrong=path.join(temp,"wrong.txt");
 fs.writeFileSync(good,Buffer.from([0x1a,0x45,0xdf,0xa3,1,2,3,4]));
 fs.writeFileSync(bad,"#EXTM3U");fs.copyFileSync(good,wrong);fs.symlinkSync(good,link);
 const fd=open(good);
 try{const data=Buffer.alloc(4);assert.equal(fs.readSync(fd,data,0,4,null),4);assert.equal(data.readUInt32BE(0),0x1a45dfa3);}finally{fs.closeSync(fd);}
 for(const name of [bad,link,wrong,temp])assert.throws(()=>open(name));
 assert(h.includes("continuous-file-start"));
 assert(pre.includes('ipcRenderer.invoke("dk-codec:continuous-file-start",value,rect)'));
 assert(worker.includes("media = instance.media_new_fd(3) if direct else"));
 assert(worker.includes('not stat.S_ISREG(os.fstat(3).st_mode)'));
 assert(worker.includes("player.video_set_mouse_input(not direct)"));
 console.log("PASS native direct MKV descriptor and source wiring; no LibVLC decode claimed");
}finally{fs.rmSync(temp,{recursive:true,force:true});}
