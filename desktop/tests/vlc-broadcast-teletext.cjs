"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../codec-host.cjs"),"utf8");
const {ttReverse,ttHam,TT_HAM,ttBroadcastCache,ttLine,feedBroadcastTeletext,broadcastTeletextSnapshot}=new Function(src.slice(src.indexOf("const TT_HAM="),src.indexOf("function serve(req,res)"))+"return {ttReverse,ttHam,TT_HAM,ttBroadcastCache,ttLine,feedBroadcastTeletext,broadcastTeletextSnapshot}")();
const ham=n=>ttReverse(TT_HAM[n]);
for(let n=0;n<16;n++){assert.equal(ttHam(ham(n)),n);assert.equal(ttHam(ham(n)^1),n);}
const parity=c=>{let b=c.charCodeAt(0);if(b.toString(2).replace(/0/g,"").length%2===0)b|=128;return ttReverse(b);};
const line=(mag,row,head,text)=>{const b=Buffer.alloc(44,parity(" "));b[1]=0xe4;b[2]=ham(mag|((row&1)<<3));b[3]=ham(row>>1);if(!row)head.forEach((v,i)=>b[4+i]=ham(v));Buffer.from(Array.from(text,parity)).copy(b,row?4:12);return b;};
const c=ttBroadcastCache();
ttLine(c,line(1,0,[0,0,1,8,0,0,0,0],"INDEX"));ttLine(c,line(1,1,[],"News"));
ttLine(c,line(1,0,[0,0,2,8,0,0,0,0],"INDEX"));ttLine(c,line(1,1,[],"Weather"));
assert(broadcastTeletextSnapshot(c,"100","0001").entry.body.includes("News"));
assert.deepEqual(broadcastTeletextSnapshot(c,"100","0001").entry.display[1].slice(0,4),[78,101,119,115]);
assert(broadcastTeletextSnapshot(c,"100","0002").entry.body.includes("Weather"));
assert.equal(broadcastTeletextSnapshot(c,"100","0003").entry,null);
const unit=line(2,0,[3,0,0,8,0,0,0,0],"PAGE");
const pes=Buffer.concat([Buffer.from([0,0,1,0xbd,0,50,0x80,0,0,0x10,2,44]),unit]);
const ts=Buffer.alloc(188,255);ts.set([0x47,0x41,0,0x10]);pes.copy(ts,4);
feedBroadcastTeletext(c,ts.subarray(0,59));feedBroadcastTeletext(c,ts.subarray(59));
assert(broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("PAGE"));
// Explicit adaptation-only discontinuity invalidates active page associations,
 // but keeps complete cached pages available for browsing.
const packet=(cc,unit)=>{
 const payload=Buffer.concat([Buffer.from([0,0,1,0xbd,0,50,0x80,0,0,0x10,2,44]),unit]);
 const b=Buffer.alloc(188,255);b.set([0x47,0x41,0,0x10|cc]);payload.copy(b,4);return b;
};
const reset=Buffer.alloc(188,255);reset.set([0x47,0x01,0,0x20,183,0x80]);
feedBroadcastTeletext(c,reset);
feedBroadcastTeletext(c,packet(1,line(2,1,[],"ORPHAN")));
assert(!broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("ORPHAN"));
feedBroadcastTeletext(c,packet(2,line(2,0,[3,0,0,0,0,0,0,0],"PAGE")));
feedBroadcastTeletext(c,packet(3,line(2,1,[],"RECOVERED")));
assert(broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("RECOVERED"));
feedBroadcastTeletext(c,packet(3,line(2,1,[],"DUPLICATE")));
assert(!broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("DUPLICATE"));
feedBroadcastTeletext(c,packet(5,line(2,1,[],"GAP")));
assert(!broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("GAP"));
// A malformed adaptation field must not leave an active page association.
feedBroadcastTeletext(c,packet(6,line(2,0,[3,0,0,0,0,0,0,0],"PAGE")));
const malformed=Buffer.alloc(188,255);malformed.set([0x47,0x41,0,0x37,184]);
feedBroadcastTeletext(c,malformed);
feedBroadcastTeletext(c,packet(8,line(2,1,[],"MALFORMED")));
assert(!broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("MALFORMED"));
// Identical retransmission retains page context, conflicting duplicate does not.
const same=packet(9,line(2,0,[3,0,0,0,0,0,0,0],"PAGE"));
feedBroadcastTeletext(c,same);feedBroadcastTeletext(c,same);
feedBroadcastTeletext(c,packet(10,line(2,1,[],"IDENTICAL OK")));
assert(broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("IDENTICAL OK"));
feedBroadcastTeletext(c,packet(10,line(2,1,[],"CONFLICT")));
feedBroadcastTeletext(c,packet(11,line(2,2,[],"AFTER CONFLICT")));
assert(!broadcastTeletextSnapshot(c,"203","0000").entry.body.includes("AFTER CONFLICT"));
// Valid header followed by truncated data unit in the same PES: no partial commit.
const broken=Buffer.alloc(188,255),header=line(2,0,[4,0,0,8,0,0,0,0],"BAD PAGE");
const payload=Buffer.concat([Buffer.from([0,0,1,0xbd,0,53,0x80,0,0,0x10,2,44]),header,Buffer.from([2,44,0])]);
broken.set([0x47,0x41,0,0x1c]);payload.copy(broken,4);feedBroadcastTeletext(c,broken);
assert.equal(broadcastTeletextSnapshot(c,"204","0000").entry,null);
feedBroadcastTeletext(c,packet(13,line(2,0,[4,0,0,8,0,0,0,0],"GOOD PAGE")));
assert(broadcastTeletextSnapshot(c,"204","0000").entry.body.includes("GOOD PAGE"));
console.log("PASS broadcast page/subpage cache and transport recovery");
