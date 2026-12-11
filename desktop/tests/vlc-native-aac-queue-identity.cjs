'use strict';
const fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const extract=(a,b)=>new Function(h.slice(h.indexOf('function '+a+'('),h.indexOf(b,h.indexOf('function '+a+'(')))+';return '+a+';')();
const suite=function vlcSuite(adts,loas,same){
 let n=0;const check=(s,v)=>{if(!v)throw Error(s);n++;};
 const valid=Uint8Array.from([255,241,80,128,1,31,252,0]);
 check("ADTS valid",adts(valid));check("ADTS truncated",!adts(valid.subarray(0,6)));
 check("ADTS reserved sample rate",!adts(Uint8Array.from([255,241,124,128,1,31,252,0])));
 check("ADTS frame length zero",!adts(Uint8Array.from([255,241,80,128,0,0,252])));
 check("LOAS sync",loas(Uint8Array.from([0x56,0xe0,3,1])));
 check("LOAS empty frame",!loas(Uint8Array.from([0x56,0xe0,0,1])));
 check("LOAS invalid sync",!loas(Uint8Array.from([0x56,0xc0,3,1])));
 const s={dev:1,ino:2,size:3,mtimeMs:4,ctimeMs:5,isFile:()=>true};
 check("stable file",same(s,{...s}));check("changed inode",!same(s,{...s,ino:8}));check("changed ctime",!same(s,{...s,ctimeMs:8}));check("not regular",!same(s,{...s,isFile:()=>false}));return n;
};
console.log(suite(extract('nativeAdts','function nativeLoas('),extract('nativeLoas','function nativeAudioContainer('),extract('queueFileSame','async function nativeQueueStart('))+' native AAC and queue identity checks passed');
