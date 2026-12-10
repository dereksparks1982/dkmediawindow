"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),os=require("node:os"),path=require("node:path");
const {createArchive,scopeKey}=require("../ai-music-archive.cjs");
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"dk-recordings-test-"));
 try{
 const a=createArchive(dir),file=path.join(dir,"fixture.wav"),id="a".repeat(32),id2="b".repeat(32);
 await fs.writeFile(file,Buffer.alloc(256,1));
 const m={schema:1,aiGenerated:true,brief:{title:"Test song",format:"wav"},durationSeconds:10,generatedAt:"2026-12-10T00:00:00Z",lyrics:"Test lyrics"};
 await a.put("owner","project",id,file,m,256);
 await a.put("owner","project",id2,file,{...m,title:"Second"},256);
 assert.equal((await createArchive(dir).list("owner","project")).length,2);
 assert.equal((await a.list("other","project")).length,0);
 assert.equal((await a.list("owner","other")).length,0);
 await assert.rejects(a.read("other","project",id));
 await assert.rejects(a.read("owner","project","../fixture"));
 assert.notEqual(scopeKey("ab","c"),scopeKey("a","bc"));
 assert.equal((await a.read("owner","project",id)).metadata.lyrics,"Test lyrics");
 await fs.truncate((await a.read("owner","project",id)).file,0);
 await assert.rejects(a.read("owner","project",id));
 console.log("Recording archive persistence, profile separation and tamper checks PASS");
 }finally{await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
