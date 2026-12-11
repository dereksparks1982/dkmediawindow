'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MAX=16*1024*1024;
module.exports=function canonicalFileIO(directory){
 if(typeof directory!=="string"||!path.isAbsolute(directory))throw Error("Absolute store directory required");
 const names={primary:"records-v1.json",backup:"records-v1.backup.json"};
 function file(key){if(!Object.hasOwn(names,key))throw Error("Invalid snapshot slot");return path.join(directory,names[key]);}
 async function read(key){
  let fd;
  try{
   fd=await fs.promises.open(file(key),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
   const st=await fd.stat();if(!st.isFile()||st.size>MAX)throw Error("Invalid snapshot file");
   const b=Buffer.alloc(st.size+1);let n=0;
   while(n<b.length){const r=await fd.read(b,n,b.length-n,n);if(!r.bytesRead)break;n+=r.bytesRead;}
   if(n!==st.size)throw Error("Snapshot changed during read");return b.subarray(0,n).toString("utf8");
  }catch(e){if(e.code==="ENOENT")return null;throw e;}finally{if(fd)await fd.close();}
 }
 async function write(key,raw){
  const target=file(key);if(typeof raw!=="string"||Buffer.byteLength(raw,"utf8")>MAX)throw Error("Snapshot too large");
  await fs.promises.mkdir(directory,{recursive:true,mode:0o700});
  const dir=await fs.promises.lstat(directory);if(!dir.isDirectory()||dir.isSymbolicLink())throw Error("Invalid store directory");
  const temp=target+"."+crypto.randomBytes(12).toString("hex")+".tmp";let fd;
  try{
   fd=await fs.promises.open(temp,"wx",0o600);await fd.writeFile(raw,"utf8");await fd.sync();await fd.close();fd=null;
   await fs.promises.rename(temp,target);
   const parent=await fs.promises.open(directory,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);
   try{await parent.sync();}finally{await parent.close();}
  }finally{if(fd)await fd.close().catch(()=>{});await fs.promises.unlink(temp).catch(()=>{});}
 }
 return Object.freeze({read,write});
};
