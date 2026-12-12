'use strict';
const fs=require('node:fs'),path=require('node:path');
function suite(source){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const start=source.indexOf("function queueStartupIdentity("),end=source.indexOf("let nativeQueue=null;",start);
 const check=new Function(source.slice(start,end)+";return queueStartupIdentity;")();
 const p=[{filename:"/proc/self/fd/4"},{filename:"/proc/self/fd/5"},{filename:"/proc/self/fd/6"}];
 ck(check(p,"/proc/self/fd/5",3,1),"exact selection");
 ck(!check(p,"/proc/self/fd/4",3,1),"wrong selected path");
 ck(!check([p[1],p[0],p[2]],"/proc/self/fd/5",3,1),"wrong order");
 ck(!check([p[0],p[0],p[2]],"/proc/self/fd/5",3,1),"duplicate descriptor");
 ck(!check([{filename:"/proc/self/fd/04"},p[1],p[2]],"/proc/self/fd/5",3,1),"noncanonical path");
 ck(!check(p.slice(0,2),"/proc/self/fd/5",3,1),"wrong count");
 ck(!check(null,"/proc/self/fd/5",3,1),"missing playlist");
 ck(!check(p,null,3,1),"missing source");
 ck(source.includes("identityReady=queueStartupIdentity")&&source.includes("(s.loopEpoch||0)!==epochReady"),"startup epoch gate");
 return n;
}
module.exports=suite;
if(require.main===module)console.log(suite(fs.readFileSync(path.resolve(__dirname,'../codec-host.cjs'),'utf8'))+" native queue startup checks passed");
