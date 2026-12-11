'use strict';
const fs=require('node:fs'),path=require('node:path');
const host=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const fn=new Function(host.slice(host.indexOf('function opticalSourceValid('),host.indexOf('async function continuousDiscControl('))+';return opticalSourceValid;')();
const suite=function opticalSuite(validate){
 let n=0,v=0,c=0;const check=(name,x)=>{if(!x)throw Error(name);n++;};
 const verify=()=>v++,close=()=>c++;
 validate({directFile:true},verify,close);check("direct file unchanged",v===0&&c===0);
 validate({directFile:false},verify,close);check("disc verified",v===1&&c===0);
 const error=Error("Disc removed");let caught;
 try{validate({directFile:false},()=>{throw error;},close);}catch(e){caught=e;}
 check("invalid disc closes session",c===1);check("original error preserved",caught===error);
 return n;
};
console.log(suite(fn)+' optical source-loss checks passed');
