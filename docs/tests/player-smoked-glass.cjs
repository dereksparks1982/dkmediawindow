"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
const css=fs.readFileSync(path.join(root,"player-smoked-glass.css"),"utf8"),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
assert(html.indexOf("player-smoked-glass.css")<html.indexOf("appearance.css"));
for(const file of ["button.webp","toggle.webp"]){const relative="assets/themes/black-glass/future-controls/"+file;assert(css.includes(relative));assert(fs.existsSync(path.join(root,relative)));}
assert(css.includes("47% 16% fill"));assert(css.includes("--dk-seek-progress"));assert(css.includes("--dk-volume-progress"));assert(css.includes("forced-colors:none"));assert(css.includes("#playPause.is-playing"));assert(css.includes("#recordVideo[aria-pressed"));
assert(html.includes('id="seek" class="range" type="range"'));assert(html.includes('id="volume" min="0"'));
console.log("Player glass source contracts passed.");
