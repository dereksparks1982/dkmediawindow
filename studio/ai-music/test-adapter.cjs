"use strict";
const assert=require("node:assert/strict");
const {normalize,validate}=require("../../docs/studio-tools/ai-music.js");
const {taskRequest,createClient}=require("./ace-step-adapter.cjs");
(async()=>{
 const brief=normalize({description:"Acoustic country song"});
 assert.ok(taskRequest(brief).sample_query.startsWith(brief.description));
 assert.ok(taskRequest(brief).sample_query.includes("120 seconds"));
 assert.equal(taskRequest(brief).sample_mode,true);
 assert.equal(taskRequest(brief).lm_backend,"pt");
 const seeded=taskRequest(normalize({description:"Folk",seed:123}));
 assert.equal(seeded.seed,123);assert.equal(seeded.use_random_seed,false);
 assert.equal(taskRequest(normalize({mode:"custom",description:"Folk",lyrics:"Original verse"})).lyrics,"Original verse");
 const instrumental=taskRequest(normalize({mode:"instrumental",description:"Jazz"}));
 assert.equal(instrumental.lyrics,"[Instrumental]");assert.equal(instrumental.thinking,false);assert.equal(instrumental.use_cot_caption,false);assert.equal(instrumental.use_cot_language,false);
 assert.equal(taskRequest(normalize({mode:"custom",description:"Folk",lyrics:"Original verse"})).thinking,false);assert.equal(taskRequest(brief).thinking,true);
 assert.throws(()=>validate(normalize({mode:"custom",description:"Folk"})));
 const id="550e8400-e29b-41d4-a716-446655440000";
 let status=0,file="/v1/audio?path=%2Fprivate%2Ftest.wav";
 const client=createClient(async(method,path,body)=>{
  assert.equal(method,"POST");
  if(path==="/release_task"){assert.equal(body.batch_size,1);return {code:200,data:{task_id:id}};}
  assert.equal(path,"/query_result");assert.deepEqual(body.task_id_list,[id]);
  return {code:200,data:[{task_id:id,status,result:JSON.stringify([{status:1,file,lyrics:"Original verse"}])}]};
 });
 assert.equal(await client.submit(brief),id);
 assert.deepEqual(await client.poll(id),{state:"running"});
 status=2;assert.deepEqual(await client.poll(id),{state:"failed"});
 status=1;assert.equal((await client.poll(id)).state,"completed");
 file="https://external.invalid/audio";await assert.rejects(()=>client.poll(id));
 console.log("DK AI music source adapter checks passed; actual model inference not exercised.");
})().catch(e=>{console.error(e);process.exitCode=1;});
