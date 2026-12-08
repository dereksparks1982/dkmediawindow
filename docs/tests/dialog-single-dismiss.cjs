"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../ui-dismiss.js"),"utf8");
const start=source.indexOf(" const bannerSelector="),end=source.indexOf(" // Apply the Player's Resize/Reset",start);
assert(start>=0&&end>start);
class Node{
 constructor(tag,classes=[],text=""){this.tag=tag;this.classes=new Set(classes);this.classList={add:x=>this.classes.add(x)};this.textContent=text;this.children=[];this.parentElement=null;this.attrs={};this.dataset={};this.type="button";this.disabled=false;this.open=true;}
 append(n){if(n.parentElement)n.parentElement.children=n.parentElement.children.filter(x=>x!==n);this.children.push(n);n.parentElement=this;}
 prepend(n){this.append(n);this.children.unshift(this.children.pop());}
 contains(n){return n===this||this.children.some(c=>c.contains(n));}
 getAttribute(k){return this.attrs[k]??null;}
 setAttribute(k,v){this.attrs[k]=v;}
 matches(sel){return sel.split(",").some(s=>s[0]==="."?this.classes.has(s.slice(1)):s==="[data-dk-dialog-close]"?Object.hasOwn(this.dataset,"dkDialogClose"):s===this.tag);}
 closest(sel){if(sel==="dialog [role=dialog],.dk-menu-size-actions")return null;for(let n=this;n;n=n.parentElement)if(n.matches(sel))return n;return null;}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)]);}
 querySelector(sel){return this.children.find(c=>sel.split(",").some(s=>c.matches(s.replace(":scope > ",""))))||null;}
}
const {prepare}=vm.runInNewContext("(()=>{"+source.slice(start,end)+"return {prepare};})()",{document:{createElement:t=>new Node(t)},getComputedStyle:n=>({backgroundImage:"none",backgroundColor:n.colour||"transparent"}),pair:en=>en,closeDialog:d=>{d.open=false;}});
const make=(tag="div",classes=[])=>{const d=new Node("dialog"),h=new Node(tag,classes);d.append(h);return {d,h};};
for(const cls of ["dk-unified-titlebar","dk-discover-details-head","dk-studio-header","dk-library-settings-heading","dk-radio-menu-head"]){
 const {d,h}=make("div",[cls]),x=new Node("button",[],"×");h.append(x);const handler=()=>{};x.onclick=handler;x.disabled=true;
 prepare(d);prepare(d);assert.equal(x.parentElement,h);assert.equal(d.querySelectorAll("button").length,1);assert.equal(x.onclick,handler);assert.equal(x.disabled,true);
}
const {d,h}=make("header");const footer=new Node("footer"),x=new Node("button",[],"Close");d.append(footer);footer.append(x);prepare(d);assert.equal(x.parentElement,h);
const plain=make("h2");prepare(plain.d);assert.equal(plain.d.querySelectorAll("button")[0].parentElement,plain.d);
const coloured=make("h2");coloured.h.colour="rgb(121, 53, 184)";prepare(coloured.d);assert.equal(coloured.d.querySelectorAll("button")[0].parentElement,coloured.h);
const nested=make("header"),child=new Node("dialog"),childX=new Node("button",[],"×");child.append(childX);nested.d.append(child);const cancel=new Node("button",[],"Cancel");nested.d.append(cancel);prepare(nested.d);assert.equal(childX.parentElement,child);assert.equal(cancel.textContent,"Cancel");assert.equal(nested.h.querySelectorAll("button").length,1);
const empty=new Node("dialog");prepare(empty);prepare(empty);assert.equal(empty.querySelectorAll("button").length,1);
console.log("Shared dialog dismissal policy passed: banner ownership, nested dialog isolation, preserved handlers, single X.");
