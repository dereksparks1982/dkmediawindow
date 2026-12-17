"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const docs=path.join(__dirname,"../../docs"),helper=require(path.join(docs,"unified-library.js")),source=fs.readFileSync(path.join(docs,"library-home.js"),"utf8"),html=fs.readFileSync(path.join(docs,"library.html"),"utf8"),flat=fs.readFileSync(path.join(docs,"flat-ui.css"),"utf8");
let assertions=0;function check(v,message){assert.ok(v,message);assertions++;}
const extract=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i,a);return source.slice(i,j);};
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.hidden=false;this.attrs={};this.textContent="";this.classList={remove(){}};}
 append(...nodes){this.children.push(...nodes);for(const n of nodes)if(n instanceof Node)n.parentElement=this;}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 contains(n){return this.children.includes(n)||this.children.some(x=>x instanceof Node&&x.contains(n));}
 setAttribute(k,v){this.attrs[k]=String(v);}
}
const create=(tag,cls,text="")=>Object.assign(new Node(tag),{cls,textContent:text});
const cinemaButton=(en,ru,action,cls)=>Object.assign(create("button",cls,en),{click:action});
const ids={};for(const id of ["libraryCollection","seriesDetail","collectionTitle","collectionCount","emptyLibrary","continueWatching","libraryUpNext","loadMoreLibrary","folderSummary"])ids[id]=new Node("div");
const rows=[{id:"movie1",kind:"movie",title:"Film",edition:"film",quality:720},{id:"movie2",kind:"movie",title:"Film",edition:"film",quality:1080},{id:"tv1",kind:"tv",title:"Dexter",series:"dexter",episode:1},{id:"tv2",kind:"tv",title:"Dexter",series:"dexter",episode:2},{id:"tv3",kind:"tv",title:"Dexter: New Blood",series:"new-blood",episode:1}];
const calls=[],shelves=new Node("div"),titleCount=new Node("h2");let query="",renderCalls=0,historyPaints=0;
const ctx=vm.createContext({window:{DKUnifiedLibrary:helper,DKCollections:{movieIdentity:r=>r.edition,choosePreferredVersion:g=>[...g].sort((a,b)=>b.quality-a.quality)}},homePage:"home",librarySectionFolds:helper.librarySectionFolds(null),create,cinemaButton,say:t=>t,titleCount,shelves,
 makeViewSwitch:()=>new Node("div"),shelfViewKey:kind=>"home-"+kind,render:()=>{renderCalls++;},$:id=>ids[id],all:rows,renderEpoch:1,filterCinema:async rows=>rows.filter(r=>!query||r.title.includes(query)),cinemaEligible:()=>true,sortCinema:r=>r,seriesIdentity:r=>r.series,clearBackdrop(){},artId:r=>r.id,createCard:(r,opts)=>({id:r.id,...opts}),virtualGrid:(grid,items,card)=>{calls.push({grid,items:items.map(card)});grid.replaceChildren(...items.map(card));},scanFolderSummary:()=>"",scanning:false,maintaining:false,status(){},orderedContinueRows:()=>[rows[2]],matchesCinema:r=>!query||r.title.includes(query),revealNewestContinue(){},paintLibraryUpNext(){historyPaints++;ids.libraryUpNext.replaceChildren({id:rows[3].id,next:true});},applyHomeShelfFolds(){}});
vm.runInContext("function toggleLibrarySection(k){librarySectionFolds=window.DKUnifiedLibrary.toggleSectionFold(librarySectionFolds,k);}"+extract("const allMediaArrow=","const viewSwitches=[]")+extract("function shelf(kind,en,ru)","const movies=shelf(")+
  'this.movie=shelf("movie","Movies","Movies");this.tv=shelf("tv","TV Shows","TV Shows");this.episodes=shelf("episode","Episodes","Episodes");this.allToggle=allMediaToggle;this.cinema={movies:movie,tv,episodes,setTitleCount,applyAllMediaFold,favTV:create("div"),favRadio:create("div")};'+extract("async function renderUnifiedLibrary(","async function renderHome(")+"this.renderUnified=renderUnifiedLibrary;this.applyFold=applyAllMediaFold;",ctx);
const run=async()=>{calls.length=0;await ctx.renderUnified(1);};
(async()=>{
 check(ctx.librarySectionFolds.all&&!ctx.librarySectionFolds.movie&&!ctx.librarySectionFolds.tv,"default combined collapsed, categories open");
 await run();check(ids.libraryCollection.hidden&&calls.length===2,"only open categories mounted");
 check(calls[0].grid===ctx.movie.list&&calls[1].grid===ctx.tv.list,"Movies before TV");
 check(ids.continueWatching.children.length===1&&ids.continueWatching.children[0].id==="tv1"&&ids.continueWatching.children[0].resume===true,"Continue Watching uses exact history row");
 check(historyPaints===1&&ids.libraryUpNext.children[0].id==="tv2","Up Next uses original recommendation painter");
 check(calls[0].items.length===1&&calls[0].items[0].id==="movie2","one preferred film");
 check(calls[1].items.length===2&&calls[1].items.every(r=>r.series&&r.viewKey==="home-tv"),"series grouped and TV view setting");
 ctx.allToggle.click();await run();check(!ids.libraryCollection.hidden&&calls.length===3,"expand All Media independently");
 check(calls[0].grid===ids.libraryCollection&&calls[0].items.every(r=>r.viewKey==="all"),"All Media uses own view setting");
 ctx.movie.toggle.click();await run();check(ctx.movie.list.hidden&&!ctx.tv.list.hidden&&!ids.libraryCollection.hidden&&calls.length===2,"collapse Movies only");
 ctx.tv.toggle.click();await run();check(ctx.movie.list.hidden&&ctx.tv.list.hidden&&!ids.libraryCollection.hidden&&calls.length===1,"collapse TV only");
 ctx.allToggle.click();await run();check(calls.length===0&&[ids.libraryCollection,ctx.movie.list,ctx.tv.list].every(g=>g.hidden),"all collapse without mounted cards");
 check([ctx.allToggle,ctx.movie.toggle,ctx.tv.toggle].every(t=>t.attrs["aria-expanded"]==="false"),"accessible collapsed state");
 ctx.tv.toggle.click();query="Dexter";await run();check(calls.length===1&&calls[0].items.length===2&&ctx.tv.title.textContent==="TV Shows (2)"&&ctx.movie.title.textContent==="Movies (0)","filtered per-section counts");
 ctx.homePage="watch";ctx.movie.apply();ctx.tv.apply();ctx.applyFold();check(!ctx.movie.list.hidden&&!ctx.tv.list.hidden&&!ids.libraryCollection.hidden,"favourites and dedicated grid unaffected by Library folds");
 ctx.movie.toggle.click();check(ctx.movie.list.hidden&&!ctx.tv.list.hidden,"favourite fold independent");
 ctx.homePage="home";ctx.movie.apply();ctx.tv.apply();ctx.applyFold();check(ctx.movie.list.hidden&&!ctx.tv.list.hidden&&ids.libraryCollection.hidden,"restore Library fold states");
 const count=renderCalls;ctx.homePage="watch";ctx.tv.toggle.click();check(renderCalls===count,"existing favourites collapse does not rerender");
 check(source.includes("collection.after(shelves)")&&source.includes('n.shelves.hidden=(!watch&&!home)'),"actual DOM section order and route visibility");
 check(html.indexOf('id="continueSection"')<html.indexOf('id="libraryUpNextSection"')&&html.indexOf('id="libraryUpNextSection"')<html.indexOf('id="libraryCollection"'),"Continue Watching then Up Next above catalogue");
 check(source.includes('$("continueSection").hidden=!showHistory;')&&source.includes('$("libraryUpNextSection").hidden=!showHistory;'),"both history shelves visible on Library landing page");
 check(flat.includes("button#dkNavHome>.dk-cinema-nav-label{color:#fff!important;}"),"Windows sidebar label only white");
 check(source.includes('if(cinema&&libraryViews[viewKey||cardViewKey(row,resume,next,series)]==="list"'),"card view settings separate");
 check(source.includes("selectedSeries=seriesIdentity(row)")&&source.includes("selectedSeason=firstSeriesSeason(selectedSeries)"),"existing TV hierarchy navigation retained");
 check(helper.titleSections([]).movie.length===0&&helper.librarySectionFolds({all:false,movie:true,tv:true}).all===false,"empty catalogue and persisted fold state");
 console.log("Library sections: "+assertions+" assertions passed.");
})().catch(error=>{console.error(error);process.exitCode=1;});
