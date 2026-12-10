/* DK Studio AI song brief. Local project data only; no inference or network. */
(function(root){
"use strict";
const modes=["automatic","custom","instrumental"];
const text=(v,n)=>typeof v==="string"?v.slice(0,n):"";
const integer=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
function normalize(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))raw={};
 return {schema:1,mode:modes.includes(raw.mode)?raw.mode:"automatic",
  title:text(raw.title,160),description:text(raw.description,2000),lyrics:text(raw.lyrics,12000),
  language:text(raw.language,16),duration:integer(raw.duration,10,600,120),
  bpm:integer(raw.bpm,30,300,null),key:text(raw.key,32),
  format:["wav","flac","mp3"].includes(raw.format)?raw.format:"wav",
  seed:integer(raw.seed,0,2147483647,null)};
}
function validate(raw){
 if(!raw||raw.schema!==1)throw Error("Unsupported song brief schema");
 const d=normalize(raw);
 if(!d.description.trim())throw Error("Describe the song or music you want to make");
 if(d.mode==="custom"&&!d.lyrics.trim())throw Error("Enter lyrics or choose automatic songwriting");
 if(d.language&&!/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/.test(d.language))throw Error("Use a language code such as en");
 if(d.key&&!/^[A-G](?:#|b)? (?:Major|Minor)$/.test(d.key))throw Error("Use a key such as C Major or A Minor");
 return d;
}
function mount(container,{initial,onChange,onExport,bridge,project}){
 let draft=normalize(initial);
 const node=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!==undefined)n.textContent=label;return n;};
 const panel=node("section","dk-ai-music-panel"),fields=node("div","dk-studio-fields");
 panel.append(node("h3",null,"AI Music Studio"),node("p","helper","Plan a complete song: lyrics, singing, instruments and production. Drafts are stored inside this audio project."));
 const status=node("p","helper","Checking bundled music engine…");status.setAttribute("role","status");
 function set(key,value){draft=normalize({...draft,[key]:value});onChange({...draft});}
 function field(label,key,e,read){
  const wrap=node("label","dk-studio-field",label);e.className="field";e.value=draft[key]??"";e.setAttribute("aria-label",label);
  e.addEventListener("change",()=>set(key,read?read(e.value):e.value));wrap.append(e);fields.append(wrap);return e;
 }
 function input(label,key,max){const e=node("input");e.type="text";e.maxLength=max;return field(label,key,e);}
 function area(label,key,max,rows){const e=node("textarea");e.rows=rows;e.maxLength=max;return field(label,key,e);}
 function select(label,key,choices){const e=node("select");for(const [value,name] of choices){const o=node("option",null,name);o.value=value;e.append(o);}return field(label,key,e);}
 function number(label,key,min,max,optional=false){const e=node("input");e.type="number";e.min=min;e.max=max;e.step=1;return field(label,key,e,v=>v===""&&optional?null:Number(v));}
 input("Song title","title",160);
 const mode=select("Songwriting mode","mode",[["automatic","AI writes and sings the song"],["custom","Sing my lyrics"],["instrumental","Instrumental only"]]);
 area("Describe the genre, mood, story, voice and instruments","description",2000,4);
 const lyrics=area("Your lyrics (custom mode)","lyrics",12000,7);
 function sync(){lyrics.disabled=draft.mode!=="custom";}
 mode.addEventListener("change",sync);sync();
 input("Vocal language code (optional)","language",16);
 number("Length in seconds","duration",10,600);
 number("Tempo BPM (optional)","bpm",30,300,true);
 input("Musical key (optional, e.g. C Major)","key",32);
 number("Seed (optional)","seed",0,2147483647,true);
 select("Audio export format","format",[["wav","WAV"],["flac","FLAC"],["mp3","MP3"]]);
 const controls=node("div","dk-studio-actions"),save=node("button","btn","Export song brief");
 save.type="button";save.onclick=()=>{try{onExport(validate(draft));}catch(e){status.textContent=e.message;}};
 const generate=node("button","btn","Generate complete song"),cancel=node("button","btn","Cancel generation"),exportAudio=node("button","btn","Save recording");
 const result=node("pre","helper");result.hidden=true;let job=null,pending=false,disposed=false,refreshing=false,recordingRows=[],recordingsLoaded=false,seenCompleted="";
 const recordings=node("section","dk-ai-recordings"),recordingSelect=node("select","field"),recordingInfo=node("p","helper"),recordingLyrics=node("pre","helper"),savePrevious=node("button","btn","Export selected recording");
 recordings.append(node("h4",null,"Generated recordings"),recordingSelect,recordingInfo,savePrevious,recordingLyrics);recordingSelect.setAttribute("aria-label","Generated recording");savePrevious.type="button";savePrevious.disabled=true;recordingLyrics.hidden=true;
 function selectedRecording(){const r=recordingRows.find(r=>r.id===recordingSelect.value);savePrevious.disabled=pending||!r;recordingInfo.textContent=r?Math.round(r.duration)+" seconds · "+r.format.toUpperCase()+" · "+new Date(r.generatedAt).toLocaleString():"No completed recordings in this project.";recordingLyrics.hidden=!r?.lyrics;recordingLyrics.textContent=r?.lyrics||"";return r;}
 recordingSelect.onchange=selectedRecording;
 async function loadRecordings(){const previous=recordingSelect.value;const rows=await bridge?.studioMusicRecordings?.(project);if(disposed)return;recordingRows=Array.isArray(rows)?rows:[];recordingSelect.replaceChildren();for(const r of recordingRows){const o=node("option",null,r.title+" · "+new Date(r.generatedAt).toLocaleString());o.value=r.id;recordingSelect.append(o);}if(recordingRows.some(r=>r.id===previous))recordingSelect.value=previous;recordingsLoaded=true;selectedRecording();}
 for(const button of [generate,cancel,exportAudio]){button.type="button";button.disabled=true;}
 async function refresh(){
  if(disposed||!panel.isConnected||refreshing)return;
  refreshing=true;
  try{
   const s=await bridge?.studioMusicStatus?.(project);
   if(disposed||!panel.isConnected)return;
   job=s?.job||null;
   generate.disabled=pending||!s?.available||s.busy;
   cancel.disabled=pending||!job||["completed","failed","cancelled"].includes(job.state);
   exportAudio.disabled=pending||job?.state!=="completed";
   status.textContent=job?.message||(!s?.available?"Qualified bundled music engine is not installed. Song briefs remain available.":s.busy?"Another audio project is generating a song.":"Ready to generate locally.");
   result.hidden=!job?.lyrics;result.textContent=job?.lyrics||"";
   if(!recordingsLoaded||job?.state==="completed"&&seenCompleted!==job.id){await loadRecordings();if(job?.state==="completed")seenCompleted=job.id;}
  }catch(_){generate.disabled=true;cancel.disabled=true;exportAudio.disabled=true;status.textContent="Local music engine or recording library unavailable.";}finally{refreshing=false;selectedRecording();}
 }
 async function action(fn){if(pending||disposed)return;pending=true;for(const button of [generate,cancel,exportAudio,savePrevious])button.disabled=true;try{await fn();pending=false;await refresh();}catch(e){pending=false;await refresh();if(!disposed)status.textContent=String(e.message||e);}}
 generate.onclick=()=>void action(()=>bridge.studioMusicStart(project,validate(draft)));
 cancel.onclick=()=>void action(()=>bridge.studioMusicCancel(project,job.id));
 exportAudio.onclick=()=>void action(()=>bridge.studioMusicSave(project,job.id));
 savePrevious.onclick=()=>{const r=selectedRecording();if(r)void action(()=>bridge.studioMusicSave(project,r.id));};
 controls.append(save,generate,cancel,exportAudio);panel.append(fields,controls,status,result,recordings);container.append(panel);
 const timer=setInterval(()=>{if(!pending)void refresh();},1800);void refresh();
 return ()=>{disposed=true;clearInterval(timer);};
}
const api=Object.freeze({normalize,validate,mount});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKAIMusic=api;
})(typeof window!=="undefined"?window:globalThis);
