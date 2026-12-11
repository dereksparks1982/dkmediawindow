'use strict';
const fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const fn=new Function(h.slice(h.indexOf('function nativeAnnexB('),h.indexOf('function nativeContainer('))+';return nativeAnnexB;')();
const suite=function annexSuite(fn){
 const tests=[
 [[0,0,0,1,0x67,0x64,0,0x1f],false,true],
 [[0,0,1,0x67,0x42,0,0x1e],false,true],
 [[0,0,1,0x65,1,2,3],false,false],
 [[0,0,1,0xe7,1,2,3],false,false],
 [[0,0,1,0x67,1],false,false],
 [[0,0,0,1,0x40,1,0xaa,0xbb],true,true],
 [[0,0,1,0x42,1,0xaa,0xbb],true,true],
 [[0,0,1,0x42,0,0xaa,0xbb],true,false],
 [[0,0,1,0xc2,1,0xaa,0xbb],true,false],
 [[0x23,0x45,0x58,0x54,0x4d,0x33,0x55],false,false]
 ];
 for(const [bytes,hevc,expected] of tests)if(fn(Uint8Array.from(bytes),hevc)!==expected)throw Error("Annex B fixture failed "+bytes);
 return tests.length;
};
console.log(suite(fn)+' Annex B header checks passed');
