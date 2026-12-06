"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"../..",p),"utf8");
const api=require("../../docs/network-playlist.js");
const player=read("docs/player.js").split("\n").find(l=>l.includes("M177 387")&&l.includes("<span>Windows</span>"));
const d=player.match(/ d="([^"]+)"/)[1],box=player.match(/viewBox="([^"]+)"/)[1];
for(const file of ["docs/metro-sidebar.js","docs/library-home.js"]){
 const line=read(file).split("\n").find(l=>l.includes('b.id==="dkNavHome"')&&l.includes(d));
 assert(line&&line.includes(box)&&line.includes('fill-rule","evenodd"'),file);
}
assert.equal(api.parse('#EXTM3U\n#EXTINF:-1 group-title="News, Sport",Local, World News\nhttps://example.com/news',"x.m3u")[0].label,"Local, World News");
assert.equal(api.parse("#EXTINF:-1,News, Weather\nhttps://example.com/a","x.m3u")[0].label,"News, Weather");
assert.throws(()=>api.parse("#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nhttps://example.com/segment.ts","x.m3u8"),/HLS manifest/);
assert.equal(api.parse("[playlist]\nFile1=https://example.com/a\n[other]\nFile1=https://example.com/b","x.pls")[0].address,"https://example.com/a");
const el=(localName,textContent="",attrs={},children=[])=>({localName,textContent,attributes:Object.entries(attrs).map(([name,value])=>({name,value})),getAttribute:k=>attrs[k]??null,getElementsByTagName:()=>children.flatMap(n=>[n,...n.getElementsByTagName("*")])});
const xml=root=>({parseFromString:()=>({documentElement:root,getElementsByTagName:()=>[]})});
const xspf=el("playlist","",{},[el("track","",{},[el("location","file:///tmp/movie"),el("location","https://example.com/movie")])]);
assert.equal(api.parse("<playlist/>","x.xspf",xml(xspf))[0].address,"https://example.com/movie");
const asx=el("ASX","",{},[el("ENTRY","",{},[el("REF","",{HREF:"file:///tmp/movie"}),el("REF","",{Href:"https://example.com/movie"})])]);
assert.equal(api.parse("<ASX/>","x.asx",xml(asx))[0].address,"https://example.com/movie");
assert.throws(()=>api.parse("#EXTM3U\nhttps://user:pass@example.com/a","x.m3u"),/No supported/);
console.log("PASS Windows navigation glyph and network playlist compatibility");
