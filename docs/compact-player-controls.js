/* Reuse existing controls and file-opening route. No player state changes. */
(()=>{"use strict";
 const byId=id=>document.getElementById(id);
 const more=byId("dkCompactMore"),advanced=byId("dkAdvancedControls"),open=byId("dkCompactOpen"),settings=advanced?.querySelector(".player-bar-settings");
 if(!more||!advanced||!open)return;
 const setExpanded=value=>{
  if(!value&&settings?.open)settings.open=false;
  if(!value&&advanced.contains(document.activeElement))more.focus({preventScroll:true});
  advanced.hidden=!value;
  more.setAttribute("aria-expanded",String(value));
 };
 more.addEventListener("click",()=>setExpanded(advanced.hidden));
 open.addEventListener("click",()=>byId("openEmpty")?.click());
 advanced.addEventListener("keydown",event=>{if(event.key==="Escape"&&!settings?.open){event.preventDefault();event.stopPropagation();setExpanded(false);more.focus({preventScroll:true});}});
 setExpanded(false);
})();
