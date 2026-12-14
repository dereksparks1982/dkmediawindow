"use strict";
const assert=require("node:assert/strict");
const {normalize,direction,target,moved}=require("../hold-transport.js");
assert.equal(normalize({}).speed,2);assert.equal(normalize({enabled:false,speed:3}).enabled,false);assert.equal(normalize({speed:99}).speed,2);
assert.equal(direction(10,0,100),-1);assert.equal(direction(90,0,100),1);assert.equal(direction(50,0,100),1);assert.equal(direction(-1,0,100),0);assert.equal(direction(1,0,0),0);
assert.equal(target(30,2,2,-1,100),26);assert.equal(target(30,2,2,1,100),34);assert.equal(target(1,2,2,-1,100),0);assert.ok(Math.abs(target(99,2,2,1,100)-99.95)<1e-9);assert.equal(target(30,2,2,1,Infinity),null);assert.equal(target(30,-1,2,1,100),null);assert.equal(moved(4,4,0,0),false);assert.equal(moved(13,0,0,0),true);
console.log("16 hold transport helper assertions passed");
