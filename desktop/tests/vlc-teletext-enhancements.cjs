"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const h=read("desktop/codec-host.cjs"),u=read("docs/player.js");
const {ttReverse,ttHam24,ttEnhancementCells,ttBroadcastCache,ttLine,broadcastTeletextSnapshot,TT_HAM}=new Function(h.slice(h.indexOf("const TT_HAM="),h.indexOf("function serve(req,res)"))+"return {ttReverse,ttHam24,ttEnhancementCells,ttBroadcastCache,ttLine,broadcastTeletextSnapshot,TT_HAM}")();
function encode(value){
 let word=0,index=0;
 for(let p=1;p<=23;p++)if(p&(p-1))word|=((value>>>index++)&1)<<(p-1);
 for(let bit=1;bit<=16;bit<<=1){let parity=0;for(let p=1;p<=23;p++)if(p&bit)parity^=(word>>>(p-1))&1;if(!parity)word|=1<<(bit-1);}
 if(word.toString(2).replace(/0/g,"").length%2===0)word|=1<<23;
 return Buffer.from([ttReverse(word&255),ttReverse((word>>>8)&255),ttReverse(word>>>16)]);
}
for(const n of [0,1,0x12345,0x3ffff]){
 const data=encode(n);assert.equal(ttHam24(data),n);
 for(let bit=0;bit<24;bit++){const bad=Buffer.from(data);bad[bit>>3]^=1<<(bit&7);assert.equal(ttHam24(bad),n);}
 for(let a=0;a<24;a++)for(let b=a+1;b<24;b++){const bad=Buffer.from(data);bad[a>>3]^=1<<(a&7);bad[b>>3]^=1<<(b&7);assert.equal(ttHam24(bad),-1);}
}
const tr=(address,mode,data)=>address|(mode<<6)|(data<<11);
const triplets=[tr(41,4,0),tr(2,18,101),tr(3,16,42),tr(63,31,0)];
assert.deepEqual(ttEnhancementCells([triplets]),{42:"é",43:"@"});
assert.deepEqual(ttEnhancementCells([null,triplets]),{});
const ham=n=>ttReverse(TT_HAM[n]),c=ttBroadcastCache(),header=Buffer.alloc(44,ttReverse(32));
header[1]=0xe4;header[2]=ham(1);header[3]=ham(0);
[0,0,0,8,0,0,0,0].forEach((n,i)=>header[4+i]=ham(n));ttLine(c,header);
const packet=Buffer.alloc(44);packet[1]=0xe4;packet[2]=ham(1);packet[3]=ham(13);packet[4]=ham(0);
for(let i=0;i<13;i++)encode(triplets[i]??tr(63,31,0)).copy(packet,5+i*3);
ttLine(c,packet);const snap=broadcastTeletextSnapshot(c,"100","0000").entry;
assert.equal(snap.overlays[42],"é");assert(snap.body.includes("é@"));
const parse=new Function(u.slice(u.indexOf("  function teletextGraphicCells("),u.indexOf("  function paintTeletextCanvas("))+"return teletextGraphicCells")();
assert.equal(parse(snap.display,snap.glyphs,snap.overlays)[1][2].text,"é");
ttLine(c,header);assert.deepEqual(broadcastTeletextSnapshot(c,"100","0000").entry.overlays,{});

// Default Latin G2 supplementary characters, including symbols and ligatures.
assert.deepEqual(ttEnhancementCells([[tr(41,4,0),tr(2,15,0x23),tr(3,15,0x56),tr(4,15,0x61),tr(5,15,0x7a),tr(6,15,0x59),tr(7,15,0x1f),tr(63,31,0)]]),{42:"£",43:"€",44:"Æ",45:"œ"});
assert.deepEqual(ttEnhancementCells([[tr(0,15,0x56),tr(8,15,0x2e),tr(63,31,0)]]),{8:"→"});
assert.deepEqual(ttEnhancementCells([[tr(41,4,0),tr(2,8,0),tr(3,15,0x56)]]),{});
console.log("PASS X/26 character overlays, Latin G2 and Hamming error correction");
