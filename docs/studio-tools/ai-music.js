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
function mount(container,{initial,onChange,onExport}){
 let draft=normalize(initial);
 const node=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!==undefined)n.textContent=label;return n;};
 const panel=node("section","dk-ai-music-panel"),fields=node("div","dk-studio-fields");
 panel.append(node("h3",null,"AI Music Studio"),node("p","helper","Plan a complete song: lyrics, singing, instruments and production. Drafts are stored inside this audio project."));
 const status=node("p","helper","Engine not packaged yet. Song generation is unavailable in this scaffold.");status.setAttribute("role","status");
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
 controls.append(save);panel.append(fields,controls,status);container.append(panel);
}
const api=Object.freeze({normalize,validate,mount});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKAIMusic=api;
})(typeof window!=="undefined"?window:globalThis);
