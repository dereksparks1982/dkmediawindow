"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),lib=read("library-home.js"),metro=read("experimental.js"),side=read("metro-sidebar.js");
const route=lib.slice(lib.indexOf("window.DKLiveTileUsesInformationCard="),lib.indexOf("async function metroMediaAction("));
const cardTiles=["discover","dkNavLibrary","next","tabMovies","tabTV","dkNavWatch","dkNavCollections"],calls=[],rows={tv:{id:"tv",kind:"tv"},film:{id:"film",kind:"movie"}};
const cardWindow={};
const open=new Function("catalogueItem","openVideo","openDiscoverDetails","window",route+"return openLiveTileMedia")(id=>rows[id],r=>calls.push(["play",r.id]),(r,t)=>calls.push(["card",r.local.id,t]),cardWindow);
for(const tile of cardTiles)for(const id of ["tv","film"])open({local:rows[id]},tile);
open({local:rows.tv},"resume");
assert.deepEqual(calls,[...cardTiles.flatMap(tile=>[["card","tv",tile],["card","film",tile]]),["play","tv"]]);
const card=lib.slice(lib.indexOf("function openDiscoverDetails("),lib.indexOf("function profile()"));
function cardTest(kind,tile){const hits=[],all=[];const node=()=>({children:[],append(...x){this.children.push(...x)},setAttribute(){},addEventListener(){},showModal(){},close(){},remove(){}});const makeButton=(label,ru,fn)=>{const x={...node(),label,fn};all.push(x);return x;};const show=new Function("document","create","cinemaButton","window","episodeFavoriteHeading","localized","openVideo","showMovieDetails","goToShow","navigateCinema","showCinemaTrailer","previewID","discoverySearchSources","cinema","appendCollectionNavigation",card+"return openDiscoverDetails")({getElementById:()=>null,body:node()},node,makeButton,cardWindow,()=>{},()=>"",r=>hits.push(["play",r.id]),()=>{},(r,s)=>hits.push(["show",r.id,s]),p=>hits.push(["library",p]),()=>{},()=>"",()=>node(),true,(actions,dialog,row)=>{actions.append(makeButton("Open Test Collection","",()=>hits.push(["collection",row.id])),makeButton("All Collections","",()=>hits.push(["collections"])),makeButton("Go to Library","",()=>hits.push(["library","home"])));});show({local:{id:"exact",kind},name:"Test",genres:[],kind:kind==="tv"?"series":"movie"},tile);assert.equal(hits.length,0);const play=all.find(x=>x.label===(kind==="tv"?"▶ Play Episode":"▶ Play Movie"));assert(play);play.fn();assert.deepEqual(hits.pop(),["play","exact"]);if(kind==="tv"){all.find(x=>x.label==="Go to Show").fn();assert.deepEqual(hits.pop(),["show","exact",false]);all.find(x=>x.label==="Go to Season").fn();assert.deepEqual(hits.pop(),["show","exact",true]);}const favourite=all.find(x=>x.label==="Go to Favourites");assert.equal(Boolean(favourite),tile==="dkNavWatch");if(favourite){favourite.fn();assert.deepEqual(hits.pop(),["library","watch"]);}all.find(x=>x.label==="Go to Library").fn();assert.deepEqual(hits.pop(),["library","home"]);}
for(const tile of cardTiles)for(const kind of ["tv","movie"])cardTest(kind,tile);
assert(metro.includes("window.DKLiveTileUsesInformationCard?.(tile.id)"));
assert(side.includes("window.DKLiveTileUsesInformationCard?.(titleTile?.id)"));
assert(side.includes("if(window.DKLiveTileUsesInformationCard?.(id))"));
assert(lib.includes('if(tileId==="dkNavCollections"&&chosen.local?.kind==="movie"&&cinema)appendCollectionNavigation'));
assert(lib.includes('cinemaButton("Go to Library","Go to Library",()=>go("home"))'));
const nav=lib.slice(lib.indexOf("window.DKLiveTileNavigation="),lib.indexOf("// A title hit"));
const w={},navCalls=[];new Function("window","catalogueItem","showMovieDetails","goToShow",nav)(w,id=>rows[id],r=>navCalls.push(["details",r.id]),(r,s)=>navCalls.push(["show",r.id,s]));
for(const id of ["film","tv"]){const items=[];w.DKLiveTileNavigation({local:rows[id]},(label,fn)=>items.push({label,fn}));assert.deepEqual(items.map(x=>x.label),id==="film"?["Go to Film"]:["Go to Show","Go to Season","Go to Episode"]);assert.equal(navCalls.length,0);for(const x of items)x.fn();assert.deepEqual(navCalls.splice(0),id==="film"?[["details","film"]]:[["show","tv",false],["show","tv",true],["details","tv"]]);}
assert(metro.includes("window.DKLiveTileNavigation?.(displayedSelection(tile.id),action)"));
assert(side.includes("window.DKLiveTileNavigation?.(selection,action)"));
assert(metro.includes('action("Remove from Up Next",()=>void applyMediaAction(tile,shown,"remove-next"))'));
assert(!metro.includes("navigationOnly"));assert(!side.includes("navigationOnly"));
console.log("PASS Library and Up Next card routing, shared navigation, and Continue Watching resume");
