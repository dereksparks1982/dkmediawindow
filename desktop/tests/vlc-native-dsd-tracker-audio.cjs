'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function suite(source,Buffer){
 const block=source.slice(source.indexOf('function nativeAudioContainer('),source.indexOf('async function continuousFileStart('));
 const files=new Map();let closes=0;
 const mock={constants:{O_RDONLY:0,O_NOFOLLOW:1,O_NONBLOCK:2},openSync(name,flags){if(flags!==3||!files.has(name))throw Error("file");return name;},fstatSync(){return {isFile:()=>true};},readSync(fd,out){const b=files.get(fd);out.set(b);return b.length;},closeSync(){closes++;}};
 const api=new Function('fs','Buffer',block+';return {header:nativeAudioContainer,open:openDirectAudio};')(mock,Buffer);
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const dsf=Buffer.alloc(80);dsf.write('DSD ');dsf.writeBigUInt64LE(28n,4);dsf.writeBigUInt64LE(4096n,12);dsf.write('fmt ',28);dsf.writeBigUInt64LE(52n,32);dsf.writeUInt32LE(1,40);dsf.writeUInt32LE(2,52);dsf.writeUInt32LE(2822400,56);dsf.writeUInt32LE(1,60);
 const dff=Buffer.alloc(16);dff.write('FRM8');dff.writeBigUInt64BE(4096n,4);dff.write('DSD ',12);
 const mpc7=Buffer.from([77,80,43,7,0,0,0,0]),mpc8=Buffer.from([77,80,67,75,83,72,4,0]);
 const xm=Buffer.alloc(80);xm.write('Extended Module: ');xm[37]=26;xm.writeUInt16LE(0x104,58);xm.writeUInt32LE(276,60);xm.writeUInt16LE(4,68);
 const it=Buffer.alloc(192);it.write('IMPM');it.writeUInt16LE(1,32);
 const s3m=Buffer.alloc(96);s3m[28]=26;s3m[29]=16;s3m.write('SCRM',44);s3m.writeUInt16LE(1,32);
 const mod=Buffer.alloc(1084);mod[950]=1;mod.write('M.K.',1080);
 for(const [ext,b,kind] of [['dsf',dsf,'dsf'],['dff',dff,'dsdiff'],['mpc',mpc7,'musepack'],['mp+',mpc8,'musepack'],['mpp',mpc8,'musepack'],['xm',xm,'xm'],['it',it,'it'],['s3m',s3m,'s3m'],['mod',mod,'mod']]){
  ck(api.header('.'+ext,b)===kind,'header '+ext);const filename='test.'+ext.toUpperCase();files.set(filename,b);ck(api.open(filename).container===kind,'dispatch '+ext);
  ck(api.header('.'+ext,b.subarray(0,3))===null,'truncated '+ext);files.set(filename,Buffer.from('#EXTM3U\nhttps://example.invalid'));let rejected=false;try{api.open(filename)}catch(_){rejected=true;}ck(rejected,'playlist rejected '+ext);
 }
 ck(closes===9,'all failed opens closed');
 dsf.writeBigUInt64LE(27n,4);ck(!api.header('.dsf',dsf),'wrong DSF chunk size');
 dff.write('AIFF',12);ck(!api.header('.dff',dff),'wrong DSDIFF form');
 xm.writeUInt16LE(0,68);ck(!api.header('.xm',xm),'zero XM channels');
 it.writeUInt16LE(0,32);ck(!api.header('.it',it),'zero IT orders');
 s3m[29]=0;ck(!api.header('.s3m',s3m),'wrong S3M type');
 mod[950]=129;ck(!api.header('.mod',mod),'invalid MOD song length');
 mpc7[3]=6;ck(!api.header('.mpc',mpc7),'unsupported SV6');
 return n;
}
module.exports=suite;
if(require.main===module)console.log(suite(fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8'),Buffer)+' legacy audio admission checks passed');
