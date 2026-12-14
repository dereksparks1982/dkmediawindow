/* Reuse the real player controls and file-opening route. No playback changes. */
(()=>{"use strict";
 const byId=id=>document.getElementById(id);
 const more=byId("dkCompactMore"),advanced=byId("dkAdvancedControls"),open=byId("dkCompactOpen"),settings=advanced?.querySelector(".player-bar-settings");
 if(!more||!advanced||!open)return;
 const setExpanded=value=>{
  advanced.hidden=!value;
  more.setAttribute("aria-expanded",String(value));
  if(!value&&settings?.open)settings.open=false;
 };
 more.addEventListener("click",()=>setExpanded(advanced.hidden));
 open.addEventListener("click",()=>byId("openEmpty")?.click());
 settings?.addEventListener("toggle",()=>{if(settings.open&&advanced.hidden)setExpanded(true);});
 setExpanded(false);
})();
