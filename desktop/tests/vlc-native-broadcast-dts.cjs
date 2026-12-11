'use strict';
const fs=require('node:fs'),path=require('node:path');
const host=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const extract=(a,b)=>new Function(host.slice(host.indexOf('function '+a+'('),host.indexOf('function '+b+'('))+';return '+a+';')();
const suite=function vlcSuite(ts,dts){
 let n=0;const check=(s,v)=>{if(!v)throw Error(s);n++;};
 for(const [offset,stride] of [[0,188],[4,192],[0,204]]){const b=new Uint8Array(offset+stride*3);for(let i=0;i<3;i++)b[offset+i*stride]=0x47;check("TS "+stride,ts(b)===stride);b[offset+stride]=0;check("lost sync "+stride,ts(b)===null);}
 check("short TS rejected",ts(Uint8Array.from([0x47]))===null);
 for(const bytes of [[0x7f,0xfe,0x80,0x01],[0xfe,0x7f,0x01,0x80],[0x1f,0xff,0xe8,0,0xf0],[0xff,0x1f,0,0xe8,0,0xf0]]){const b=new Uint8Array(12);b.set(bytes);check("DTS header "+bytes,dts(b));check("truncated DTS "+bytes,!dts(b.subarray(0,4)));}
 const bad=new Uint8Array(12);bad.set([0x1f,0xff,0xe8,0,0]);check("14-bit prefix only",!dts(bad));
 return n;
};
console.log(suite(extract('nativeTransportPacketSize','nativeContainer'),extract('nativeDtsHeader','nativeAudioContainer'))+' native input header checks passed');
