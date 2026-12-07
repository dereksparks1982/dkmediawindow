"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../.."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const appearance=read("docs/appearance.js"),css=read("docs/appearance.css"),tiles=read("docs/experimental.js"),sidebar=read("docs/metro-sidebar.js");
for(const src of [appearance,tiles,sidebar])new vm.Script(src);
assert(appearance.includes('purple:"DK Purple (program-wide)"'));assert(css.includes('var(--dk-tile-custom,#7935b8)'));assert(css.includes('var(--dk-sidebar-tile-color,#7935b8)'));assert(css.includes('var(--dk-personal-custom,#7935b8)'));assert(tiles.includes('fixedWhiteInk:true,current:tile.color'));assert(sidebar.includes('fixedWhiteInk:true,current:t.color'));console.log("PASS purple theme and independent tile colour source contracts");
