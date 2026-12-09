/* Compact menus: move original nodes, never replace command handlers. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DKCompactMenus=api;})(globalThis,function(){
"use strict";
function reset(menu){for(const section of Array.from(menu.children).filter(n=>n.classList.contains("dk-compact-section"))){const body=section.lastElementChild;section.replaceWith(...Array.from(body.children));}}
function group(menu,sections,fit=()=>{}){
 const used=new Set(),original=Array.from(menu.children);
 for(const [label,nodes] of sections){const items=nodes.filter(n=>n&&n.parentElement===menu&&!used.has(n));if(!items.length)continue;items.forEach(n=>used.add(n));const doc=menu.ownerDocument,section=doc.createElement("div"),toggle=doc.createElement("button"),body=doc.createElement("div");section.className="dk-compact-section";toggle.type="button";toggle.className="dk-compact-toggle";toggle.textContent=label;toggle.setAttribute("aria-expanded","false");body.className="dk-compact-items";body.hidden=true;section.hidden=items.every(n=>n.hidden);section.append(toggle,body);menu.append(section);body.append(...items);
 toggle.onclick=event=>{event.stopPropagation();const expand=body.hidden;for(const sibling of menu.children){if(!sibling.classList.contains("dk-compact-section"))continue;sibling.lastElementChild.hidden=true;sibling.firstElementChild.setAttribute("aria-expanded","false");}body.hidden=!expand;toggle.setAttribute("aria-expanded",String(expand));fit();toggle.focus();};
 }
 return original.filter(n=>!used.has(n));
}
function classifyTile(label,sidebar=false){const s=String(label).trim();if(/^Remove from (Continue Watching|Up Next)$/.test(s)||/^Mark (?:Entire Series |Season )?as (?:Un)?watched$/i.test(s))return "";if(/^Turn (On|Off) Live Tiles$/.test(s)||/^(Open|Go to|Tune to|View displayed title|Stop playback|Play(?:$| Last ))/.test(s))return "";
 if(/^Resize|^Move tile$|^Move to |^(Lock|Unlock) (tile|Home layout|sidebar)$/.test(s))return "Layout";
 if(/^(Turn This Live Tile|Enable live tile|Disable live tile|Previous title|Next title|Previous station|Next station)/.test(s))return "Live Tiles";
 if(/^Tile colour/.test(s))return "Appearance";
 if(/^(Reset|Undo|Restore Factory|Unpin)/.test(s))return "Reset and removal";
 return "Media actions";
}
function tile(menu,{tile=false,sidebar=false,fit}={}){const buckets=new Map();let saved=false,homeLayouts=false;for(const n of Array.from(menu.children)){let key;const label=n.textContent.trim();if(n.classList.contains("dk-sidebar-layout-heading")){saved=true;key="Saved layouts";}else if(n.classList.contains("dk-layout-menu-heading")){homeLayouts=true;key="Saved layouts";}else if(n.classList.contains("dk-tile-resize-options"))key="Layout";else if(saved){key=/^(Lock sidebar|Unlock sidebar)$/.test(label)?"Layout":/^(Reset|Undo)/.test(label)?"Reset and removal":"Saved layouts";}else if(!tile&&!sidebar){key=/^Turn (On|Off) Live Tiles$/.test(label)||/^(Lock|Unlock) Home layout$/.test(label)?"":/^(✓ )?Background:/.test(label)?"Appearance":/^(Restore Factory|Undo|Reset)/.test(label)?"Reset and removal":/^(Rename section|Expand category|Move section|Remove section|Add section)/.test(label)?"Sections":/^(✓ )?(Fill Window|Proportional Fit|Manual size|Tile spacing:|Done editing|Edit layout)/.test(label)?"Layout":homeLayouts?"Saved layouts":"Layout";}else key=classifyTile(label,sidebar);
 if(key){if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(n);}}
 group(menu,["Media actions","Live Tiles","Layout","Saved layouts","Sections","Appearance","Reset and removal"].map(k=>[k,buckets.get(k)||[]]),fit);
}
return Object.freeze({reset,group,tile,classifyTile});
});