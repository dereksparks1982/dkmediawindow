"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),host=read("desktop/codec-host.cjs"),player=read("docs/player.js");
for(const src of [host,player])new vm.Script(src);
const plan=new Function(host.slice(host.indexOf("const restorationModes="),host.indexOf("async function restorationAvailable()"))+"return restorationPlan")();
const info={hasVideo:true,width:320,height:240};
for(const [id,filter,graph] of [["puzzle-blocks","shufflepixels","shufflepixels=mode=block:width=32:height=32:seed=42"],["ripple-wave","geq","geq=lum='lum(X+W/100*sin(2*PI*(Y/H*4-T)),Y)':cb='cb(X+W/100*sin(2*PI*(Y/H*4-T)),Y)':cr='cr(X+W/100*sin(2*PI*(Y/H*4-T)),Y)'"],["logo-top-left","delogo","delogo=x=6:y=4:w=70:h=24"],["logo-top-right","delogo","delogo=x=244:y=4:w=70:h=24"]]){
 assert.deepEqual(plan(info,id,[filter]).filters,[graph]);
 assert.equal(plan(info,id,[]),null);
 assert.equal(plan({...info,hasVideo:false},id,[filter]),null);
 assert(player.includes(JSON.stringify(id)));
}
assert.equal(plan({...info,width:16},"puzzle-blocks",["shufflepixels"]),null);
assert.equal(plan({...info,width:NaN},"logo-top-left",["delogo"]),null);
assert.equal(plan({...info,height:20},"logo-top-right",["delogo"]),null);
console.log("PASS native puzzle, ripple and corner logo presets");
