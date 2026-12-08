"use strict";
const assert=require("node:assert/strict");
const {createTileEditor}=require("../metro-sidebar.js");
function run(resize=false){
 let drag=null,snap=0,finish=0,prevent=0,until=0,cancelled=false;
 const classes=()=>({add(){},remove(){}});
 const node={classList:classes(),capture:false,handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},getBoundingClientRect(){return {left:0,top:0,width:40,height:40};},setPointerCapture(){this.capture=true;},hasPointerCapture(){return this.capture;},releasePointerCapture(){this.capture=false;},cloneNode(){return {classList:classes(),style:{},removeAttribute(){},querySelectorAll(){return [];},setAttribute(){},remove(){}};}};
 global.getComputedStyle=()=>({backgroundColor:"black",color:"white"});
 const editor=createTileEditor({get:()=>drag,set:d=>drag=d,begin:()=>({resize}),delta:(d,e)=>({dx:e.clientX-d.startX,dy:e.clientY-d.startY}),snapshot:()=>snap++,move:()=>{},finish:(d,e,c)=>{finish++;cancelled=c;},suppress:t=>until=t,host:()=>({append(){}}),draggingClass:"drag",floatingClass:"ghost",strip:"video"});
 const event=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){prevent++;}});
 editor.bind(node,"test");node.handlers.pointerdown(event(0,0));node.handlers.pointermove(event(2,2));node.handlers.pointerup(event(2,2));assert.equal(snap,0);assert.equal(finish,0);assert.equal(node.capture,false);
 node.handlers.pointerdown(event(0,0));node.handlers.pointermove(event(10,0));assert.equal(snap,1);assert.equal(!!drag.ghost,!resize);node.handlers.pointercancel(event(10,0));assert.equal(finish,1);assert.equal(cancelled,true);assert.equal(drag,null);assert.ok(until>Date.now());assert.equal(prevent,1);
 node.handlers.pointerdown(event(0,0));node.handlers.pointermove(event(20,0));node.handlers.pointerup(event(20,0));assert.equal(finish,2);assert.equal(cancelled,false);
}
run();run(true);console.log("Shared sidebar editing gesture: tap, drag, resize and cancellation passed.");
