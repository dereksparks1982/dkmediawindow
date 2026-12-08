"use strict";
// Stable runtime entrypoint. Only explicitly published files are overlaid.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const hash=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
function apply(){
 const root=fs.realpathSync(process.env.DK_PROGRAMME_ROOT||"");
 if(!process.env.DK_PROGRAMME_ROOT)throw Error("Launch DK Media Window from its programme folder");
 const manifest=JSON.parse(fs.readFileSync(path.join(root,"runtime-overrides.json"),"utf8"));
 if(manifest.schema!==1||!Array.isArray(manifest.files))throw Error("Invalid published runtime override manifest");
 const seen=new Set();
 for(const rel of manifest.files){
  if(typeof rel!=="string"||! /^(?:docs|desktop)\/[A-Za-z0-9_. /-]+$/.test(rel)||rel.split("/").some(x=>!x||x==="."||x==="..")||seen.has(rel))throw Error("Invalid runtime override path");
  seen.add(rel);
  const src=path.join(root,rel),dst=path.join(__dirname,rel);
  if(!fs.statSync(src).isFile()||fs.realpathSync(src)!==src)throw Error("Published file missing or unsafe: "+rel);
  if(fs.existsSync(dst)&&fs.lstatSync(dst).isFile()&&hash(src)===hash(dst))continue;
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  const temp=dst+".dk-"+process.pid+"-"+crypto.randomBytes(5).toString("hex");
  try{fs.copyFileSync(src,temp,fs.constants.COPYFILE_EXCL);fs.renameSync(temp,dst);}
  finally{try{fs.unlinkSync(temp);}catch(_){}}
 }
}
try{apply();}catch(error){
 console.error("DK Media Window cannot load published files:",error);
 try{require("electron").dialog.showErrorBox("DK Media Window",String(error.message||error));}catch(_){}
 process.exit(1);
}
require("./main.cjs");
