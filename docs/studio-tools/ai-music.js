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
function pitchAt(samples,rate,centre){
 const stride=Math.max(1,Math.round(rate/8000)),sr=rate/stride;
 const n=Math.round(sr*.045),lo=Math.floor(sr/600),hi=Math.ceil(sr/75),start=Math.round(centre-n*stride/2);
 if(start<0||start+(n+hi)*stride>=samples.length)return 0;
 const data=new Float32Array(n+hi);let mean=0;
 for(let i=0;i<data.length;i++){let sum=0;for(let j=0;j<stride;j++)sum+=samples[start+i*stride+j]||0;data[i]=sum/stride;mean+=data[i];}
 mean/=data.length;let energy=0;for(let i=0;i<data.length;i++){data[i]-=mean;if(i<n)energy+=data[i]*data[i];}
 if(energy/n<.000015)return 0;
 const c=new Float32Array(hi+2);let best=0;
 for(let k=lo;k<=hi;k++){let cross=0,b=0;for(let i=0;i<n;i++){cross+=data[i]*data[i+k];b+=data[i+k]*data[i+k];}c[k]=cross/Math.sqrt(Math.max(1e-15,energy*b));best=Math.max(best,c[k]);}
 if(best<.72)return 0;
 for(let k=lo+1;k<hi;k++)if(c[k]>=c[k-1]&&c[k]>=c[k+1]&&c[k]>=Math.max(.72,best*.9)){
  const d=c[k-1]-2*c[k]+c[k+1],delta=Math.abs(d)>1e-8?.5*(c[k-1]-c[k+1])/d:0;
  return sr/(k+Math.max(-.5,Math.min(.5,delta)));
 }
 return 0;
}
function targetPitch(hz,root,scale,strength){
 const midi=69+12*Math.log2(hz/440),steps=scale==="major"?[0,2,4,5,7,9,11]:scale==="minor"?[0,2,3,5,7,8,10]:null;
 let best=Math.round(midi),distance=Infinity;
 if(steps)for(let k=Math.floor(midi)-6;k<=Math.ceil(midi)+6;k++)if(steps.includes(((k-root)%12+12)%12)&&Math.abs(k-midi)<distance){distance=Math.abs(k-midi);best=k;}
 return 440*2**((midi+(best-midi)*strength-69)/12);
}
function correctVocal(samples,rate,root=0,scale="chromatic",strength=.75){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000||rate>96000||samples.length>rate*360||!Number.isFinite(strength)||strength<0||strength>1)throw Error("Unsupported vocal input");
 if(strength===0)return new Float32Array(samples);
 const hop=Math.round(rate*.025),n=samples.length,frames=Math.ceil(n/hop),f0=new Float32Array(frames),out=new Float32Array(samples);
 for(let i=0;i<frames;i++)f0[i]=pitchAt(samples,rate,i*hop);
 const at=t=>f0[Math.max(0,Math.min(frames-1,Math.round(t/hop)))];
 for(let i=0;i<frames;){
  if(!f0[i]){i++;continue;}
  const first=i;while(i<frames&&f0[i])i++;
  const start=Math.max(0,Math.round((first-.5)*hop)),end=Math.min(n,Math.round((i-.5)*hop));
  if(end-start<rate*.08)continue;
  const len=end-start,acc=new Float32Array(len),weight=new Float32Array(len),marks=[];
  let p=rate/at(start+hop/2),m=start;
  // Lock the first pitch mark to a local waveform peak, then follow the input period.
  let peak=-Infinity;for(let k=start;k<Math.min(end,start+Math.round(p));k++)if(samples[k]>peak){peak=samples[k];m=k;}
  while(m<end){marks.push(m);p=rate/(at(m)||at(start+hop/2));const expected=m+p;let next=Math.round(expected),high=-Infinity;
   for(let k=Math.max(m+1,Math.round(expected-p*.18));k<Math.min(end,expected+p*.18);k++)if(samples[k]>high){high=samples[k];next=k;}
   m=Math.max(m+1,next);
  }
  if(marks.length<3)continue;
  let j=0;
  for(let t=marks[0];t<end;){
   while(j+1<marks.length&&Math.abs(marks[j+1]-t)<Math.abs(marks[j]-t))j++;
   const source=marks[j],hz=at(source)||at(start+hop/2),radius=Math.max(2,Math.round(rate/hz)),dest=Math.round(t);
   for(let k=-radius;k<=radius;k++){const ix=dest+k-start,src=source+k;if(ix<0||ix>=len||src<0||src>=n)continue;const w=.5+.5*Math.cos(Math.PI*k/radius);acc[ix]+=samples[src]*w;weight[ix]+=w;}
   t+=rate/targetPitch(hz,root,scale,strength);
  }
  const fade=Math.max(1,Math.round(rate*.02));
  for(let k=0;k<len;k++){const mix=Math.min(1,k/fade,(len-1-k)/fade);if(weight[k]>.02)out[start+k]=samples[start+k]*(1-mix)+acc[k]/weight[k]*mix;}
 }
 return out;
}
function encodeWav(channels,rate){
 const count=channels.length,n=channels[0].length;
 const ab=new ArrayBuffer(44+n*count*2),v=new DataView(ab);
 const tag=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
 tag(0,"RIFF");v.setUint32(4,ab.byteLength-8,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,count,true);v.setUint32(24,rate,true);v.setUint32(28,rate*count*2,true);v.setUint16(32,count*2,true);v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,n*count*2,true);
 let o=44;for(let i=0;i<n;i++)for(let c=0;c<count;c++){const x=Math.max(-1,Math.min(1,channels[c][i]||0));v.setInt16(o,Math.round(x*(x<0?32768:32767)),true);o+=2;}
 return ab;
}

function clipPlan(duration,offset,edit={}){
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
 const trimIn=clamp(edit.trimIn,0,duration),trimOut=clamp(edit.trimOut,0,duration-trimIn);
 const length=Math.max(0,duration-trimIn-trimOut),skip=clamp(-offset,0,length),playLength=length-skip;
 let fadeIn=clamp(edit.fadeIn,0,length),fadeOut=clamp(edit.fadeOut,0,length);
 if(fadeIn+fadeOut>length){const ratio=length/(fadeIn+fadeOut);fadeIn*=ratio;fadeOut*=ratio;}
 return {start:Math.max(0,offset),source:trimIn+skip,length:playLength,clipLength:length,skip,fadeIn,fadeOut,end:Math.max(0,offset)+playLength};
}
function envelope(plan,elapsed){
 return Math.max(0,Math.min(1,plan.fadeIn?elapsed/plan.fadeIn:1,plan.fadeOut?(plan.clipLength-elapsed)/plan.fadeOut:1));
}
function audibleTracks(tracks){
 const unmuted=tracks.filter(t=>!t.muted);
 return unmuted.some(t=>t.edit?.solo)?unmuted.filter(t=>t.edit?.solo):unmuted;
}
function scheduleClip(audio,t,base,destination,volume=1){
 const buffer=t.corrected||t.data,plan=clipPlan(buffer.duration,t.offset,t.edit);
 if(plan.length<=.001)return null;
 const s=audio.createBufferSource(),g=audio.createGain(),p=audio.createStereoPanner();
 s.buffer=buffer;p.pan.value=t.pan;
 const at=base+plan.start,level=t.gain*volume,first=plan.skip,last=first+plan.length;
 g.gain.setValueAtTime(level*envelope(plan,first),at);
 const knots=[plan.fadeIn,plan.clipLength-plan.fadeOut,last].filter(x=>x>first&&x<=last).sort((a,b)=>a-b);
 for(const x of new Set(knots))g.gain.linearRampToValueAtTime(level*envelope(plan,x),at+x-first);
 s.connect(g).connect(p).connect(destination);s.start(at,plan.source,plan.length);
 return s;
}
function mountHybrid(container,bridge,project){
 const node=(tag,label)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;return n;};
 const panel=node("section"),rows=node("div"),status=node("p","Loading private project recordings…");
 panel.className="dk-ai-recordings";status.className="helper";status.setAttribute("role","status");
 const buttons=node("div");buttons.className="dk-studio-actions";
 function button(label,fn,parent=buttons){const b=node("button",label);b.className="btn";b.type="button";b.onclick=()=>void perform(fn);parent.append(b);return b;}
 function field(label,el,parent=buttons){const l=node("label",label);l.className="dk-studio-field";el.className="field";l.append(el);parent.append(l);return el;}
 function select(items){const s=node("select");for(const [v,t] of items){const o=node("option",t);o.value=v;s.append(o);}return s;}
 function num(value,min,max,step){const i=node("input");i.type="number";i.value=value;i.min=min;i.max=max;i.step=step;return i;}
 const origin=field("Import as",select([["human","Real vocal or instrument"],["ai","AI-generated backing or vocal"]]));
 const picker=field("Import audio",node("input"));picker.type="file";picker.accept="audio/*,.wav,.flac,.mp3,.m4a,.ogg,.webm";picker.multiple=true;
 const backing=node("input");backing.type="checkbox";backing.checked=true;field("Play existing tracks while recording (headphones recommended)",backing);
 const tracks=[];let ctx=null,rec=null,mic=null,preview=[],timer=null,disposed=false,busy=false,url=null,scope=null,revision=0,ready=false,saveTail=Promise.resolve(),saveFailed=false;
 const player=node("audio");player.controls=true;player.preload="none";
 const MAX=360,RATE=44100,LIMIT=4;
 const say=m=>{if(!disposed)status.textContent=m;};
 async function perform(fn){if(disposed||busy||!ready)return;busy=true;try{await fn();}catch(e){say(String(e?.message||e));}finally{busy=false;}}
 const call=(action,value,extra)=>bridge.studioHybridAction(project,scope,action,value,extra);
 const metadata=t=>({id:t.id,original:t.originalId,corrected:t.correctedId,name:t.name,source:t.source,gain:t.gain,pan:t.pan,offset:t.offset,muted:t.muted,tune:{...t.tune},edit:{...t.edit}});
 function persist(){
  if(disposed||!ready)return Promise.reject(Error("Project unavailable"));
  const snapshot=tracks.map(metadata);
  const next=saveTail.catch(()=>{}).then(async()=>{revision=await call("save",revision,snapshot);saveFailed=false;say("Project saved locally · "+snapshot.length+" tracks.");});
  saveTail=next;next.catch(e=>{saveFailed=true;say("Project NOT saved: "+String(e?.message||e));});return next;
 }
 const change=()=>{void persist().catch(()=>{});};
 async function restore(){
  try{
   if(!bridge?.studioHybridOpen||!bridge?.studioHybridAction)throw Error("Private project storage not installed");
   const m=await bridge.studioHybridOpen(project);if(disposed)return;
   scope=m.scope;revision=m.revision;
   const loaded=[];
   for(const t of m.tracks){
    const bytes=await call("get",t.original);if(disposed)return;
    const original=new Blob([bytes]),data=await context().decodeAudioData(await original.arrayBuffer());
    let corrected=null;if(t.corrected){const b=await call("get",t.corrected);if(disposed)return;corrected=await context().decodeAudioData(await new Blob([b]).arrayBuffer());}
    if(disposed)return;
    if(data.duration>MAX||data.numberOfChannels>2||corrected&&(corrected.duration>MAX||corrected.numberOfChannels!==1))throw Error("Saved track exceeds supported audio bounds");
    loaded.push({...t,edit:t.edit||{trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false},original,originalId:t.original,corrected,correctedId:t.corrected,data});
   }
   if(disposed)return;tracks.push(...loaded);ready=true;draw();say("Private project loaded · "+tracks.length+" tracks.");
  }catch(e){say("Project could not open; existing media left untouched: "+String(e?.message||e));}
 }
 function context(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:RATE});return ctx;}
 function stopPreview(){for(const s of preview){try{s.stop();}catch(_){}try{s.disconnect();}catch(_){}}preview=[];}
 function stopMic(){if(timer){clearTimeout(timer);timer=null;}if(mic){mic.getTracks().forEach(t=>t.stop());mic=null;}stopPreview();}
 function download(blob,name){const u=URL.createObjectURL(blob),a=node("a");a.href=u;a.download=name;panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}
 async function add(blob,name,source){
  if(tracks.length>=LIMIT)throw Error("Four tracks per project in this build");
  if(blob.size>100*1024*1024)throw Error("Audio file exceeds 100 MB");
  const data=await context().decodeAudioData(await blob.arrayBuffer());
  if(disposed)return;
  if(data.duration>MAX||data.numberOfChannels>2)throw Error("Use mono or stereo audio no longer than six minutes");
  const id=await call("put",new Uint8Array(await blob.arrayBuffer()));if(disposed)return;
  tracks.push({id,originalId:id,correctedId:null,name:String(name).slice(0,240)||"Recording",source,original:blob,data,corrected:null,gain:1,pan:0,offset:0,muted:false,tune:{root:0,scale:"chromatic",strength:75},edit:{trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false}});draw();await persist();
 }
 picker.onchange=()=>{const files=Array.from(picker.files||[]),kind=origin.value;picker.value="";void perform(async()=>{if(rec)throw Error("Stop recording first");for(const f of files)await add(f,f.name,kind);});};
 const record=button("Record microphone",async()=>{
  if(rec)throw Error("Already recording");if(tracks.length>=LIMIT)throw Error("Remove a track before recording");
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")throw Error("Microphone recording is unavailable in this runtime");
  player.pause();const audio=context();await audio.resume();
  mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
  if(disposed){stopMic();return;}
  try{
   const chunks=[],r=new MediaRecorder(mic);let failed=false;rec=r;
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onerror=()=>{failed=true;say("Microphone recording failed");try{if(r.state!=="inactive")r.stop();}catch(_){}stopMic();rec=null;record.disabled=false;stop.disabled=true;};
   r.onstop=()=>{stopMic();rec=null;record.disabled=false;stop.disabled=true;if(disposed||failed||!chunks.length)return;const type=r.mimeType||chunks[0].type||"audio/webm",ext=type.includes("ogg")?"ogg":type.includes("mp4")?"m4a":"webm";void perform(()=>add(new Blob(chunks,{type}),"Vocal-"+Date.now()+"."+ext,"human"));};
   r.start(1000);record.disabled=true;stop.disabled=false;
   if(backing.checked){const when=audio.currentTime+.03,active=audibleTracks(tracks);for(const t of active){const source=scheduleClip(audio,t,when,audio.destination,1/Math.max(1,active.length));if(source)preview.push(source);}}
   timer=setTimeout(()=>{if(r.state==="recording")r.stop();},MAX*1000);say("Recording your real voice or instrument. Stop when finished.");
  }catch(e){if(rec&&rec.state!=="inactive")try{rec.stop();}catch(_){}rec=null;stopMic();record.disabled=false;stop.disabled=true;throw e;}
 });
 const stop=button("Stop recording",()=>{if(rec?.state==="recording")rec.stop();});stop.disabled=true;

 const waveformCache=new WeakMap();
 const timeline=node("section");timeline.className="dk-ai-recordings";
 const ruler=node("div");ruler.style.cssText="display:flex;justify-content:space-between;font-size:.8rem;opacity:.85";
 const timelineRows=node("div");timeline.append(node("h4","Multitrack timeline · drag a waveform to move its track"),ruler,timelineRows);
 function peaks(buffer){
  let result=waveformCache.get(buffer);if(result)return result;
  const bins=720,resultMin=new Float32Array(bins),resultMax=new Float32Array(bins),step=Math.max(1,Math.floor(buffer.length/bins));
  for(let ch=0;ch<buffer.numberOfChannels;ch++){const d=buffer.getChannelData(ch);for(let b=0;b<bins;b++){const begin=Math.floor(b*d.length/bins),end=Math.min(d.length,begin+step);let lo=0,hi=0;for(let i=begin;i<end;i+=Math.max(1,Math.floor(step/160))){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i]);}resultMin[b]=Math.min(resultMin[b],lo);resultMax[b]=Math.max(resultMax[b],hi);}}
  result={min:resultMin,max:resultMax};waveformCache.set(buffer,result);return result;
 }
 function redrawTimeline(){
  const total=Math.max(5,Math.ceil(Math.max(0,...tracks.map(t=>clipPlan((t.corrected||t.data).duration,t.offset,t.edit).end))/5)*5);
  ruler.replaceChildren();for(let i=0;i<=5;i++){const t=total*i/5,m=Math.floor(t/60),sec=t%60;ruler.append(node("span",m+":"+String(sec).padStart(2,"0")));}
  timelineRows.replaceChildren();
  for(const t of tracks){
   const label=node("div",t.name+(t.edit.solo?" · Solo":"")+(t.muted?" · Muted":""));label.style.cssText="font-size:.85rem;overflow-wrap:anywhere";
   const c=node("canvas");c.width=900;c.height=56;c.style.cssText="width:100%;height:56px;display:block;background:#101214;border:1px solid #484c50;border-radius:4px;touch-action:none;cursor:grab";c.setAttribute("aria-label",t.name+" waveform. Use Offset seconds for keyboard positioning.");
   const data=t.corrected||t.data,plan=clipPlan(data.duration,t.offset,t.edit),pk=peaks(data),g=c.getContext("2d"),w=c.width,h=c.height;
   function paint(offset){
    const p=clipPlan(data.duration,offset,t.edit);
    g.clearRect(0,0,w,h);g.strokeStyle="#393d40";
    for(let i=0;i<=5;i++){g.beginPath();g.moveTo(i*w/5,0);g.lineTo(i*w/5,h);g.stroke();}
    if(p.length<=0)return;
    const left=p.start/total*w,right=Math.min(w,p.end/total*w);
    g.fillStyle=t.source==="ai"?"#273d52":"#25493f";g.globalAlpha=t.muted?.35:1;g.fillRect(left,2,right-left,h-4);
    g.strokeStyle=t.source==="ai"?"#89b7e0":"#8bd5bd";g.beginPath();
    for(let x=Math.max(0,Math.ceil(left));x<right;x++){const sec=x/w*total-p.start,idx=Math.min(pk.min.length-1,Math.max(0,Math.floor((p.source+sec)/data.duration*pk.min.length))),amp=envelope(p,p.skip+sec);g.moveTo(x,h/2-pk.max[idx]*amp*(h/2-4));g.lineTo(x,h/2-pk.min[idx]*amp*(h/2-4));}g.stroke();g.globalAlpha=1;
   }
   paint(t.offset);
   let drag=null;
   c.onpointerdown=e=>{if(!ready||busy||rec||e.button!==0||!g)return;const x=(e.clientX-c.getBoundingClientRect().left)/c.getBoundingClientRect().width*total;if(x<plan.start||x>plan.end)return;drag={id:e.pointerId,x:e.clientX,offset:t.offset,next:t.offset};c.setPointerCapture(e.pointerId);c.style.cursor="grabbing";};
   c.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;drag.next=Math.round(Math.max(-30,Math.min(30,drag.offset+(e.clientX-drag.x)/c.getBoundingClientRect().width*total))*100)/100;paint(drag.next);};
   c.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;t.offset=drag.next;drag=null;draw();change();};
   c.onpointercancel=()=>{drag=null;c.style.cursor="grab";paint(t.offset);};
   timelineRows.append(label,c);
  }
 }
 function draw(){
  redrawTimeline();
  rows.replaceChildren();for(const t of tracks){const r=node("section"),controls=node("div");controls.className="dk-studio-actions";r.append(node("h4",t.name+" · "+(t.source==="ai"?"AI":"Real")+" · "+t.data.duration.toFixed(1)+"s"),controls);
   const gain=field("Gain",num(t.gain,0,2,.05),controls),pan=field("Pan",num(t.pan,-1,1,.05),controls),offset=field("Offset seconds",num(t.offset,-30,30,.01),controls);
   gain.onchange=()=>{t.gain=Math.max(0,Math.min(2,Number(gain.value)||0));change();};pan.onchange=()=>{t.pan=Math.max(-1,Math.min(1,Number(pan.value)||0));change();};offset.onchange=()=>{t.offset=Math.max(-30,Math.min(30,Number(offset.value)||0));redrawTimeline();change();};
   const mute=node("input");mute.type="checkbox";mute.checked=t.muted;field("Mute",mute,controls);mute.onchange=()=>{t.muted=mute.checked;redrawTimeline();change();};
   const solo=node("input");solo.type="checkbox";solo.checked=t.edit.solo;field("Solo",solo,controls);solo.onchange=()=>{t.edit.solo=solo.checked;redrawTimeline();change();};
   const duration=t.data.duration,trimIn=field("Trim start (s)",num(t.edit.trimIn,0,duration,.01),controls),trimOut=field("Trim end (s)",num(t.edit.trimOut,0,duration,.01),controls),fadeIn=field("Fade in (s)",num(t.edit.fadeIn,0,30,.01),controls),fadeOut=field("Fade out (s)",num(t.edit.fadeOut,0,30,.01),controls);
   const editChange=()=>{
    const val=(el,max)=>Math.max(0,Math.min(max,Number(el.value)||0));
    t.edit.trimIn=val(trimIn,Math.max(0,duration-.01));t.edit.trimOut=val(trimOut,Math.max(0,duration-t.edit.trimIn-.01));
    t.edit.fadeIn=val(fadeIn,30);t.edit.fadeOut=val(fadeOut,30);
    trimIn.value=t.edit.trimIn;trimOut.value=t.edit.trimOut;fadeIn.value=t.edit.fadeIn;fadeOut.value=t.edit.fadeOut;
    redrawTimeline();change();
   };trimIn.onchange=trimOut.onchange=fadeIn.onchange=fadeOut.onchange=editChange;
   button("Reset clip edits",async()=>{t.edit={trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false};draw();await persist();},controls);
   const root=field("Key",select(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].map((x,i)=>[String(i),x])),controls);
   const scale=field("Scale",select([["chromatic","Chromatic"],["major","Major"],["minor","Minor"]]),controls);
   const strength=field("Correction %",num(t.tune.strength,0,100,5),controls);
   root.value=String(t.tune.root);scale.value=t.tune.scale;
   const setTune=()=>{t.tune={root:Number(root.value),scale:scale.value,strength:Math.max(0,Math.min(100,Number(strength.value)||0))};change();};
   root.onchange=scale.onchange=strength.onchange=setTune;
   button("Pitch correct vocal",async()=>{if(rec)throw Error("Stop recording first");say("Analysing monophonic vocal; original remains unchanged.");await new Promise(r=>setTimeout(r,20));if(disposed)return;const d=t.data,mono=new Float32Array(d.length);for(let c=0;c<d.numberOfChannels;c++){const a=d.getChannelData(c);for(let i=0;i<a.length;i++)mono[i]+=a[i]/d.numberOfChannels;}
    const s=Math.max(0,Math.min(100,Number(strength.value)||0))/100,pcm=correctVocal(mono,d.sampleRate,Number(root.value),scale.value,s),b=context().createBuffer(1,pcm.length,d.sampleRate);b.copyToChannel(pcm,0);const id=await call("put",new Uint8Array(encodeWav([pcm],d.sampleRate)));if(disposed)return;t.corrected=b;t.correctedId=id;t.tune={root:Number(root.value),scale:scale.value,strength:s*100};redrawTimeline();await persist();},controls);
   button("Use original",async()=>{t.corrected=null;t.correctedId=null;redrawTimeline();await persist();},controls);
   button("Export original",()=>download(t.original,t.name),controls);
   button("Export corrected WAV",()=>{if(!t.corrected)throw Error("Pitch correct this track first");download(new Blob([encodeWav([t.corrected.getChannelData(0)],t.corrected.sampleRate)],{type:"audio/wav"}),"corrected-"+t.name.replace(/\.[^.]+$/,"")+".wav");},controls);
   button("Remove from mix",async()=>{if(rec)throw Error("Stop recording first");if(!window.confirm("Remove this track from the mix? Its saved original will remain on disk."))return;tracks.splice(tracks.indexOf(t),1);draw();await persist();},controls);rows.append(r);}
 }
 async function mix(){
  if(rec)throw Error("Stop recording first");const active=audibleTracks(tracks).filter(t=>clipPlan((t.corrected||t.data).duration,t.offset,t.edit).length>.001);if(!active.length)throw Error("Add, unmute or untrim tracks first");
  const length=Math.ceil(Math.max(...active.map(t=>clipPlan((t.corrected||t.data).duration,t.offset,t.edit).end))*RATE);if(length<=0||length>(MAX+30)*RATE)throw Error("Invalid mix duration");
  const offline=new OfflineAudioContext(2,length,RATE);
  for(const t of active)scheduleClip(offline,t,0,offline.destination);
  const output=await offline.startRendering(),channels=[output.getChannelData(0),output.getChannelData(1)];let peak=0;for(const c of channels)for(let i=0;i<c.length;i++)peak=Math.max(peak,Math.abs(c[i]));
  if(peak>.98)for(const c of channels)for(let i=0;i<c.length;i++)c[i]*=.98/peak;
  say(peak>.98?"Mix peak reduced to avoid clipping; originals unchanged.":"Mix ready; originals unchanged.");
  return new Blob([encodeWav(channels,RATE)],{type:"audio/wav"});
 }
 button("Save project",()=>persist());
 button("Preview mix",async()=>{const blob=await mix();if(disposed)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);player.src=url;await player.play();});
 button("Export stereo WAV",async()=>{const b=await mix();if(!disposed)download(b,"DK-Hybrid-Mix.wav");});
 panel.append(node("h3","Hybrid recording and vocal tuning"),node("p","Record your own singing or instruments, add AI backing tracks from your generated recordings, apply optional offline monophonic pitch correction, and combine them in a stereo mix. Pitch tuning is an initial natural-correction algorithm, not a licensed Auto-Tune plugin. Use headphones for backing playback; adjust track offsets for recording latency."),buttons,timeline,rows,player,status);container.append(panel);
 void restore();
 return {importGenerated:async(id)=>{if(!ready||disposed||busy||rec)throw Error("Hybrid workspace is not ready");busy=true;try{const song=await call("generated",id);if(disposed)return;await add(new Blob([song.bytes]),song.name,"ai");}finally{busy=false;}},
 dispose:()=>{disposed=true;if(rec&&rec.state!=="inactive")try{rec.stop();}catch(_){}stopMic();player.pause();player.removeAttribute("src");if(url)URL.revokeObjectURL(url);if(ctx)void ctx.close().catch(()=>{});tracks.length=0;}};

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
 const hybrid=mountHybrid(container,bridge,project);
 const addGenerated=node("button","btn","Add selected recording to hybrid mix");addGenerated.type="button";
 addGenerated.onclick=()=>{const r=selectedRecording();if(r)void action(()=>hybrid.importGenerated(r.id));};recordings.append(addGenerated);
 const timer=setInterval(()=>{if(!pending)void refresh();},1800);void refresh();
 return ()=>{disposed=true;clearInterval(timer);hybrid.dispose();};
}
const api=Object.freeze({normalize,validate,mount,pitchAt,targetPitch,correctVocal,encodeWav,clipPlan,envelope,audibleTracks});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKAIMusic=api;
})(typeof window!=="undefined"?window:globalThis);
