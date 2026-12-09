/* Studio Locations & Scheduling. Local production records; read-only NWS forecasts. */
(function(root,factory){const api=factory(root);if(typeof module==="object"&&module.exports)module.exports=api;else root.DKProduction=api;})(globalThis,function(root){
"use strict";
const key=()=>root.DKProfile?.key("dk-media-window.production.v1")||"dk-media-window.production.v1";
const empty=()=>({schema:1,locations:[],shoots:[]});
function read(){try{const v=JSON.parse(root.localStorage.getItem(key())||"null");return v?.schema===1&&Array.isArray(v.locations)&&Array.isArray(v.shoots)?v:empty();}catch(_){return empty();}}
function write(v){root.localStorage.setItem(key(),JSON.stringify(v));root.dispatchEvent(new Event("dk-production-changed"));}
const trim=(v,n=200)=>String(v??"").trim().slice(0,n);
const coord=v=>v===""||v==null?null:Number(v);
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
const validTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const validZone=v=>{try{new Intl.DateTimeFormat("en",{timeZone:v}).format(0);return !!v;}catch(_){return false;}};
const conditions=["Any","Clear","Partly cloudy","Overcast","Rain","Snow","Fog"];
const localDay=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function normalizeLocation(v){
 const lat=coord(v.lat),lon=coord(v.lon);
 if(!trim(v.name)||lat===null||lon===null||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error("Enter a location name and valid latitude/longitude.");
 if(!validZone(v.zone))throw Error("Enter a valid IANA time zone, such as America/Chicago.");
 return {id:v.id||root.crypto.randomUUID(),name:trim(v.name),address:trim(v.address,350),lat:Number(lat.toFixed(4)),lon:Number(lon.toFixed(4)),zone:v.zone,type:["Exterior","Interior","Both"].includes(v.type)?v.type:"Exterior",owner:trim(v.owner),contact:trim(v.contact),permit:trim(v.permit),cost:trim(v.cost),availability:trim(v.availability,1000),parking:trim(v.parking,1000),power:trim(v.power,1000),access:trim(v.access,1000),noise:trim(v.noise,1000),notes:trim(v.notes,3000),media:Array.isArray(v.media)?v.media:[],updated:Date.now()};
}
function normalizeShoot(v,locations){
 if(!locations.some(x=>x.id===v.locationId)||!trim(v.name)||!validDate(v.date)||!validTime(v.time))throw Error("Choose a saved location, scene or shoot name, date and call time.");
 const hours=Number(v.hours),wind=v.wind===""||v.wind==null?null:Number(v.wind),rain=v.rain===""||v.rain==null?null:Number(v.rain);
 if(!Number.isFinite(hours)||hours<0.5||hours>24||wind!==null&&(!Number.isFinite(wind)||wind<0||wind>150)||rain!==null&&(!Number.isFinite(rain)||rain<0||rain>100))throw Error("Check duration and weather limits.");
 return {id:v.id||root.crypto.randomUUID(),locationId:v.locationId,project:trim(v.project),name:trim(v.name),date:v.date,time:v.time,hours,cast:trim(v.cast,1500),crew:trim(v.crew,1500),equipment:trim(v.equipment,1500),condition:conditions.includes(v.condition)?v.condition:"Any",wind,rain,status:["Provisional","Confirmed","Completed","Cancelled"].includes(v.status)?v.status:"Provisional",notes:trim(v.notes,2000),updated:Date.now()};
}
function calendarEvents(){const v=read();return v.shoots.filter(s=>s.status!=="Cancelled").map(s=>{const l=v.locations.find(x=>x.id===s.locationId);return {id:"shoot:"+s.id,shootId:s.id,locationId:s.locationId,date:s.date,time:s.time,name:[s.project,s.name,l?.name,s.status].filter(Boolean).join(" · "),production:true};});}
const radians=n=>n*Math.PI/180,degrees=n=>n*180/Math.PI;
function solar(date,lat,lon){
 if(!validDate(date))throw Error("Invalid date");
 const d=new Date(date+"T12:00:00Z"),year=d.getUTCFullYear(),n=Math.floor((d-Date.UTC(year,0,1))/86400000)+1,days=(year%4===0&&year%100!==0||year%400===0)?366:365,g=2*Math.PI/days*(n-1);
 const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
 const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
 const phi=radians(lat),noon=720-4*lon-eq,mid=Date.parse(date+"T00:00:00Z");
 const instant=m=>new Date(mid+m*60000);
 const crossings=alt=>{const c=(Math.sin(radians(alt))-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec));if(!Number.isFinite(c)||c>1||c< -1)return null;const delta=4*degrees(Math.acos(c));return [instant(noon-delta),instant(noon+delta)];};
 return {sun:crossings(-0.833),civil:crossings(-6),goldLower:crossings(-4),goldUpper:crossings(6),blueLower:crossings(-6),blueUpper:crossings(-4),noon:instant(noon)};
}
function localParts(instant,zone){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(instant),p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};}
function localInstant(date,time,zone){
 const wanted=Date.parse(date+"T"+time+":00Z");let ms=wanted;
 for(let i=0;i<4;i++){const p=localParts(new Date(ms),zone),observed=Date.parse(p.date+"T"+p.time+":00Z"),delta=wanted-observed;ms+=delta;if(!delta)break;}
 const p=localParts(new Date(ms),zone);return p.date===date&&p.time===time?ms:null;
}
function sunPosition(date,time,l){
 const ms=localInstant(date,time,l.zone);if(ms===null)return null;
 const d=new Date(ms),n=Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,1))/86400000)+1,g=2*Math.PI/365*(n-1+(d.getUTCHours()+d.getUTCMinutes()/60-12)/24);
 const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g)),dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
 const phi=radians(l.lat),minutes=d.getUTCHours()*60+d.getUTCMinutes(),ha=radians((((minutes+eq+4*l.lon)%1440+1440)%1440)/4-180);
 const altitude=degrees(Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(ha)));
 const azimuth=(degrees(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi)))+180+360)%360;
 return {altitude,azimuth};
}
function weatherClass(text){const t=String(text||"").toLowerCase();if(/thunder|storm|rain|shower|drizzle/.test(t))return "Rain";if(/snow|sleet|flurr/.test(t))return "Snow";if(/fog|mist/.test(t))return "Fog";if(/overcast|cloudy/.test(t)&&!/partly|mostly sunny|mostly clear/.test(t))return "Overcast";if(/partly|mostly sunny|mostly clear/.test(t))return "Partly cloudy";if(/sunny|clear/.test(t))return "Clear";return "Unknown";}
function periodMatches(p,s){
 const c=weatherClass(p.shortForecast),wind=String(p.windSpeed||"").match(/\d+(?:\.\d+)?/g)?.map(Number)||[],rain=p.probabilityOfPrecipitation?.value;
 if(s.condition!=="Any"&&c!==s.condition)return false;
 if(s.wind!==null&&(!wind.length||Math.max(...wind)>s.wind||!/mph/i.test(p.windSpeed)))return false;
 if(s.rain!==null&&(!Number.isFinite(rain)||rain>s.rain))return false;
 return true;
}
function evaluate(s,l,periods,day=s.date){
 const start=localInstant(day,s.time,l.zone);if(start===null)return {state:"Unavailable",reason:"Call time does not exist in the selected time zone.",periods:[]};
 const end=start+s.hours*3600000,cover=periods.filter(p=>Date.parse(p.endTime)>start&&Date.parse(p.startTime)<end).sort((a,b)=>Date.parse(a.startTime)-Date.parse(b.startTime));
 let covered=start;for(const p of cover){if(Date.parse(p.startTime)>covered)break;covered=Math.max(covered,Date.parse(p.endTime));}
 if(!cover.length||covered<end)return {state:"Provisional",reason:"Entire shoot is outside the available hourly forecast or coverage is incomplete.",periods:cover};
 const bad=cover.filter(p=>!periodMatches(p,s));return {state:bad.length?"Review weather":"Forecast match",reason:bad.length?bad.length+" hour(s) do not meet the selected requirements.":"Forecast meets the selected requirements for the full shoot; conditions may change.",periods:cover};
}
const forecastCache=new Map(),inflight=new Map();
async function nws(url){const u=new URL(url);if(u.protocol!=="https:"||u.hostname!=="api.weather.gov"||u.username||u.password||u.port)throw Error("Unsupported forecast endpoint");const r=await root.DKLibraryBridge?.metadataRequest(u.href,"json");if(!r?.ok)throw Error("National Weather Service unavailable for this location.");return JSON.parse(r.text);}
async function forecast(l,force=false){
 const k=l.lat+","+l.lon,c=forecastCache.get(k);if(!force&&c&&Date.now()-c.at<15*60000)return c;if(inflight.has(k))return inflight.get(k);
 const task=(async()=>{const p=(await nws("https://api.weather.gov/points/"+k)).properties;if(!p?.forecastHourly||!p.forecast)throw Error("No US forecast for these coordinates.");const hourly=(await nws(p.forecastHourly)).properties?.periods||[],daily=(await nws(p.forecast)).properties?.periods||[];if(!hourly.length)throw Error("Hourly forecast unavailable.");let alerts=null;try{alerts=(await nws("https://api.weather.gov/alerts/active?point="+encodeURIComponent(k))).features||[];}catch(_){}const value={at:Date.now(),zone:p.timeZone||l.zone,hourly,daily,alerts};forecastCache.set(k,value);return value;})();
 inflight.set(k,task);try{return await task;}finally{inflight.delete(k);}
}
const el=(tag,cls="",value)=>{const n=root.document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=String(value);return n;};
const button=(parent,label,fn)=>{const b=el("button","btn",label);b.type="button";b.onclick=fn;parent.append(b);return b;};
function fields(parent,defs,values){const inputs={};for(const [id,title,type,choices] of defs){const label=el("label","dk-production-field",title);let n;if(type==="select"){n=el("select");for(const item of choices){const opt=el("option","",typeof item==="string"?item:item[1]);opt.value=typeof item==="string"?item:item[0];n.append(opt);}}else{n=el(type==="textarea"?"textarea":"input");if(type!=="textarea")n.type=type||"text";if(type==="number")n.step="any";}n.value=values[id]??"";label.append(n);parent.append(label);inputs[id]=n;}return ()=>Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.value]));}
const locFields=[["name","Location name"],["address","Address"],["lat","Latitude","number"],["lon","Longitude","number"],["zone","Time zone (IANA)"],["type","Interior / exterior","select",["Exterior","Interior","Both"]],["owner","Location owner"],["contact","Contact details"],["permit","Permit / permissions"],["cost","Hire cost / currency"],["availability","Availability / restrictions","textarea"],["parking","Parking","textarea"],["power","Electrical supply","textarea"],["access","Equipment access","textarea"],["noise","Noise / interruptions","textarea"],["notes","Scouting notes","textarea"]];
function mediaDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open("dk-media-window.production-media.v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("media");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function mediaOp(mode,id,value){const db=await mediaDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("media",mode==="get"?"readonly":"readwrite"),store=tx.objectStore("media"),k=key()+":"+id,r=mode==="get"?store.get(k):mode==="delete"?store.delete(k):store.put(value,k);tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error||r.error||Error("Media storage failed"));});}finally{db.close();}}
function mount(host,initialLocation=null,initialShoot=null){
 let loc=initialLocation,shoot=initialShoot,disposed=false,epoch=0,urls=[],panel;
 const disposeUrls=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[];};
 const refresh=()=>{if(!disposed)render();};
 const message=(node,error)=>{node.textContent=String(error?.message||error);};
 function render(){
  if(disposed)return;disposeUrls();const seq=++epoch,v=read();host.replaceChildren();
  const header=el("div","dk-production-header");header.append(el("h3","","Locations & Scheduling"),el("p","","Location scouting, filming schedules and daylight planning. All records remain on this device."));host.append(header);
  const layout=el("div","dk-production-grid"),left=el("section","dk-production-panel"),right=el("section","dk-production-panel");layout.append(left,right);host.append(layout);
  const error=el("p","dk-production-status");error.setAttribute("role","status");host.append(error);
  const selected=v.locations.find(x=>x.id===loc)||null;
  left.append(el("h4","","Filming locations"));button(left,"New location",()=>{loc=null;shoot=null;render();});
  const list=el("div","dk-production-list");for(const l of v.locations){const b=button(list,l.name+" · "+l.type,()=>{loc=l.id;shoot=null;render();});b.setAttribute("aria-pressed",String(l.id===loc));}left.append(list);
  const form=el("form","dk-production-form"),readForm=fields(form,locFields,selected||{zone:Intl.DateTimeFormat().resolvedOptions().timeZone,type:"Exterior"});
  const save=el("button","btn",selected?"Save location":"Add location");save.type="submit";form.append(save);left.append(form);
  form.onsubmit=e=>{e.preventDefault();try{const current=read(),l=normalizeLocation({...selected,...readForm()});if(!selected&&current.locations.length>=500)throw Error("Location limit reached.");current.locations=current.locations.filter(x=>x.id!==l.id);current.locations.push(l);write(current);loc=l.id;render();}catch(err){message(error,err);}};
  if(selected){
   button(left,"Delete location",()=>{if(read().shoots.some(s=>s.locationId===selected.id)){message(error,"Remove or reassign the associated shoots first.");return;}if(!confirm("Delete this location and its scouting attachments?"))return;const current=read();current.locations=current.locations.filter(l=>l.id!==selected.id);try{write(current);for(const m of selected.media||[])void mediaOp("delete",m.id).catch(()=>{});loc=null;render();}catch(err){message(error,err);}});
   const map=el("a","","Open location on OpenStreetMap");map.href="https://www.openstreetmap.org/?mlat="+encodeURIComponent(selected.lat)+"&mlon="+encodeURIComponent(selected.lon)+"#map=16/"+selected.lat+"/"+selected.lon;map.target="_blank";map.rel="noopener noreferrer";left.append(map);
   left.append(el("h4","","Scouting photographs & videos"));const picker=el("input");picker.type="file";picker.accept="image/*,video/*";picker.multiple=true;left.append(picker);
   picker.onchange=async()=>{const files=[...picker.files];picker.disabled=true;try{for(const file of files){if(!/^(image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm|quicktime))$/.test(file.type)||file.size>100*1024*1024)throw Error("Use supported images or videos up to 100 MiB each.");const current=read(),l=current.locations.find(x=>x.id===selected.id);if(!l||l.media.length>=50)throw Error("Attachment limit reached.");const id=root.crypto.randomUUID();await mediaOp("put",id,file);l.media.push({id,name:file.name,type:file.type,size:file.size});try{write(current);}catch(err){await mediaOp("delete",id);throw err;}}if(!disposed&&seq===epoch)render();}catch(err){message(error,err);picker.disabled=false;}};
   for(const m of selected.media||[]){const item=el("div","dk-production-attachment");item.append(el("span","",m.name));left.append(item);button(item,"Preview",async()=>{try{const blob=await mediaOp("get",m.id);if(!blob)throw Error("Attachment missing.");if(disposed||seq!==epoch)return;const url=URL.createObjectURL(blob);urls.push(url);const n=el(m.type.startsWith("video/")?"video":"img");if(n.tagName==="VIDEO")n.controls=true;else n.alt=m.name;n.src=url;item.append(n);}catch(err){message(error,err);}});button(item,"Remove attachment",async()=>{if(!confirm("Remove this attachment?"))return;try{const current=read(),l=current.locations.find(x=>x.id===selected.id);if(!l)return;l.media=l.media.filter(x=>x.id!==m.id);write(current);await mediaOp("delete",m.id);if(!disposed&&seq===epoch)render();}catch(err){message(error,err);}});}
  }
  right.append(el("h4","","Shooting schedule"));button(right,"New shoot",()=>{shoot=null;render();});
  const list2=el("div","dk-production-list");for(const s of [...v.shoots].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))){const l=v.locations.find(x=>x.id===s.locationId),b=button(list2,[s.date,s.time,s.name,l?.name,s.status].filter(Boolean).join(" · "),()=>{shoot=s.id;loc=s.locationId;render();});b.setAttribute("aria-pressed",String(shoot===s.id));}right.append(list2);
  if(!v.locations.length){right.append(el("p","","Save a location before scheduling a shoot."));return;}
  const shot=v.shoots.find(x=>x.id===shoot)||null,defaults=shot||{locationId:selected?.id||v.locations[0].id,date:localDay(new Date()),time:"09:00",hours:2,status:"Provisional",condition:"Any"};
  const sf=el("form","dk-production-form"),readShot=fields(sf,[["project","Production / project"],["name","Scene / shoot name"],["locationId","Location","select",v.locations.map(l=>[l.id,l.name])],["date","Shooting date","date"],["time","Local call time","time"],["hours","Duration (hours)","number"],["status","Status","select",["Provisional","Confirmed","Completed","Cancelled"]],["condition","Required weather","select",conditions],["wind","Maximum forecast wind (mph; optional)","number"],["rain","Maximum precipitation probability (%; optional)","number"],["cast","Cast / availability","textarea"],["crew","Crew / call sheet","textarea"],["equipment","Equipment requirements","textarea"],["notes","Production notes","textarea"]],defaults);
  const submit=el("button","btn",shot?"Save shoot":"Schedule shoot");submit.type="submit";sf.append(submit);right.append(sf);
  sf.onsubmit=e=>{e.preventDefault();try{const current=read(),s=normalizeShoot({...shot,...readShot()},current.locations);if(!shot&&current.shoots.length>=2000)throw Error("Schedule limit reached.");current.shoots=current.shoots.filter(x=>x.id!==s.id);current.shoots.push(s);write(current);shoot=s.id;loc=s.locationId;render();}catch(err){message(error,err);}};
  if(shot)button(right,"Delete shoot",()=>{if(!confirm("Delete this shoot?"))return;try{const current=read();current.shoots=current.shoots.filter(x=>x.id!==shot.id);write(current);shoot=null;render();}catch(err){message(error,err);}});
  panel=el("section","dk-production-panel dk-production-weather");host.append(panel);panel.append(el("h4","","Forecast & lighting"));
  const output=el("div","dk-production-results");panel.append(output);
  async function inspect(force){
   let s,l;try{const current=read();s=normalizeShoot({...shot,...readShot()},current.locations);l=current.locations.find(x=>x.id===s.locationId);}catch(err){message(output,err);return;}
   output.replaceChildren(el("p","",l.name+" · "+l.zone+" · "+s.date));
   const light=solar(s.date,l.lat,l.lon),fmt=d=>d?new Intl.DateTimeFormat(undefined,{timeZone:l.zone,hour:"2-digit",minute:"2-digit"}).format(d):"Unavailable";
   output.append(el("p","","Estimated sunrise "+fmt(light.sun?.[0])+" · sunset "+fmt(light.sun?.[1])));
   for(const [name,a,b] of [["Morning golden hour",light.goldLower?.[0],light.goldUpper?.[0]],["Evening golden hour",light.goldUpper?.[1],light.goldLower?.[1]],["Morning blue hour",light.blueLower?.[0],light.blueUpper?.[0]],["Evening blue hour",light.blueUpper?.[1],light.blueLower?.[1]]])output.append(el("p","",name+": "+fmt(a)+" – "+fmt(b)));
   const sun=sunPosition(s.date,s.time,l);if(sun)output.append(el("p","","Sun at call time: "+sun.azimuth.toFixed(1)+"° azimuth (true north), "+sun.altitude.toFixed(1)+"° elevation. Terrain and obstructions not included."));
   const weather=el("div","dk-production-forecast");output.append(weather);weather.append(el("p","","Fetching location forecast…"));
   try{const f=await forecast(l,force);if(disposed||seq!==epoch||!weather.isConnected)return;weather.replaceChildren(el("p","","NWS forecast retrieved "+new Date(f.at).toLocaleString()));if(f.zone!==l.zone)weather.append(el("p","","Location time-zone warning: NWS reports "+f.zone+". Check the stored time zone."));if(f.alerts===null)weather.append(el("p","","Weather alerts could not be checked."));else for(const a of f.alerts)weather.append(el("p","dk-production-warning",a.properties?.headline||a.properties?.event||"Active weather alert"));
    const result=evaluate(s,l,f.hourly);weather.append(el("h4",result.state==="Forecast match"?"":"dk-production-warning",result.state),el("p","",result.reason));for(const p of result.periods)weather.append(el("p","",localParts(new Date(p.startTime),l.zone).time+" · "+p.temperature+"°"+p.temperatureUnit+" · "+p.shortForecast+" · wind "+p.windSpeed+" "+p.windDirection+" · precipitation "+(p.probabilityOfPrecipitation?.value??"unknown")+"%"));
    const dates=[...new Set(f.hourly.map(p=>localParts(new Date(p.startTime),l.zone).date))].filter(d=>d!==s.date&&d>=localDay(new Date())).filter(d=>evaluate(s,l,f.hourly,d).state==="Forecast match");
    weather.append(el("h4","","Alternative shooting dates"),el("p","",dates.length?dates.join(", ")+" at "+s.time+" (same duration and conditions; confirm availability).":"No full matching forecast window currently available."));
   }catch(err){if(!disposed&&seq===epoch&&weather.isConnected)message(weather,err);}
  }
  button(panel,"Check shoot conditions",()=>void inspect(false));button(panel,"Refresh location forecast",()=>void inspect(true));if(shot)void inspect(false);
 }
 render();return ()=>{disposed=true;epoch++;disposeUrls();};
}
function open(locationId=null,shootId=null){
 const existing=root.document.getElementById("dkProductionDialog");if(existing?.open){existing.close();}
 const d=el("dialog","dk-today-dialog");d.id="dkProductionDialog";const bar=el("header","dk-today-header");bar.append(el("h2","","Locations & Scheduling"));button(bar,"Close",()=>d.close());const content=el("div","dk-production-dialog-content");d.append(bar,content);root.document.body.append(d);const dispose=mount(content,locationId,shootId);d.addEventListener("close",()=>{dispose();d.remove();},{once:true});d.showModal();
}
return Object.freeze({mount,open,calendarEvents,normalizeLocation,normalizeShoot,solar,localInstant,sunPosition,weatherClass,evaluate});
});