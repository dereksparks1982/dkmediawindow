/* Today: local calendar, device clock, read-only US NWS forecasts and DVR schedule. */
(()=>{"use strict";
const root="dk-media-window.today.v1",key=s=>window.DKProfile?.key(root+"."+s)||root+"."+s;
const read=(s,f)=>{try{return JSON.parse(localStorage.getItem(key(s))||"null")??f;}catch(_){return f;}};
const write=(s,v)=>{try{localStorage.setItem(key(s),JSON.stringify(v));return true;}catch(_){return false;}};
const el=(tag,cls="",value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=String(value);return n;};
const btn=(parent,label,fn)=>{const b=el("button","btn",label);b.type="button";b.onclick=fn;parent.append(b);return b;};
const pad=x=>String(x).padStart(2,"0"),dateKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),dateText=d=>d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"}),timeText=d=>d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
let config=read("location",null),events=read("events",[]),weather=read("weather",null),weatherError="",pending=null,nextWeather=0,recordings=[],nextRecord=0,recordPending=false,recordError=false,generation=0;
if(!Array.isArray(events))events=[];
const validLocation=v=>v&&typeof v.name==="string"&&Number.isFinite(v.lat)&&Number.isFinite(v.lon)&&Math.abs(v.lat)<=90&&Math.abs(v.lon)<=180;
if(!validLocation(config)){config=null;weather=null;}
const temperature=n=>Number.isFinite(n)?Math.round(n)+"°F":"--";
const locId=()=>config?config.lat+","+config.lon:"";
async function nws(url){
 const u=new URL(url);if(u.protocol!=="https:"||u.hostname!=="api.weather.gov"||u.port||u.username||u.password)throw Error("Unsupported weather endpoint");
 const r=await window.DKLibraryBridge?.metadataRequest(u.href,"json");if(!r?.ok)throw Error("Weather service unavailable");return JSON.parse(r.text);
}
async function refresh(force=false){
 if(!config||pending||(!force&&Date.now()<nextWeather)||document.hidden)return;
 nextWeather=Date.now()+15*60*1000;const version=generation,location=locId(),base="https://api.weather.gov";
 pending=(async()=>{try{
 const p=(await nws(base+"/points/"+location)).properties;if(!p?.forecast||!p?.forecastHourly)throw Error("No NWS forecast for this location");
 const daily=(await nws(p.forecast)).properties?.periods||[],hourly=(await nws(p.forecastHourly)).properties?.periods||[];
 if(!daily.length||!hourly.length)throw Error("Forecast missing");
 let observed=null,alerts=null;
 try{const stations=(await nws(p.observationStations)).features||[];const station=stations[0]?.properties?.stationIdentifier;if(/^[A-Z0-9]{3,12}$/.test(station||"")){const o=(await nws(base+"/stations/"+station+"/observations/latest")).properties;if(Number.isFinite(o?.temperature?.value)&&Date.now()-Date.parse(o.timestamp)<3*3600000)observed={temp:o.temperature.value*9/5+32,description:o.textDescription||"",at:o.timestamp};}}catch(_){}
 try{const r=await nws(base+"/alerts/active?point="+encodeURIComponent(location));alerts=(r.features||[]).slice(0,8).map(x=>({name:String(x.properties?.event||"Weather alert"),headline:String(x.properties?.headline||"").slice(0,300)}));}catch(_){}
 if(version!==generation)return;
 weather={location,at:Date.now(),observed,hourly:hourly.slice(0,24).map(p=>({temp:Number.isFinite(p.temperature)?p.temperature:null,description:p.shortForecast||"",start:p.startTime})),daily:daily.slice(0,14).map(p=>({name:p.name,temp:Number.isFinite(p.temperature)?p.temperature:null,description:p.shortForecast||"",detail:p.detailedForecast||"",day:p.isDaytime,start:p.startTime})),alerts};
 weatherError="";write("weather",weather);
 }catch(e){if(version===generation){weatherError=String(e.message||e);nextWeather=Date.now()+120000;}}finally{pending=null;}})();return pending;
}
async function getRecordings(force=false){
 if(recordPending||!force&&Date.now()<nextRecord||!window.DKLibraryBridge?.liveTvDVR)return;
 recordPending=true;nextRecord=Date.now()+60000;
 try{const r=await window.DKLibraryBridge.liveTvDVR("status");recordings=(Array.isArray(r?.jobs)?r.jobs:[]).filter(j=>j.state==="scheduled"&&Number(j.start)*1000>=Date.now()).map(j=>({id:"dvr:"+j.id,date:dateKey(new Date(Number(j.start)*1000)),name:[j.title,j.name].filter(Boolean).join(" · ")||"TV recording",time:timeText(new Date(Number(j.start)*1000)),dvr:true}));recordError=false;}
 catch(_){recordError=true;}finally{recordPending=false;}
}
function holidays(y){return [["01-01","New Year's Day"],["06-19","Juneteenth"],["07-04","Independence Day"],["11-11","Veterans Day"],["12-25","Christmas Day"]].map(([d,name])=>({date:y+"-"+d,name,holiday:true}));}
function agenda(){const y=new Date().getFullYear();return [...events,...recordings,...(window.DKProduction?.calendarEvents()||[]),...holidays(y),...holidays(y+1)].filter(e=>e&&typeof e.date==="string"&&typeof e.name==="string").sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||"").localeCompare(String(b.time||"")));}
function model(){const now=new Date(),w=weather?.location===locId()?weather:null,old=w&&Date.now()-w.at>30*60000,h=w?.hourly?.find(p=>Date.parse(p.start)+3600000>Date.now()),obs=w?.observed&&Date.now()-Date.parse(w.observed.at)<3*3600000?w.observed:null;
 return {now,w,old,obs,h,temp:obs?obs.temp:h?.temp,description:obs?.description||h?.description||(!config?"Set weather location":weatherError||"Waiting for forecast"),day:w?.daily?.find(p=>p.day),night:w?.daily?.find(p=>!p.day),upcoming:agenda().filter(e=>e.date>=dateKey(now)).slice(0,3)};}
function paint(node,enabled){
 let face=node.querySelector(":scope > .dk-today-face");node.classList.toggle("dk-today-live",!!enabled);
 if(!enabled){face?.remove();return;}
 void refresh();void getRecordings();const m=model(),sig=JSON.stringify([dateKey(m.now),timeText(m.now),m.temp,m.description,m.old,m.w?.at,m.upcoming,config?.name,recordError]);
 if(face?.dataset.signature===sig)return;
 if(!face){face=el("span","dk-today-face");node.append(face);}face.dataset.signature=sig;face.replaceChildren();
 const date=el("span","dk-today-date"),weatherBox=el("span","dk-today-weather");
 date.append(el("span","dk-today-month",m.now.toLocaleDateString(undefined,{month:"long",year:"numeric"})),el("strong","dk-today-day",m.now.getDate()),el("span","dk-today-weekday",m.now.toLocaleDateString(undefined,{weekday:"long"})),el("span","dk-today-clock",timeText(m.now)));
 weatherBox.append(el("strong","dk-today-temperature",temperature(m.temp)),el("span","dk-today-condition",m.description),el("span","dk-today-range",m.day&&m.night?"H "+temperature(m.day.temp)+" · L "+temperature(m.night.temp):""),el("span","dk-today-location",[config?.name||"Weather",m.obs?"Observed":m.h?"Forecast":"",m.old?"Cached":""].filter(Boolean).join(" · ")));
 const head=el("span","dk-today-head");head.append(date,weatherBox);face.append(head);
 if(m.w?.alerts?.length)face.append(el("span","dk-today-alert",m.w.alerts[0].name));
 const forecast=el("span","dk-today-forecast");for(const p of (m.w?.daily||[]).filter(x=>x.day).slice(0,4)){const item=el("span");item.append(el("span","",p.name),el("strong","",temperature(p.temp)));forecast.append(item);}face.append(forecast);
 const upcoming=el("span","dk-today-upcoming");for(const e of m.upcoming)upcoming.append(el("span","",e.date.slice(5)+" · "+e.name));face.append(upcoming);
}
function open(){
 if(document.getElementById("dkTodayDialog")?.open)return;
 const dlg=el("dialog","dk-today-dialog");dlg.id="dkTodayDialog";const header=el("header","dk-today-header"),title=el("h2","","Today");header.append(title);btn(header,"×",()=>dlg.close()).setAttribute("aria-label","Close Today");dlg.append(header);
 const content=el("div","dk-today-page"),summary=el("section","dk-today-panel"),calendar=el("section","dk-today-panel"),details=el("section","dk-today-panel"),settings=el("section","dk-today-panel");content.append(summary,calendar,details,settings);dlg.append(content);document.body.append(dlg);
 let month=new Date();month.setDate(1);let selected=dateKey(new Date());
 const drawSummary=()=>{const m=model();summary.replaceChildren(el("h3","",dateText(m.now)),el("strong","dk-today-page-clock",timeText(m.now)),el("h3","",config?.name||"Weather location not configured"),el("p","",temperature(m.temp)+" · "+m.description+(m.obs?" (observed)":m.h?" (hourly forecast)":"")+(m.old?" · Cached forecast":"")));
 if(weatherError)summary.append(el("p","",weatherError));if(m.w){summary.append(el("p","","National Weather Service · Updated "+new Date(m.w.at).toLocaleString()));if(m.w.alerts===null)summary.append(el("p","","Weather alerts unavailable."));for(const a of m.w.alerts||[])summary.append(el("p","dk-today-alert",a.headline||a.name));for(const p of m.w.daily||[])summary.append(el("p","",p.name+" · "+temperature(p.temp)+" · "+p.description));}};
 function drawCalendar(){
 calendar.replaceChildren();const bar=el("div","dk-today-monthbar");btn(bar,"‹",()=>{month.setMonth(month.getMonth()-1);drawCalendar();});bar.append(el("h3","",month.toLocaleDateString(undefined,{month:"long",year:"numeric"})));btn(bar,"›",()=>{month.setMonth(month.getMonth()+1);drawCalendar();});calendar.append(bar);
 const grid=el("div","dk-today-monthgrid");for(const label of ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])grid.append(el("span","",label));
 for(let i=0;i<month.getDay();i++)grid.append(el("span"));const all=agenda();for(let d=1;d<=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();d++){const k=dateKey(new Date(month.getFullYear(),month.getMonth(),d)),b=btn(grid,String(d)+(all.some(e=>e.date===k)?" •":""),()=>{selected=k;drawCalendar();drawDetails();});b.setAttribute("aria-pressed",String(k===selected));if(k===dateKey(new Date()))b.setAttribute("aria-current","date");}calendar.append(grid);
 }
 function drawDetails(){
 details.replaceChildren(el("h3","",selected));for(const e of agenda().filter(e=>e.date===selected)){const row=el("div","dk-today-event");row.append(el("span","",[e.time,e.name,e.dvr?"DVR recording":e.production?"Filming":e.holiday?"Holiday":""].filter(Boolean).join(" · ")));if(!e.dvr&&!e.holiday&&!e.production)btn(row,"Remove",()=>{events=events.filter(x=>x.id!==e.id);write("events",events);drawCalendar();drawDetails();});if(e.production)btn(row,"Locations & Scheduling",()=>window.DKProduction?.open(e.locationId,e.shootId));details.append(row);}
 if(recordError)details.append(el("p","","DVR schedule unavailable."));
 const form=el("form","dk-today-event-form"),name=el("input"),time=el("input");name.placeholder="Appointment, birthday or event";name.required=true;name.maxLength=120;time.type="time";const add=el("button","btn","Add event");add.type="submit";form.append(name,time,add);form.onsubmit=e=>{e.preventDefault();if(!name.value.trim()||events.length>=1000)return;events.push({id:crypto.randomUUID(),date:selected,name:name.value.trim(),time:time.value});write("events",events);drawCalendar();drawDetails();};details.append(form);
 }
 settings.append(el("h3","","Weather location (US)"),el("p","","Enter a city label and approximate city-centre coordinates. No GPS or address lookup. Coordinates are sent only to the National Weather Service."));
 const form=el("form","dk-today-location-form"),label=el("input"),lat=el("input"),lon=el("input"),msg=el("p");label.placeholder="City name";label.maxLength=80;label.required=true;label.value=config?.name||"";lat.placeholder="Latitude";lon.placeholder="Longitude";for(const [n,v,lim] of [[lat,config?.lat,90],[lon,config?.lon,180]]){n.type="number";n.step="0.0001";n.min=String(-lim);n.max=String(lim);n.required=true;n.value=v??"";}for(const [name,n] of [["Location",label],["Latitude",lat],["Longitude",lon]]){const l=el("label","",name);l.append(n);form.append(l);}
 const submit=el("button","btn","Save location");submit.type="submit";form.append(submit);settings.append(form,msg);form.onsubmit=async e=>{e.preventDefault();const v={name:label.value.trim(),lat:Number(Number(lat.value).toFixed(4)),lon:Number(Number(lon.value).toFixed(4))};if(!v.name||!validLocation(v))return;generation++;config=v;weather=null;weatherError="";write("location",v);write("weather",null);nextWeather=0;msg.textContent="Location saved.";if(pending)await pending;await refresh(true);if(dlg.open)drawSummary();};
 btn(settings,"Refresh forecast",async()=>{await refresh(true);if(dlg.open)drawSummary();});drawCalendar();drawDetails();drawSummary();dlg.showModal();void refresh().then(()=>{if(dlg.open)drawSummary();});void getRecordings(true).then(()=>{if(dlg.open){drawCalendar();drawDetails();}});
 const productionChanged=()=>{if(dlg.open){drawCalendar();drawDetails();}};window.addEventListener("dk-production-changed",productionChanged);
 const timer=setInterval(()=>{drawSummary();void refresh().then(()=>{if(dlg.open)drawSummary();});},60000);dlg.addEventListener("close",()=>{clearInterval(timer);window.removeEventListener("dk-production-changed",productionChanged);dlg.remove();},{once:true});
}
window.DKToday=Object.freeze({paint,open});
})();