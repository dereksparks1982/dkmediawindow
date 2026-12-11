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
function correctVocal(samples,rate,root=0,scale="chromatic",strength=.75,pitchMap=null){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000||rate>96000||samples.length>rate*360||!Number.isFinite(strength)||strength<0||strength>1)throw Error("Unsupported vocal input");
 if(strength===0&&!pitchMap)return new Float32Array(samples);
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
   const target=pitchMap?pitchMap(hz):targetPitch(hz,root,scale,strength);t+=rate/Math.max(30,Math.min(1600,Number.isFinite(target)?target:hz));
  }
  const fade=Math.max(1,Math.round(rate*.02));
  for(let k=0;k<len;k++){const mix=Math.min(1,k/fade,(len-1-k)/fade);if(weight[k]>.02)out[start+k]=samples[start+k]*(1-mix)+acc[k]/weight[k]*mix;}
 }
 return out;
}

function harmonyTarget(hz,root,scale,interval,diatonic=false){
 const midi=69+12*Math.log2(hz/440);
 if(!diatonic||scale==="chromatic")return hz*Math.pow(2,interval/12);
 const steps=scale==="minor"?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
 const scaleNote=i=>root+12*Math.floor(i/7)+steps[((i%7)+7)%7];
 const approx=Math.floor((midi-root)/12)*7;
 let degree=approx,best=Infinity;
 for(let i=approx-7;i<=approx+13;i++){const d=Math.abs(midi-scaleNote(i));if(d<best){best=d;degree=i;}}
 // Preserve slight expressive deviations from the nearest scale tone.
 const target=scaleNote(degree+interval)+(midi-scaleNote(degree));
 return 440*Math.pow(2,(target-69)/12);
}
function vocalLayer(samples,rate,kind,root,scale,interval,width){
 if(!["interval","diatonic","double","choir"].includes(kind)||!Number.isInteger(interval)||Math.abs(interval)>12||!Number.isFinite(width)||width<0||width>1)throw Error("Invalid vocal layer settings");
 const n=samples.length;
 const specs=kind==="double"?[{shift:-.09,pan:-width,delay:.014,gain:.7},{shift:.09,pan:width,delay:.024,gain:.7}]:
 kind==="choir"?[{degree:-2,pan:-width,delay:.012,gain:.55},{degree:2,pan:width,delay:.019,gain:.55},{shift:12,pan:0,delay:.027,gain:.35}]:
 [{degree:kind==="diatonic"?interval:undefined,shift:kind==="interval"?interval:undefined,pan:0,delay:0,gain:1}];
 const left=new Float32Array(n),right=new Float32Array(n);
 for(const voice of specs){
  const mapper=hz=>voice.degree!==undefined?harmonyTarget(hz,root,scale,voice.degree,true):hz*Math.pow(2,voice.shift/12);
  const pcm=correctVocal(samples,rate,root,scale,1,mapper);
  const offset=Math.round(rate*voice.delay),angle=(voice.pan+1)*Math.PI/4,l=voice.gain*Math.cos(angle),r=voice.gain*Math.sin(angle);
  for(let i=offset;i<n;i++){left[i]+=pcm[i-offset]*l;right[i]+=pcm[i-offset]*r;}
 }
 let peak=0;for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 if(peak>.95){const gain=.95/peak;for(let i=0;i<n;i++){left[i]*=gain;right[i]*=gain;}}
 return [left,right];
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
function defaultFx(){return {enabled:false,highpass:80,low:0,mid:0,high:0,threshold:-24,ratio:3,gate:-55,deess:0,reverb:0,echo:0,delay:.25};}
function detectorBlock(channels,start,end,sampleRate){
 let sum=0,high=0,n=0;
 const step=Math.max(1,Math.floor(sampleRate/44100)),rate=sampleRate/step,alpha=Math.exp(-2*Math.PI*5000/rate);
 for(const data of channels){
  let lp=data[Math.max(0,start-step)]||0;
  for(let i=start;i<end;i+=step){const x=data[i]||0;lp=alpha*lp+(1-alpha)*x;const h=x-lp;sum+=x*x;high+=h*h;n++;}
 }
 return {db:10*Math.log10(Math.max(1e-12,sum/Math.max(1,n))),highFraction:high/Math.max(1e-12,sum)};
}
function detectorTargets(block,fx){
 const openness=Math.max(0,Math.min(1,(block.db-fx.gate+4)/8));
 const gate=fx.gate<=-80?1:.015+.985*openness;
 const sibilance=Math.max(0,Math.min(1,(block.highFraction-.10)/.28));
 const level=Math.max(0,Math.min(1,(block.db+55)/20));
 return {gate,highDb:-fx.deess*sibilance*level};
}
function effectTail(t){const fx=t.fx||defaultFx();return fx.enabled?Math.max(fx.reverb>0?1.2:0,fx.echo>0?fx.delay:0):0;}
function buildTrackEffects(audio,source,buffer,plan,at,fx,nodes){
 if(!fx?.enabled)return source;
 const gate=audio.createGain(),hp=audio.createBiquadFilter(),low=audio.createBiquadFilter(),mid=audio.createBiquadFilter(),high=audio.createBiquadFilter(),deess=audio.createBiquadFilter(),comp=audio.createDynamicsCompressor();
 nodes.push(gate,hp,low,mid,high,deess,comp);
 hp.type="highpass";hp.frequency.value=fx.highpass;hp.Q.value=.707;
 low.type="lowshelf";low.frequency.value=180;low.gain.value=fx.low;
 mid.type="peaking";mid.frequency.value=1200;mid.Q.value=.8;mid.gain.value=fx.mid;
 high.type="highshelf";high.frequency.value=4500;high.gain.value=fx.high;
 deess.type="highshelf";deess.frequency.value=5500;
 comp.threshold.value=fx.threshold;comp.ratio.value=fx.ratio;comp.knee.value=12;comp.attack.value=.008;comp.release.value=.12;
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),rate=buffer.sampleRate;
 const step=Math.max(1,Math.round(rate*.025)),first=Math.floor(plan.source*rate),last=Math.min(buffer.length,Math.ceil((plan.source+plan.length)*rate));
 let previous=null;
 for(let i=first;i<last;i+=step){
  const target=detectorTargets(detectorBlock(channels,i,Math.min(last,i+step),rate),fx),time=at+(i-first)/rate;
  if(!previous){gate.gain.setValueAtTime(target.gate,time);deess.gain.setValueAtTime(target.highDb,time);}
  else{
   if(Math.abs(previous.gate-target.gate)>.015)gate.gain.setTargetAtTime(target.gate,time,target.gate>previous.gate?.008:.06);
   if(Math.abs(previous.highDb-target.highDb)>.1)deess.gain.setTargetAtTime(target.highDb,time,target.highDb<previous.highDb?.008:.045);
  }
  previous=target;
 }
 source.connect(gate).connect(hp).connect(low).connect(mid).connect(high).connect(deess).connect(comp);
 return comp;
}
const impulseCache=new WeakMap();
function roomImpulse(audio){
 let impulse=impulseCache.get(audio);if(impulse)return impulse;
 const rate=audio.sampleRate,length=Math.ceil(rate*1.2);impulse=audio.createBuffer(2,length,rate);
 let state=872341;
 for(let ch=0;ch<2;ch++){const d=impulse.getChannelData(ch);for(let i=0;i<length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;d[i]=(state/4294967296*2-1)*Math.pow(1-i/length,3);}}
 impulseCache.set(audio,impulse);return impulse;
}
function connectSpace(audio,source,destination,fx,nodes){
 if(!fx?.enabled||(!fx.reverb&&!fx.echo)){source.connect(destination);return;}
 const dry=audio.createGain();dry.gain.value=1;source.connect(dry).connect(destination);nodes.push(dry);
 if(fx.reverb>0){
  const room=audio.createConvolver(),wet=audio.createGain();room.buffer=roomImpulse(audio);wet.gain.value=fx.reverb;
  source.connect(room).connect(wet).connect(destination);nodes.push(room,wet);
 }
 if(fx.echo>0){
  const delay=audio.createDelay(1),wet=audio.createGain();delay.delayTime.value=fx.delay;wet.gain.value=fx.echo;
  source.connect(delay).connect(wet).connect(destination);nodes.push(delay,wet);
 }
}
function scheduleClip(audio,t,base,destination,volume=1){
 const buffer=t.corrected||t.data,plan=clipPlan(buffer.duration,t.offset,t.edit);
 if(plan.length<=.001)return null;
 const s=audio.createBufferSource(),g=audio.createGain(),p=audio.createStereoPanner(),nodes=[s,g,p];
 s.buffer=buffer;p.pan.value=t.pan;
 const at=base+plan.start,level=t.gain*volume,first=plan.skip,last=first+plan.length;
 g.gain.setValueAtTime(level*envelope(plan,first),at);
 const knots=[plan.fadeIn,plan.clipLength-plan.fadeOut,last].filter(x=>x>first&&x<=last).sort((a,b)=>a-b);
 for(const x of new Set(knots))g.gain.linearRampToValueAtTime(level*envelope(plan,x),at+x-first);
 const processed=buildTrackEffects(audio,s,buffer,plan,at,t.fx,nodes);
 processed.connect(g).connect(p);connectSpace(audio,p,destination,t.fx,nodes);
 s.start(at,plan.source,plan.length);
 return {stop:()=>{try{s.stop();}catch(_){}},disconnect:()=>{for(const n of nodes)try{n.disconnect();}catch(_){}}};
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
 const tracks=[];let ctx=null,rec=null,mic=null,preview=[],timer=null,disposed=false,busy=false,url=null,scope=null,revision=0,ready=false,saveTail=Promise.resolve(),saveFailed=false,finishing=false,inputNodes=[],inputTimer=null,monitorGain=null,liveNode=null,workletLoaded=false;
 const player=node("audio");player.controls=true;player.preload="none";
 const MAX=360,RATE=44100,LIMIT=8,PCM_BUDGET=640*1024*1024;
 const say=m=>{if(!disposed)status.textContent=m;};
 async function perform(fn){if(disposed||busy||finishing||!ready)return;busy=true;try{await fn();}catch(e){say(String(e?.message||e));}finally{busy=false;}}
 const call=(action,value,extra)=>bridge.studioHybridAction(project,scope,action,value,extra);
 const metadata=t=>({id:t.id,original:t.originalId,corrected:t.correctedId,name:t.name,source:t.source,gain:t.gain,pan:t.pan,offset:t.offset,muted:t.muted,tune:{...t.tune},edit:{...t.edit},fx:{...t.fx},derived:t.derived||null,stem:t.stem||null});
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
    loaded.push({...t,fx:{...defaultFx(),...t.fx},edit:t.edit||{trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false},original,originalId:t.original,corrected,correctedId:t.corrected,data});
   }
   if(disposed)return;tracks.push(...loaded);ready=true;draw();void refreshStems();say("Private project loaded · "+tracks.length+" tracks.");
  }catch(e){say("Project could not open; existing media left untouched: "+String(e?.message||e));}
 }
 function context(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:RATE,latencyHint:"interactive"});return ctx;}
 function stopPreview(){for(const s of preview){try{s.stop();}catch(_){}try{s.disconnect();}catch(_){}}preview=[];}
 function stopMic(){if(timer){clearTimeout(timer);timer=null;}if(inputTimer){clearInterval(inputTimer);inputTimer=null;}for(const n of inputNodes)try{n.disconnect();}catch(_){}inputNodes=[];if(liveNode){liveNode.port.onmessage=null;try{liveNode.port.close();}catch(_){}liveNode=null;}monitorGain=null;if(mic){mic.getTracks().forEach(t=>t.stop());mic=null;}stopPreview();meter.value=0;meterLabel.textContent="Input idle";pitchLabel.textContent="";}
 function download(blob,name){const u=URL.createObjectURL(blob),a=node("a");a.href=u;a.download=name;panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}
 async function add(blob,name,source,options={}){
  if(tracks.length>=LIMIT)throw Error("Eight tracks per project in this build");
  if(blob.size>100*1024*1024)throw Error("Audio file exceeds 100 MB");
  const data=await context().decodeAudioData(await blob.arrayBuffer());
  if(disposed)return;
  if(data.duration>MAX||data.numberOfChannels>2)throw Error("Use mono or stereo audio no longer than six minutes");
  const pcmBytes=b=>b?b.length*b.numberOfChannels*4:0;
  if(tracks.reduce((n,t)=>n+pcmBytes(t.data)+pcmBytes(t.corrected),0)+pcmBytes(data)>PCM_BUDGET)throw Error("Decoded audio memory budget exceeded; export and remove an unused track first");
  const id=await call("put",new Uint8Array(await blob.arrayBuffer()));if(disposed)return;
  tracks.push({id,originalId:id,correctedId:null,name:String(name).slice(0,240)||"Recording",source,original:blob,data,corrected:null,gain:1,pan:0,offset:0,muted:false,tune:{root:0,scale:"chromatic",strength:75},edit:{trimIn:0,trimOut:0,fadeIn:0,fadeOut:0,solo:false},fx:defaultFx(),derived:options.derived||null,stem:options.stem||null});const added=tracks[tracks.length-1];if(Number.isFinite(options.offset))added.offset=Math.max(-30,Math.min(30,options.offset));if(options.derived){added.gain=.45;added.offset=options.offset;added.edit={...added.edit,...options.edit,solo:false};added.tune={...options.tune};}if(options.stem){added.gain=options.gain;added.edit={...added.edit,...options.edit,solo:false};}draw();await persist();
 }
 picker.onchange=()=>{const files=Array.from(picker.files||[]),kind=origin.value;picker.value="";void perform(async()=>{if(rec)throw Error("Stop recording first");for(const f of files)await add(f,f.name,kind);});};

 const inputs=node("section"),inputControls=node("div");inputControls.className="dk-studio-actions";
 inputs.className="dk-ai-recordings";inputs.append(node("h4","Recording input and headphone monitoring"),inputControls);
 const device=field("Microphone",select([["","System default"]]),inputControls);
 const monitor=select([["off","Off (recommended without headphones)"],["dry","Dry headphone monitor"],["tuned","Experimental live pitch correction"]]);
 field("Headphone monitoring",monitor,inputControls);
 const volume=field("Monitor level (%)",num(20,0,50,1),inputControls);
 const latency=field("Extra recording latency correction (ms)",num(0,-500,1000,5),inputControls);
 const liveKey=field("Live key",select(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].map((x,i)=>[String(i),x])),inputControls);
 const liveScale=field("Live scale",select([["chromatic","Chromatic"],["major","Major"],["minor","Minor"]]),inputControls);
 const liveStrength=field("Live tuning strength (%)",num(75,0,100,5),inputControls);
 const meter=node("meter");meter.min=0;meter.max=1;meter.low=.1;meter.high=.8;meter.optimum=.5;meter.value=0;meter.style.width="100%";meter.setAttribute("aria-label","Microphone input level");
 const meterLabel=node("p","Input idle"),pitchLabel=node("p");meterLabel.className=pitchLabel.className="helper";
 inputs.append(meter,meterLabel,pitchLabel,node("p","Use headphones. Live tuning affects monitoring only; the original recording remains dry. Stop input before changing monitor mode or microphone. Latency correction is manual, not hardware-calibrated."));
 async function listInputs(){
  if(!navigator.mediaDevices?.enumerateDevices)throw Error("Input enumeration unavailable");
  const selected=device.value,devices=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==="audioinput"&&x.deviceId&&x.deviceId!=="default");if(disposed)return;
  device.replaceChildren();const def=node("option","System default");def.value="";device.append(def);
  for(let i=0;i<devices.length;i++){const d=devices[i],o=node("option",d.label||"Microphone "+(i+1));o.value=d.deviceId;device.append(o);}
  if(devices.some(d=>d.deviceId===selected))device.value=selected;
 }
 button("Refresh microphones",listInputs,inputControls);
 const liveSettings=()=>({root:Number(liveKey.value),scale:liveScale.value,strength:Math.max(0,Math.min(100,Number(liveStrength.value)||0))/100});
 liveKey.onchange=liveScale.onchange=liveStrength.onchange=()=>liveNode?.port.postMessage({type:"settings",...liveSettings()});
 volume.onchange=()=>{if(monitorGain&&ctx)monitorGain.gain.setTargetAtTime(Math.max(0,Math.min(50,Number(volume.value)||0))/100,ctx.currentTime,.015);};
 monitor.onchange=()=>{if(mic){monitor.value=activeMode; say("Stop input before changing headphone monitoring mode.");}};
 let activeMode="off";
 async function openInput(){
  if(!navigator.mediaDevices?.getUserMedia)throw Error("Microphone recording is unavailable in this runtime");
  stopMic();player.pause();const audio=context();await audio.resume();
  if(monitor.value!=="off"&&!window.confirm("Headphone monitoring is enabled. Put on headphones and keep speaker volume down to avoid feedback. Continue?"))throw Error("Monitoring cancelled");
  const requested={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
  if(device.value)requested.deviceId={exact:device.value};
  const stream=await navigator.mediaDevices.getUserMedia({audio:requested,video:false});
  if(disposed){stream.getTracks().forEach(t=>t.stop());return null;}
  mic=stream;activeMode=monitor.value;
  try{
   const source=audio.createMediaStreamSource(stream),analyser=audio.createAnalyser();
   analyser.fftSize=1024;source.connect(analyser);inputNodes.push(source,analyser);
   const samples=new Float32Array(analyser.fftSize);
   inputTimer=setInterval(()=>{if(disposed||!mic)return;analyser.getFloatTimeDomainData(samples);let peak=0,square=0;for(const x of samples){peak=Math.max(peak,Math.abs(x));square+=x*x;}const db=20*Math.log10(Math.max(1e-6,peak));meter.value=Math.min(1,peak);meterLabel.textContent="Peak "+db.toFixed(1)+" dBFS · RMS "+(10*Math.log10(Math.max(1e-12,square/samples.length))).toFixed(1)+" dBFS"+(peak>=.98?" · CLIPPING":"");},80);
   if(activeMode!=="off"){
    monitorGain=audio.createGain();monitorGain.gain.value=Math.max(0,Math.min(50,Number(volume.value)||0))/100;inputNodes.push(monitorGain);
    if(activeMode==="tuned"){
     if(!audio.audioWorklet||typeof AudioWorkletNode==="undefined")throw Error("Live pitch correction unavailable in this runtime; select dry or off");
     if(!workletLoaded){await audio.audioWorklet.addModule(new URL("./studio-tools/live-vocal-worklet.js",document.baseURI).href);workletLoaded=true;}
     if(disposed||mic!==stream){stopMic();return null;}
     liveNode=new AudioWorkletNode(audio,"dk-live-vocal",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],processorOptions:liveSettings()});
     inputNodes.push(liveNode);liveNode.port.onmessage=e=>{if(!disposed&&e.data?.type==="pitch")pitchLabel.textContent=e.data.hz?"Detected "+e.data.hz.toFixed(1)+" Hz → target "+e.data.target.toFixed(1)+" Hz":"No stable vocal pitch detected";};
     source.connect(liveNode).connect(monitorGain);
    }else source.connect(monitorGain);
    monitorGain.connect(audio.destination);
   }
   void listInputs().catch(()=>{});
   for(const track of stream.getAudioTracks())track.addEventListener("ended",()=>{if(mic!==stream)return;if(rec?.state==="recording"){try{rec.stop();}catch(_){stopMic();}}else stopMic();say("Microphone disconnected.");},{once:true});
   return audio;
  }catch(e){stopMic();throw e;}
 }
 button("Test microphone",async()=>{if(rec)throw Error("Stop recording first");if(await openInput())say("Microphone active. Check the meter, then stop input or record.");},inputControls);
 button("Stop input / monitoring",()=>{if(rec)throw Error("Stop recording using Stop recording");stopMic();say("Microphone stopped.");},inputControls);
 const record=button("Record microphone",async()=>{
  if(rec)throw Error("Already recording");if(tracks.length>=LIMIT)throw Error("Remove a track before recording");
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")throw Error("Microphone recording is unavailable in this runtime");
  const audio=await openInput();if(!audio||disposed)return;
  try{
   const chunks=[],r=new MediaRecorder(mic);let failed=false,offset=0;rec=r;
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onerror=()=>{failed=true;say("Microphone recording failed");try{if(r.state!=="inactive")r.stop();}catch(_){}stopMic();rec=null;record.disabled=false;stop.disabled=true;};
   r.onstop=()=>{stopMic();rec=null;stop.disabled=true;if(disposed||failed||!chunks.length){record.disabled=false;return;}const type=r.mimeType||chunks[0].type||"audio/webm",ext=type.includes("ogg")?"ogg":type.includes("mp4")?"m4a":"webm";finishing=true;say("Saving your original microphone recording…");void add(new Blob(chunks,{type}),"Vocal-"+Date.now()+"."+ext,"human",{offset}).catch(e=>say("Recording not saved: "+String(e?.message||e))).finally(()=>{finishing=false;record.disabled=false;});};
   const captureStart=audio.currentTime;r.start(1000);record.disabled=true;stop.disabled=false;
   const extra=Math.max(-500,Math.min(1000,Number(latency.value)||0))/1000;
   offset=-extra;
   if(backing.checked){const active=audibleTracks(tracks);if(active.length){const when=audio.currentTime+.25;offset-=when-captureStart;for(const t of active){const source=scheduleClip(audio,t,when,audio.destination,1/Math.max(1,active.length));if(source)preview.push(source);}if(audio.currentTime>when) say("Backing scheduling ran late; adjust track offset after recording.");}}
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

 const stemPanel=node("section"),stemControls=node("div"),stemStatus=node("p","Checking bundled separation engine…");
 stemPanel.className="dk-ai-recordings";stemControls.className="dk-studio-actions";stemStatus.className="helper";stemStatus.setAttribute("role","status");
 stemPanel.append(node("h4","AI stem separation"),node("p","Separate an existing recording into estimated vocals, drums, bass and other instruments, or import only the reconstructed instrumental. Results are estimates, not original studio multitracks."),stemControls,stemStatus);
 const stemSource=field("Source track",select([]),stemControls),stemKind=field("Import stem",select([["instrumental","Instrumental (no lead vocal estimate)"],["vocals","Vocals"],["drums","Drums"],["bass","Bass"],["other","Other instruments"]]),stemControls);
 let stemState=null,stemPolling=false;
 const stemCall=(action,value,extra)=>bridge.studioStemAction(project,scope,action,value,extra);
 function syncStemControls(){
  const prev=stemSource.value;stemSource.replaceChildren();
  for(const t of tracks){const o=node("option",t.name);o.value=t.id;stemSource.append(o);}
  if(tracks.some(t=>t.id===prev))stemSource.value=prev;
  stemStart.disabled=!ready||!stemState?.available||stemState.busy||!tracks.length;
  stemCancel.disabled=!stemState?.job||["completed","failed","cancelled"].includes(stemState.job.state);
  const complete=stemState?.job?.state==="completed";
  stemImport.disabled=!complete||tracks.length>=LIMIT||!tracks.some(t=>t.id===stemState.job.parent);
  stemMute.disabled=!complete||!tracks.some(t=>t.id===stemState.job.parent);
 }
 async function refreshStems(){
  if(disposed||!ready||stemPolling)return;stemPolling=true;
  try{if(!bridge?.studioStemAction)throw Error("Bundled stem interface is not installed");const next=await stemCall("status");if(disposed)return;stemState=next;stemStatus.textContent=next.job?.message||(!next.available?"Qualified Demucs runtime is not installed. Existing audio editing remains available.":next.busy?"Another music project is separating audio.":"Ready for local stem separation.");}
  catch(e){stemState=null;if(!disposed)stemStatus.textContent=String(e?.message||e);}
  finally{stemPolling=false;if(!disposed)syncStemControls();}
 }
 const stemStart=button("Separate source track",async()=>{
  if(rec||finishing)throw Error("Finish recording first");const t=tracks.find(t=>t.id===stemSource.value);if(!t)throw Error("Select a source track");
  await persist();await stemCall("start",t.id,t.correctedId||t.originalId);await refreshStems();
 },stemControls);
 const stemCancel=button("Cancel separation",async()=>{if(stemState?.job)await stemCall("cancel",stemState.job.id);await refreshStems();},stemControls);
 const stemImport=button("Add selected stem to mix",async()=>{
  if(rec||finishing)throw Error("Finish recording first");if(tracks.length>=LIMIT)throw Error("Track limit reached");
  const j=stemState?.job,t=tracks.find(t=>t.id===j?.parent);if(!t||j.state!=="completed")throw Error("Completed separation source unavailable");
  const name=stemKind.value,result=await stemCall("get",j.id,name);
  if(disposed)return;
  await add(new Blob([result.bytes],{type:"audio/wav"}),t.name.replace(/\.[^.]+$/,"").slice(0,175)+" - "+name+".wav",t.source,{offset:t.offset,gain:t.gain,edit:{...t.edit,solo:false},stem:{parent:result.parent,asset:result.asset,name,model:result.model,weightSha256:result.weightSha256,sharedGain:result.sharedGain}});
  say("Estimated "+name+" added; mute the original if replacing it.");
 },stemControls);
 const stemMute=button("Mute original source",async()=>{const t=tracks.find(t=>t.id===stemState?.job?.parent);if(!t)throw Error("Original track not found");t.muted=true;t.edit.solo=false;draw();await persist();},stemControls);
 stemStart.disabled=stemCancel.disabled=stemImport.disabled=stemMute.disabled=true;
 const stemTimer=setInterval(()=>void refreshStems(),1800);
 function draw(){
  syncStemControls();redrawTimeline();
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
   const effects=node("details"),fxControls=node("div");fxControls.className="dk-studio-actions";effects.append(node("summary","Track effects · EQ, dynamics and space"),fxControls);r.append(effects);
   const enabled=node("input");enabled.type="checkbox";enabled.checked=t.fx.enabled;field("Enable track effects",enabled,fxControls);
   const descriptors=[["High-pass (Hz)","highpass",20,300,5],["Bass (dB)","low",-12,12,.5],["Mid (dB)","mid",-12,12,.5],["Treble (dB)","high",-12,12,.5],["Compressor threshold (dB)","threshold",-60,0,1],["Compressor ratio","ratio",1,12,.5],["Gate threshold (dB; -80 bypasses)","gate",-80,-20,1],["De-ess max (dB)","deess",0,12,.5],["Room reverb (%)","reverb",0,50,1,100],["Echo (%)","echo",0,50,1,100],["Echo delay (s)","delay",.08,.8,.01]];
   const fxInputs=new Map();
   for(const [label,key,min,max,step,mult=1] of descriptors){
    const input=field(label,num(t.fx[key]*mult,min,max,step),fxControls);fxInputs.set(key,{input,mult});
    input.onchange=()=>{if(!ready||disposed)return;const v=Number(input.value);t.fx[key]=Math.max(min,Math.min(max,Number.isFinite(v)?v:t.fx[key]*mult))/mult;input.value=t.fx[key]*mult;change();};
   }
   enabled.onchange=()=>{t.fx.enabled=enabled.checked;change();};
   const preset=field("Vocal effects preset",select([["clean","Clean vocal"],["warm","Warm vocal"],["bright","Bright vocal"],["room","Studio room"],["dry","Bypass / reset"]]),fxControls);
   button("Apply preset",async()=>{
    const presets={clean:{enabled:true,highpass:85,threshold:-22,ratio:3,gate:-58,deess:4},warm:{enabled:true,highpass:70,low:2,mid:-1,high:-1,threshold:-24,ratio:3,gate:-60,deess:3},bright:{enabled:true,highpass:100,low:-2,mid:1,high:3,threshold:-22,ratio:3,gate:-58,deess:5},room:{enabled:true,highpass:80,threshold:-24,ratio:2.5,gate:-60,deess:3,reverb:.18},dry:{}};
    t.fx={...defaultFx(),...presets[preset.value]};enabled.checked=t.fx.enabled;for(const [key,{input,mult}] of fxInputs)input.value=t.fx[key]*mult;
    await persist();
   },fxControls);
   const root=field("Key",select(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].map((x,i)=>[String(i),x])),controls);
   const scale=field("Scale",select([["chromatic","Chromatic"],["major","Major"],["minor","Minor"]]),controls);
   const strength=field("Correction %",num(t.tune.strength,0,100,5),controls);
   root.value=String(t.tune.root);scale.value=t.tune.scale;
   const setTune=()=>{t.tune={root:Number(root.value),scale:scale.value,strength:Math.max(0,Math.min(100,Number(strength.value)||0))};change();};
   root.onchange=scale.onchange=strength.onchange=setTune;
   button("Pitch correct vocal",async()=>{if(rec)throw Error("Stop recording first");say("Analysing monophonic vocal; original remains unchanged.");await new Promise(r=>setTimeout(r,20));if(disposed)return;const d=t.data,mono=new Float32Array(d.length);for(let c=0;c<d.numberOfChannels;c++){const a=d.getChannelData(c);for(let i=0;i<a.length;i++)mono[i]+=a[i]/d.numberOfChannels;}
    if(tracks.reduce((n,x)=>n+x.data.length*x.data.numberOfChannels*4+(x===t?0:(x.corrected?x.corrected.length*x.corrected.numberOfChannels*4:0)),0)+d.length*4>PCM_BUDGET)throw Error("Decoded audio memory budget exceeded");
    const s=Math.max(0,Math.min(100,Number(strength.value)||0))/100,pcm=correctVocal(mono,d.sampleRate,Number(root.value),scale.value,s),b=context().createBuffer(1,pcm.length,d.sampleRate);b.copyToChannel(pcm,0);const id=await call("put",new Uint8Array(encodeWav([pcm],d.sampleRate)));if(disposed)return;t.corrected=b;t.correctedId=id;t.tune={root:Number(root.value),scale:scale.value,strength:s*100};redrawTimeline();await persist();},controls);
   const layers=node("details"),layerControls=node("div");layerControls.className="dk-studio-actions";
   layers.append(node("summary","Vocal layers · harmony, doubling and choir"),layerControls);r.append(layers);
   if(t.derived)layers.append(node("p","Derived vocal layer ("+t.derived.kind+"); the source recording is retained."));
   const layerMode=field("Layer type",select([["interval","Fixed semitone harmony"],["diatonic","Key-aware harmony"],["double","Stereo double tracking"],["choir","Three-voice choir layer"]]),layerControls);
   const interval=field("Interval",num(3,-12,12,1),layerControls);
   const width=field("Stereo width (%)",num(80,0,100,5),layerControls);
   const hint=node("p","Use an isolated monophonic vocal. Fixed intervals are semitones; key-aware intervals are scale steps (2 = a third). Choir uses two scale thirds and an octave. Select Major or Minor for key-aware layers.");hint.className="helper";layers.append(hint);
   layerMode.onchange=()=>{interval.disabled=["double","choir"].includes(layerMode.value);width.disabled=["interval","diatonic"].includes(layerMode.value);if(layerMode.value==="diatonic")interval.value=2;};layerMode.onchange();
   button("Create separate vocal layer",async()=>{
    if(rec)throw Error("Stop recording first");if(tracks.length>=LIMIT)throw Error("Remove a track before creating a vocal layer");
    const kind=layerMode.value,k=Number(root.value),sc=scale.value,step=Math.round(Math.max(-12,Math.min(12,Number(interval.value)||0))),w=Math.max(0,Math.min(100,Number(width.value)||0))/100;
    if(["diatonic","choir"].includes(kind)&&sc==="chromatic")throw Error("Choose a Major or Minor key first");
    const d=t.corrected||t.data,mono=new Float32Array(d.length);
    for(let c=0;c<d.numberOfChannels;c++){const data=d.getChannelData(c);for(let i=0;i<data.length;i++)mono[i]+=data[i]/d.numberOfChannels;}
    say("Rendering vocal layer locally; your original will not change.");await new Promise(r=>setTimeout(r,20));if(disposed)return;
    const channels=vocalLayer(mono,d.sampleRate,kind,k,sc,step,w);
    const name=t.name.replace(/\.[^.]+$/,"").slice(0,175)+" - "+kind+(["interval","diatonic"].includes(kind)?" "+(step>=0?"+":"")+step:"")+".wav";
    await add(new Blob([encodeWav(channels,d.sampleRate)],{type:"audio/wav"}),name,t.source,{offset:t.offset,edit:{...t.edit,solo:false},tune:{...t.tune},derived:{parent:t.id,asset:t.correctedId||t.originalId,kind,interval:step,root:k,scale:sc,width:w}});
   },layerControls);
   button("Use original",async()=>{t.corrected=null;t.correctedId=null;redrawTimeline();await persist();},controls);
   button("Export original",()=>download(t.original,t.name),controls);
   button("Export corrected WAV",()=>{if(!t.corrected)throw Error("Pitch correct this track first");download(new Blob([encodeWav([t.corrected.getChannelData(0)],t.corrected.sampleRate)],{type:"audio/wav"}),"corrected-"+t.name.replace(/\.[^.]+$/,"")+".wav");},controls);
   button("Remove from mix",async()=>{if(rec)throw Error("Stop recording first");if(!window.confirm("Remove this track from the mix? Its saved original will remain on disk."))return;tracks.splice(tracks.indexOf(t),1);draw();await persist();},controls);rows.append(r);}
 }
 async function mix(){
  if(rec)throw Error("Stop recording first");const active=audibleTracks(tracks).filter(t=>clipPlan((t.corrected||t.data).duration,t.offset,t.edit).length>.001);if(!active.length)throw Error("Add, unmute or untrim tracks first");
  const length=Math.ceil(Math.max(...active.map(t=>clipPlan((t.corrected||t.data).duration,t.offset,t.edit).end+effectTail(t)))*RATE);if(length<=0||length>(MAX+32)*RATE)throw Error("Invalid mix duration");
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
 panel.append(node("h3","Hybrid recording and vocal tuning"),node("p","Record your own singing or instruments, add AI backing tracks from your generated recordings, apply optional offline monophonic pitch correction, and combine them in a stereo mix. Pitch tuning is an initial natural-correction algorithm, not a licensed Auto-Tune plugin. Use headphones for backing playback and optional live vocal monitoring; adjust track offsets for recording latency."),buttons,inputs,stemPanel,timeline,rows,player,status);container.append(panel);
 const restored=restore();void listInputs().catch(()=>{});
 return {importGenerated:async(id)=>{await restored;if(!ready||disposed||busy||rec||finishing)throw Error("Hybrid workspace is not ready");busy=true;try{const song=await call("generated",id);if(disposed)return;await add(new Blob([song.bytes]),song.name,"ai");}finally{busy=false;}},
 dispose:()=>{disposed=true;clearInterval(stemTimer);if(rec&&rec.state!=="inactive")try{rec.stop();}catch(_){}stopMic();player.pause();player.removeAttribute("src");if(url)URL.revokeObjectURL(url);if(ctx)void ctx.close().catch(()=>{});tracks.length=0;}};

}

function mount(container,{initial,onChange,onExport,bridge,project}){
 let draft=normalize(initial||{duration:30});
 let uiError="",recordingError="",previewLoading=false;
 const node=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!==undefined)n.textContent=label;return n;};
 const panel=node("section","dk-ai-music-panel"),fields=node("div","dk-studio-fields"),advanced=node("details","dk-ai-advanced"),advancedFields=node("div","dk-studio-fields");
 advanced.append(node("summary",null,"Advanced song settings"),advancedFields);
 panel.append(node("h3",null,"AI Music Studio"),node("p","helper","Describe what you want to hear, then generate, listen and save. Your songs stay in this project."));
 const status=node("p","helper","Checking AI Music…");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 function set(key,value){draft=normalize({...draft,[key]:value});uiError="";onChange({...draft});}
 function field(label,key,e,read){
  const wrap=node("label","dk-studio-field",label);e.className="field";e.value=draft[key]??"";e.setAttribute("aria-label",label);
  e.addEventListener(e.tagName==="INPUT"||e.tagName==="TEXTAREA"?"input":"change",()=>set(key,read?read(e.value):e.value));wrap.append(e);fields.append(wrap);return e;
 }
 function input(label,key,max){const e=node("input");e.type="text";e.maxLength=max;return field(label,key,e);}
 function area(label,key,max,rows){const e=node("textarea");e.rows=rows;e.maxLength=max;return field(label,key,e);}
 function select(label,key,choices){const e=node("select");for(const [value,name] of choices){const o=node("option",null,name);o.value=value;e.append(o);}return field(label,key,e);}
 function number(label,key,min,max,optional=false){const e=node("input");e.type="number";e.min=min;e.max=max;e.step=1;return field(label,key,e,v=>v===""&&optional?null:Number(v));}
 const description=area("Describe your song","description",2000,5);description.placeholder="For example: acoustic country, warm guitar, fiddle and a steady rhythm";description.parentElement.classList.add("dk-ai-description");
 input("Song title (optional)","title",160);
 const mode=select("Create","mode",[["automatic","AI writes and sings the song"],["custom","Sing my lyrics"],["instrumental","Instrumental only"]]);
 const lyrics=area("Your lyrics","lyrics",12000,7);lyrics.parentElement.classList.add("dk-ai-description");
 function sync(){lyrics.disabled=draft.mode!=="custom";lyrics.parentElement.hidden=lyrics.disabled;}
 mode.addEventListener("change",sync);mode.disabled=true;sync();
 const language=input("Vocal language code (optional)","language",16);advancedFields.append(language.parentElement);
 advancedFields.append(number("Length in seconds","duration",10,600).parentElement,number("Tempo BPM (optional)","bpm",30,300,true).parentElement,input("Musical key (optional, e.g. C Major)","key",32).parentElement,number("Seed (optional)","seed",0,2147483647,true).parentElement);
 const format=select("Audio export format","format",[["wav","WAV"],["flac","FLAC"],["mp3","MP3"]]);advancedFields.append(format.parentElement);
 const controls=node("div","dk-studio-actions"),save=node("button","btn","Export song brief");
 save.type="button";save.onclick=()=>{try{onExport(validate(draft));}catch(e){status.textContent=e.message;}};
 const generate=node("button","btn dk-ai-generate","Generate song"),cancel=node("button","btn","Cancel generation"),exportAudio=node("button","btn","Save song");
 const progressPanel=node("section","dk-ai-progress"),progressHeader=node("div","dk-ai-progress-header"),progressStage=node("strong"),progressPercent=node("strong","dk-ai-progress-percent"),progressBar=node("progress","dk-ai-progress-bar"),progressElapsed=node("p","helper");
 progressPanel.hidden=true;progressBar.max=100;progressBar.setAttribute("aria-label","Song generation progress");
 progressHeader.append(progressStage,progressPercent);progressPanel.append(progressHeader,progressBar,progressElapsed);
 function showProgress(j){
  if(!j){progressPanel.hidden=true;return;}
  const stages={starting:"Loading AI models",submitting:"Preparing your song",generating:"Generating your song",validating:"Checking generated audio",saving:"Saving your song",completed:"Song ready",failed:"Generation failed",cancelled:"Generation cancelled"};
  progressPanel.hidden=false;progressStage.textContent=stages[j.state]||"Working";
  const complete=j.state==="completed",stopped=j.state==="failed"||j.state==="cancelled";
  const numeric=complete?100:j.state==="generating"&&typeof j.progress==="number"&&Number.isFinite(j.progress)?Math.max(0,Math.min(99,Math.floor(j.progress))):null;
  progressBar.hidden=stopped;
  if(numeric===null){progressBar.removeAttribute("value");progressPercent.textContent=stopped?"":"Working…";}
  else{progressBar.value=numeric;progressPercent.textContent=numeric+"%";}
  const seconds=j.elapsedSeconds;
  progressElapsed.textContent=Number.isFinite(seconds)&&seconds>=0?"Elapsed: "+Math.floor(seconds/60)+"m "+String(Math.floor(seconds%60)).padStart(2,"0")+"s":"";
 }
 const result=node("pre","helper");result.hidden=true;let job=null,pending=false,disposed=false,refreshing=false,recordingRows=[],recordingsLoaded=false,seenCompleted="";
 const recordings=node("section","dk-ai-recordings"),recordingSelect=node("select","field dk-ai-recording-select"),recordingInfo=node("p","helper"),recordingLyrics=node("pre","helper"),savePrevious=node("button","btn","Export selected recording");
 const playRecording=node("button","btn","Play selected recording"),audio=node("audio","dk-studio-preview-video");
 let previewUrl="",previewId="",previewTicket=0;
 audio.controls=true;audio.preload="none";audio.hidden=true;
 function clearPreview(){previewTicket++;previewLoading=false;audio.pause();audio.removeAttribute("src");audio.load();if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl="";previewId="";audio.hidden=true;}
 playRecording.type="button";playRecording.disabled=true;
 playRecording.onclick=async()=>{
  const id=recordingSelect.value;if(!id||disposed)return;
  clearPreview();const ticket=previewTicket;previewLoading=true;playRecording.disabled=true;
  try{
   const reply=await bridge.studioMusicPreview(project,id);
   if(disposed||ticket!==previewTicket||recordingSelect.value!==id)return;
   const mime={wav:"audio/wav",flac:"audio/flac",mp3:"audio/mpeg"}[reply.format];
   if(!mime||!reply.bytes?.byteLength)throw Error("Recording preview is empty");
   previewUrl=URL.createObjectURL(new Blob([reply.bytes],{type:mime}));previewId=id;audio.src=previewUrl;audio.hidden=false;
   try{await audio.play();}catch(e){if(ticket===previewTicket&&!disposed){uiError="Press Play on the audio controls to listen. "+String(e.message||"");status.textContent=uiError;}}
  }catch(e){if(!disposed&&ticket===previewTicket){uiError=String(e.message||e);status.textContent=uiError;}}
  finally{if(!disposed&&ticket===previewTicket){previewLoading=false;selectedRecording();}}
 };
 recordings.append(audio);
 recordings.prepend(node("h4",null,"Generated recordings"),recordingSelect,recordingInfo);const recordingControls=node("div","dk-studio-actions");recordingControls.append(playRecording,savePrevious);recordings.append(recordingControls,recordingLyrics);recordingSelect.setAttribute("aria-label","Generated recording");
 function emptyRecordings(){const option=node("option",null,"No recordings yet");option.value="";recordingSelect.replaceChildren(option);recordingSelect.value="";recordingSelect.disabled=true;}
 emptyRecordings();savePrevious.type="button";savePrevious.disabled=true;recordingLyrics.hidden=true;
 function selectedRecording(){const r=recordingRows.find(r=>r.id===recordingSelect.value);savePrevious.disabled=pending||!r;addGenerated.disabled=pending||!r;playRecording.disabled=previewLoading||!r||!bridge?.studioMusicPreview;if(previewId&&previewId!==r?.id)clearPreview();recordingInfo.textContent=recordingError|| (r?Math.round(r.duration)+" seconds · "+r.format.toUpperCase()+" · "+new Date(r.generatedAt).toLocaleString():"No completed recordings in this project.");recordingLyrics.hidden=!r?.lyrics;recordingLyrics.textContent=r?.lyrics||"";return r;}
 recordingSelect.onchange=()=>{clearPreview();selectedRecording();};
 async function loadRecordings(preferred=""){const previous=preferred||recordingSelect.value;const rows=await bridge?.studioMusicRecordings?.(project);if(disposed)return;if(!Array.isArray(rows))throw Error("Recording list unavailable");recordingError="";recordingRows=rows;recordingSelect.replaceChildren();recordingSelect.disabled=!recordingRows.length;if(!recordingRows.length)emptyRecordings();for(const r of recordingRows){const o=node("option",null,r.title+" · "+new Date(r.generatedAt).toLocaleString());o.value=r.id;recordingSelect.append(o);}if(recordingRows.some(r=>r.id===previous))recordingSelect.value=previous;recordingsLoaded=true;selectedRecording();}
 for(const button of [generate,cancel,exportAudio]){button.type="button";button.disabled=true;}
 async function refresh(){
  if(disposed||!panel.isConnected||refreshing)return;
  refreshing=true;
  try{
   if(!bridge?.studioMusicStatus)throw Error("AI Music desktop connection is missing");
   const s=await bridge.studioMusicStatus(project);
   if(disposed||!panel.isConnected)return;
   job=s?.job||null;showProgress(job);
   if(s?.available&&s.modes?.length&&s.formats?.length){
    const nextMode=s.modes.includes(draft.mode)?draft.mode:s.modes.includes("instrumental")?"instrumental":s.modes[0];
    const nextFormat=s.formats.includes(draft.format)?draft.format:s.formats[0];
    if(nextMode!==draft.mode||nextFormat!==draft.format){draft=normalize({...draft,mode:nextMode,format:nextFormat});mode.value=draft.mode;format.value=draft.format;sync();onChange({...draft});}
   }
   for(const o of mode.options)o.disabled=!!s?.available&&!s.modes?.includes(o.value);
   for(const o of format.options)o.disabled=!!s?.available&&!s.formats?.includes(o.value);
   const supported=s?.modes?.includes(draft.mode)&&s?.formats?.includes(draft.format);
   generate.disabled=pending||!s?.available||s.busy||!supported;
   generate.textContent=s?.busy?"Generating…":"Generate song";
   mode.disabled=!s?.available||!!s?.busy;format.disabled=!s?.available||!!s?.busy;
   cancel.disabled=pending||!job||["completed","failed","cancelled"].includes(job.state);
   exportAudio.disabled=pending||job?.state!=="completed";
   status.textContent=uiError||job?.message||(!s?.available?(s?.reason||"AI Music engine unavailable."):s.busy?"Another audio project is generating a song.":!supported?"Choose a verified mode ("+(s.modes||[]).join(", ")+") and format ("+(s.formats||[]).join(", ")+").":s.privateUse?"Ready to generate locally. Instrumental quality is experimental.":"Ready to generate locally.");
   result.hidden=!job?.lyrics;result.textContent=job?.lyrics||"";
   if(!recordingsLoaded||job?.state==="completed"&&seenCompleted!==job.id){try{await loadRecordings(job?.state==="completed"&&seenCompleted!==job.id?job.id:"");if(job?.state==="completed")seenCompleted=job.id;}catch(e){recordingError="Recording library: "+String(e.message||e);}}
  }catch(e){generate.disabled=true;cancel.disabled=true;exportAudio.disabled=true;progressPanel.hidden=true;status.textContent="AI Music connection: "+String(e.message||e);}finally{refreshing=false;selectedRecording();}
 }
 async function action(fn){if(pending||disposed)return;pending=true;uiError="";for(const button of [generate,cancel,exportAudio,savePrevious])button.disabled=true;try{await fn();pending=false;await refresh();}catch(e){pending=false;await refresh();if(!disposed){uiError=String(e.message||e);status.textContent=uiError;}}}
 generate.onclick=()=>void action(async()=>{const brief=validate(draft);status.textContent="Starting your song…";generate.textContent="Starting…";const started=await bridge.studioMusicStart(project,brief);if(!disposed&&started){job=started;showProgress(job);}});
 cancel.onclick=()=>void action(()=>bridge.studioMusicCancel(project,job.id));
 exportAudio.onclick=()=>void action(()=>bridge.studioMusicSave(project,job.id));
 savePrevious.onclick=()=>{const r=selectedRecording();if(r)void action(()=>bridge.studioMusicSave(project,r.id));};
 controls.append(generate,cancel,exportAudio);advanced.append(save);panel.append(fields,controls,progressPanel,status,result,advanced,recordings);container.append(panel);
 const mix=node("details","dk-ai-advanced"),mixBody=node("div");mix.append(node("summary",null,"Record, tune vocals and mix music"),mixBody);container.append(mix);
 let hybrid=null;
 function openMix(){mix.open=true;if(!hybrid)hybrid=mountHybrid(mixBody,bridge,project);return hybrid;}
 mix.addEventListener("toggle",()=>{if(mix.open&&!disposed)openMix();});
 const addGenerated=node("button","btn","Add to mix");addGenerated.type="button";
 addGenerated.onclick=()=>{const r=selectedRecording();if(r)void action(()=>openMix().importGenerated(r.id));};recordingControls.append(addGenerated);addGenerated.disabled=!recordingRows.length;
 const timer=setInterval(()=>{if(!pending)void refresh();},1800);void refresh();
 return ()=>{disposed=true;clearInterval(timer);clearPreview();hybrid?.dispose();};
}
const api=Object.freeze({normalize,validate,mount,pitchAt,targetPitch,correctVocal,encodeWav,clipPlan,envelope,audibleTracks,defaultFx,detectorBlock,detectorTargets,effectTail,harmonyTarget,vocalLayer});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DKAIMusic=api;
})(typeof window!=="undefined"?window:globalThis);
