'use strict';
const fs=require('node:fs'),path=require('node:path');
const host=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const reply=new Function(host.slice(host.indexOf('function opticalReply('),host.indexOf('function discRPC('))+';return opticalReply;')();
const suite=function opticalSuite(reply){
 let n=0;const check=(name,value)=>{if(!value)throw Error(name);n++;};
 check("success result",reply('{"ok":true,"result":{"state":"playing"}}').result.state==="playing");
 check("recoverable worker error",reply('{"ok":false,"error":"Unavailable"}').error==="Unavailable");
 check("bounded error",reply(JSON.stringify({ok:false,error:"x".repeat(500)})).error.length===240);
 for(const value of ["null","[]","{","{}",'{"ok":"true","result":{}}','{"ok":true,"result":null}','{"ok":true,"result":[]}','{"ok":false,"error":{}}','{"ok":false,"error":""}']){
  let rejected=false;try{reply(value);}catch(_){rejected=true;}check("reject "+value,rejected);
 }
 return n;
};
console.log(suite(reply)+' native worker response checks passed');
