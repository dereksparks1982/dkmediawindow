"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const expected=[["wall-top-left","Video wall: top left",[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=0:y=0"]]],["wall-top-right","Video wall: top right",[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=iw-ow:y=0"]]],["wall-bottom-left","Video wall: bottom left",[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=0:y=ih-oh"]]],["wall-bottom-right","Video wall: bottom right",[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=iw-ow:y=ih-oh"]]],["motion-mask","Motion difference mask",[["tblend","tblend=all_mode=difference"],["lutyuv","lutyuv=y='if(gte(val,24),235,16)':u=128:v=128"]]],["video-waveform","Luminance waveform monitor",[["waveform","waveform=mode=column:display=overlay:components=1"],["format","format=yuv420p"]]],["video-vectorscope","Colour vectorscope monitor",[["vectorscope","vectorscope=mode=color2"],["format","format=yuv420p"]]],["video-histogram","Video histogram monitor",[["histogram","histogram=display_mode=overlay:levels_mode=linear"],["format","format=yuv420p"]]]];
const {restorationModes,restorationPlan}=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return {restorationModes,restorationPlan}")();
for(const [id,label,plan] of expected){
 assert(restorationModes.includes(id));assert(player.includes(JSON.stringify(id)));assert(player.includes(JSON.stringify(label)));
 const filters=plan.map(x=>x[0]),expressions=plan.map(x=>x[1]);
 assert.deepEqual(restorationPlan({hasVideo:true,width:320,height:240},id,filters),{mode:id,filters:expressions});
 assert.equal(restorationPlan({hasVideo:false,width:320,height:240},id,filters),null);
 assert.equal(restorationPlan({hasVideo:true,width:320,height:240},id,[]),null);
 if(id.startsWith("wall-"))assert.equal(restorationPlan({hasVideo:true,width:4,height:4},id,filters),null);
 if(process.argv.includes("--ffmpeg"))cp.execFileSync(process.env.FFMPEG||"ffmpeg",["-v","error","-xerror","-filter_threads","1","-f","lavfi","-i","testsrc2=size=320x240:rate=15:duration=1","-vf",expressions.join(","),"-pix_fmt","yuv420p","-c:v","mpeg4","-f","null","-"],{timeout:30000});
}
console.log("PASS native wall, motion mask and scope presets");
