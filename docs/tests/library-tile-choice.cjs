"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),js=read("experimental.js"),side=read("metro-sidebar.js");new vm.Script(js);new vm.Script(side);
const part=js.slice(js.indexOf("  function menuAt("),js.indexOf("  function undoLast("));
const create=new Function(`let menu,menuCleanup,calls=[],selection={local:{kind:"tv",id:"episode",season:4}};
const closeMenu=()=>{menu=null;},el=()=>({children:[],style:{},setAttribute(){},getBoundingClientRect(){return {width:150,height:100}},querySelector(){return this.children[0]}}),btn=(m,label,fn)=>{const x={label,fn,focus(){}};m.children.push(x);return x;},document={body:{append(){}},addEventListener(){},removeEventListener(){}},displayedSelection=()=>selection,mediaAction=(cmd,s)=>calls.push([cmd,s.local.id,s.local.season]),launchTile=(id,d)=>calls.push([id,d]),nodes=new Map(),innerWidth=1000,innerHeight=800;`+part+`return {open:()=>{menuAt({clientX:20,clientY:20},{id:"dkNavLibrary"},true);return menu.children;},calls};`);
const h=create();for(const [idx,expected] of [[0,["show","episode",4]],[1,["season","episode",4]],[2,["dkNavLibrary",false]]]){const before=h.calls.length,items=h.open();assert.deepEqual(items.map(x=>x.label),["Go to Show","Go to Season","Go to Library"]);assert.equal(h.calls.length,before);items[idx].fn();assert.deepEqual(h.calls.at(-1),expected);}
assert(js.includes('if(tile.id==="dkNavLibrary"&&tile.live&&displayedSelection(tile.id)){menuAt(e,tile,true);return;}'));
assert(js.includes('if(displayed)launchTile(tile.id,true);else menuAt(e,tile,true);'));
assert(side.includes('openMenu(e,b,true)'));
assert(js.includes('action("Remove from Up Next",()=>void applyMediaAction(tile,shown,"remove-next"))'));
console.log("PASS existing Library menu navigation choices without automatic playback");
