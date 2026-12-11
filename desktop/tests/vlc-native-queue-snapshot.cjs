'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'../codec-host.cjs'),'utf8');
const stable=new Function(s.slice(s.indexOf('function queueSnapshotStable('),s.indexOf('async function nativeQueueControl('))+';return queueSnapshotStable;')();
assert.ok(stable(1,1,2,2));
for(const args of [[1,2,2,2],[1,1,2,3],[1,1,null,null],[1,1,-1,-1],[1,1,1.5,1.5]])assert.equal(stable(...args),false);
console.log('6 native queue snapshot checks passed');
