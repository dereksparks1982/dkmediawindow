/* Today: local calendar, global weather and US NWS alerts, DVR schedule. */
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
if(!validLocation(config)){config=null;weather=null;}if(weather?.schema!==2)weather=null;
const temperature=n=>Number.isFinite(n)?Math.round(n)+"°F":"--";
const locId=()=>config?config.lat+","+config.lon:"";
const currentFields="temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,precipitation,is_day",hourlyFields="temperature_2m,weather_code,precipitation_probability,wind_speed_10m,is_day",dailyFields="weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max";
const finite=n=>typeof n==="number"&&Number.isFinite(n)?n:null;
const condition=c=>({0:"Clear",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Freezing fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",56:"Freezing drizzle",57:"Heavy freezing drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",66:"Freezing rain",67:"Heavy freezing rain",71:"Light snow",73:"Snow",75:"Heavy snow",77:"Snow grains",80:"Light showers",81:"Showers",82:"Heavy showers",85:"Snow showers",86:"Heavy snow showers",95:"Thunderstorm",96:"Thunderstorm with hail",99:"Thunderstorm with heavy hail"})[c]||"Conditions unavailable";
const localTime=(t,zone,opts)=>{try{return new Intl.DateTimeFormat(undefined,{timeZone:zone,...opts}).format(new Date(t*1000));}catch(_){return new Date(t*1000).toISOString();}};
const query=params=>Object.entries(params).map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
async function request(url){const r=await window.DKLibraryBridge?.metadataRequest(url,"json");if(!r?.ok)throw Error("Weather service unavailable"+(r?.status?" ("+r.status+")":""));const data=JSON.parse(r.text);if(data?.error)throw Error("Weather provider rejected the request");return data;}
async function searchLocations(q){
 const r=await request("https://geocoding-api.open-meteo.com/v1/search?"+query({name:q,count:12,language:"en",format:"json"}));
 return (Array.isArray(r.results)?r.results:[]).map(p=>({name:[p.name,p.admin1,p.country].filter((v,i,a)=>v&&a.indexOf(v)===i).join(", "),lat:Number.isFinite(p.latitude)?Number(p.latitude.toFixed(4)):null,lon:Number.isFinite(p.longitude)?Number(p.longitude.toFixed(4)):null,country:String(p.country_code||""),zone:String(p.timezone||"")})).filter(p=>p.name&&validLocation(p));
}
function forecastModel(r,location){
 const c=r.current,h=r.hourly,d=r.daily,zone=r.timezone;
 if(!Number.isFinite(c?.time)||!Number.isFinite(c?.temperature_2m)||!Array.isArray(h?.time)||!Array.isArray(d?.time))throw Error("Incomplete weather data");
 const hourly=h.time.map((t,i)=>({start:new Date(t*1000).toISOString(),temp:finite(h.temperature_2m?.[i]),description:condition(h.weather_code?.[i]),code:finite(h.weather_code?.[i]),isDay:finite(h.is_day?.[i]),rain:finite(h.precipitation_probability?.[i]),wind:finite(h.wind_speed_10m?.[i])})).filter(p=>Date.parse(p.start)+3600000>Date.now()).slice(0,24);
 const daily=d.time.slice(0,7).map((t,i)=>({name:localTime(t,zone,{weekday:"short",month:"short",day:"numeric"}),temp:finite(d.temperature_2m_max?.[i]),low:finite(d.temperature_2m_min?.[i]),description:condition(d.weather_code?.[i]),code:finite(d.weather_code?.[i]),rain:finite(d.precipitation_probability_max?.[i]),day:true,start:new Date(t*1000).toISOString()}));
 if(!hourly.length||daily.length<7)throw Error("Incomplete forecast");
 return {schema:2,location,at:Date.now(),zone,current:{temp:c.temperature_2m,description:condition(c.weather_code),code:finite(c.weather_code),isDay:finite(c.is_day),at:new Date(c.time*1000).toISOString(),feels:finite(c.apparent_temperature),humidity:finite(c.relative_humidity_2m),wind:finite(c.wind_speed_10m),gust:finite(c.wind_gusts_10m),precip:finite(c.precipitation)},hourly,daily,alerts:null,alertCoverage:"unavailable"};
}
async function refresh(force=false){
 if(pending)return pending;
 if(!config||(!force&&Date.now()<nextWeather)||document.hidden)return;
 nextWeather=Date.now()+900000;const version=generation,location=locId(),selected={...config};
 pending=(async()=>{try{
 const url="https://api.open-meteo.com/v1/forecast?"+query({latitude:selected.lat,longitude:selected.lon,current:currentFields,hourly:hourlyFields,daily:dailyFields,temperature_unit:"fahrenheit",wind_speed_unit:"mph",precipitation_unit:"inch",timezone:"auto",timeformat:"unixtime",forecast_days:7});
 const result=forecastModel(await request(url),location);
 if(selected.country==="US"||!selected.country){try{const a=await request("https://api.weather.gov/alerts/active?point="+encodeURIComponent(location));if(!Array.isArray(a.features))throw Error("Invalid alerts");result.alerts=a.features.slice(0,8).map(x=>({name:String(x.properties?.event||"Weather alert"),headline:String(x.properties?.headline||"").slice(0,300)}));result.alertCoverage="US National Weather Service";}catch(_){}}
 else result.alertCoverage="outside US coverage";
 if(version!==generation)return;
 weather=result;weatherError="";write("weather",weather);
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
function model(){const now=new Date(),w=weather?.location===locId()?weather:null,old=w&&Date.now()-w.at>1800000,h=w?.hourly?.find(p=>Date.parse(p.start)+3600000>Date.now()),current=w?.current&&Date.now()-Date.parse(w.current.at)<10800000?w.current:null,day=w?.daily?.[0],night=day?{temp:day.low}:null;
 return {now,w,old,current,h,temp:current?current.temp:h?.temp,description:current?.description||h?.description||(!config?"Set weather location":weatherError||"Waiting for forecast"),day,night,upcoming:agenda().filter(e=>e.date>=dateKey(now)).slice(0,3)};}

/* Bundled condition artwork: no external images or font dependency. */
function weatherArt(code,isDay,description=""){
 const label=String(description).toLowerCase();
 const kind=code===0||code===1||/^(clear|mainly clear)$/.test(label)?"clear":
 code===2||label==="partly cloudy"?"partly":
 code===3||label==="overcast"?"cloud":
 code===45||code===48||/fog/.test(label)?"fog":
 [71,73,75,77,85,86].includes(code)||/snow/.test(label)?"snow":
 [95,96,99].includes(code)||/thunderstorm/.test(label)?"storm":
 [51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)||/rain|drizzle|shower/.test(label)?"rain":"unknown";
 const night=isDay===0,ns="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 100 80");svg.setAttribute("class","dk-today-weather-art");svg.setAttribute("aria-hidden","true");
 const add=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);};
 const sun=(x,y,r)=>{add("circle",{cx:x,cy:y,r,fill:"#ffd36c"});for(let i=0;i<8;i++){const a=i*Math.PI/4;add("line",{x1:x+Math.cos(a)*(r+5),y1:y+Math.sin(a)*(r+5),x2:x+Math.cos(a)*(r+11),y2:y+Math.sin(a)*(r+11),stroke:"#ffd36c","stroke-width":3,"stroke-linecap":"round"});}};
 const moon=(x,y)=>{add("path",{d:"M "+(x+10)+" "+(y-23)+" A 25 25 0 1 0 "+(x+23)+" "+(y+11)+" A 22 22 0 0 1 "+(x+10)+" "+(y-23),fill:"#e5eaf7"});add("path",{d:"M78 9v12m-6-6h12 M91 30v8m-4-4h8",stroke:"#e5eaf7","stroke-width":2,"stroke-linecap":"round"});};
 const cloud=(dark=false)=>{add("path",{d:"M24 57a15 15 0 0 1-2-30 21 21 0 0 1 37-10 16 16 0 0 1 23 13 14 14 0 0 1-2 27Z",fill:dark?"#a5b1c3":"#e4ebf3"});};
 if(kind==="clear"){if(night)moon(48,39);else if(isDay===1)sun(50,40,20);else{sun(40,35,15);add("path",{d:"M70 40a17 17 0 1 0 17 19 15 15 0 0 1-17-19",fill:"#e5eaf7"});}}
 else if(kind==="partly"){if(night)moon(62,28);else sun(65,25,15);cloud();}
 else if(kind!=="unknown"){cloud(kind==="storm"||kind==="rain");if(kind==="rain"||kind==="storm")for(const x of [30,50,70])add("path",{d:"M"+x+" 62l-5 11",stroke:"#75c7ff","stroke-width":4,"stroke-linecap":"round"});if(kind==="storm")add("path",{d:"M50 43 40 61h12l-4 17 19-23H54l7-12Z",fill:"#ffd36c"});if(kind==="snow")for(const x of [30,50,70])add("path",{d:"M"+(x-5)+" 68h10 M"+x+" 63v10 M"+(x-4)+" 64l8 8 M"+(x+4)+" 64l-8 8",stroke:"#eaf5ff","stroke-width":2,"stroke-linecap":"round"});if(kind==="fog")for(const y of [59,66,73])add("path",{d:"M17 "+y+"h66",stroke:"#d1d9e2","stroke-width":3,"stroke-linecap":"round"});}
 else{add("circle",{cx:50,cy:39,r:23,fill:"none",stroke:"#aaa","stroke-width":2});add("path",{d:"M42 31a8 8 0 1 1 12 7c-4 3-4 5-4 8 M50 53v1",fill:"none",stroke:"#ddd","stroke-width":3,"stroke-linecap":"round"});}
 return svg;
}
/* Each standard Metro size has its own calendar + weather composition.
   Read the existing grid span; never change tile geometry. */
function tileVariant(node){
 const span=value=>Number(String(value).match(/span\s+(\d+)/)?.[1]||0);
 const w=span(node.style.gridColumn),h=span(node.style.gridRow);
 if(w&&h)return w>=4&&h>=4?"large":w>=4&&h>=2?"wide":w>=2&&h>=2?"medium":"small";
 const r=node.getBoundingClientRect();
 return r.width>=250&&r.height>=250?"large":r.width>=240&&r.width>r.height*1.4?"wide":r.width>=105&&r.height>=105?"medium":"small";
}
function tileDate(m,compact=false){
 const n=el("span","dk-today-date");
 if(compact){n.append(el("span","dk-today-compact-date",m.now.toLocaleDateString(undefined,{month:"short",day:"numeric"})));return n;}
 n.append(el("span","dk-today-weekday",m.now.toLocaleDateString(undefined,{weekday:"short"})),el("strong","dk-today-day",m.now.getDate()),el("span","dk-today-month",m.now.toLocaleDateString(undefined,{month:"short",year:"numeric"})),el("span","dk-today-clock",timeText(m.now)));
 return n;
}
function tileWeather(m,compact=false){
 const box=el("span","dk-today-weather"),observed=m.current||m.h;
 box.append(weatherArt(observed?.code,observed?.isDay,m.description),el("strong","dk-today-temperature",temperature(m.temp)));
 if(!compact){box.append(el("span","dk-today-condition",m.description));if(m.day&&m.night)box.append(el("span","dk-today-range","H "+temperature(m.day.temp)+" · L "+temperature(m.night.temp)));}
 return box;
}
function tileLocation(m){
 const n=el("span","dk-today-location",config?.name?.split(", ").slice(0,2).join(", ")||"Set weather location");
 n.title=config?.name||"";return n;
}
function tileForecast(m,count){
 const forecast=el("span","dk-today-forecast");
 for(const p of (m.w?.daily||[]).slice(1,count+1)){
  const item=el("span","dk-today-forecast-day"),day=new Date(p.start);
  item.append(el("span","",localTime(day.getTime()/1000,m.w.zone,{weekday:"short"})),weatherArt(p.code,1,p.description),el("strong","",temperature(p.temp)),el("span","",temperature(p.low)));forecast.append(item);
 }
 if(!forecast.childNodes.length)forecast.append(el("span","","Forecast unavailable"));
 return forecast;
}
function tileEvents(m,count){
 const upcoming=el("span","dk-today-upcoming");upcoming.append(el("strong","","Upcoming"));
 for(const e of m.upcoming.slice(0,count))upcoming.append(el("span","",e.date.slice(5)+" · "+e.name));
 if(!m.upcoming.length)upcoming.append(el("span","","No upcoming events"));
 return upcoming;
}
function tileMonth(m){
 const n=el("span","dk-today-mini-calendar"),d=m.now,y=d.getFullYear(),month=d.getMonth();
 n.append(el("strong","dk-today-calendar-heading",d.toLocaleDateString(undefined,{month:"long",year:"numeric"})));
 const grid=el("span","dk-today-calendar-grid");
 for(const day of ["S","M","T","W","T","F","S"])grid.append(el("span","dk-today-calendar-weekday",day));
 for(let i=0;i<new Date(y,month,1).getDay();i++)grid.append(el("span",""));
 for(let i=1;i<=new Date(y,month+1,0).getDate();i++)grid.append(el("span",i===d.getDate()?"dk-today-calendar-current":"",i));
 n.append(grid);return n;
}
function smallTile(face,m){
 face.append(tileDate(m,true),tileWeather(m,true));
}
function mediumTile(face,m){
 const head=el("span","dk-today-head");head.append(tileDate(m),tileWeather(m));face.append(head,tileLocation(m));
}
function wideTile(face,m){
 const main=el("span","dk-today-wide-main");
 main.append(tileDate(m),tileWeather(m));
 const details=el("span","dk-today-wide-details");details.append(tileLocation(m),tileForecast(m,2),tileEvents(m,1));
 face.append(main,details);
}
function largeTile(face,m){
 const head=el("span","dk-today-large-head"),date=el("span","dk-today-large-calendar");
 date.append(tileDate(m),tileMonth(m));head.append(date,tileWeather(m));
 face.append(head,tileLocation(m),tileForecast(m,4),tileEvents(m,3));
}
function paint(node,enabled){
 let face=node.querySelector(":scope > .dk-today-face");node.classList.toggle("dk-today-live",!!enabled);
 if(!enabled){face?.remove();return;}
 void refresh();void getRecordings();const m=model(),variant=tileVariant(node);
 const sig=JSON.stringify([variant,dateKey(m.now),timeText(m.now),m.temp,m.description,m.current?.isDay,m.h?.isDay,m.old,m.w?.at,m.upcoming,config?.name,recordError]);
 if(face?.dataset.signature===sig)return;
 if(!face){face=el("span","dk-today-face");node.append(face);}
 face.dataset.signature=sig;face.dataset.variant=variant;face.replaceChildren();
 ({small:smallTile,medium:mediumTile,wide:wideTile,large:largeTile})[variant](face,m);
 if(variant!=="small"&&(m.old||(!m.current&&m.h)))face.append(el("span","dk-today-freshness",m.old?"Cached weather":"Forecast"));
 if(variant!=="small"&&m.w?.alerts?.length)face.append(el("span","dk-today-alert",m.w.alerts[0].name));
 face.title=[dateText(m.now),timeText(m.now),temperature(m.temp),m.description,config?.name,m.old?"Cached weather":"",m.w?.alerts?.[0]?.name].filter(Boolean).join(" · ");
}
function open(){
 if(document.getElementById("dkTodayDialog")?.open)return;
 const dlg=el("dialog","dk-today-dialog");dlg.id="dkTodayDialog";const header=el("header","dk-today-header"),title=el("h2","","Today");header.append(title);btn(header,"×",()=>dlg.close()).setAttribute("aria-label","Close Today");dlg.append(header);
 const content=el("div","dk-today-page"),summary=el("section","dk-today-panel"),calendar=el("section","dk-today-panel"),details=el("section","dk-today-panel"),settings=el("section","dk-today-panel");content.append(summary,calendar,details,settings);dlg.append(content);document.body.append(dlg);
 let month=new Date();month.setDate(1);let selected=dateKey(new Date());
 const drawSummary=()=>{const m=model();summary.replaceChildren(el("h3","",dateText(m.now)),el("strong","dk-today-page-clock",timeText(m.now)),el("h3","",config?.name||"Weather location not configured"),el("p","",temperature(m.temp)+" · "+m.description+(m.current?" (current model conditions)":m.h?" (hourly forecast)":"")+(m.old?" · Cached forecast":"")));
 if(weatherError)summary.append(el("p","",weatherError));if(!m.w)return;
 const fmt=(n,unit)=>Number.isFinite(n)?Math.round(n)+unit:"Unavailable",c=m.current;
 if(c){const stats=el("div","dk-today-weather-stats");for(const [name,value] of [["Feels like",temperature(c.feels)],["Humidity",fmt(c.humidity,"%")],["Wind",fmt(c.wind," mph")],["Gusts",fmt(c.gust," mph")],["Precipitation",Number.isFinite(c.precip)?c.precip.toFixed(2)+" in":"Unavailable"],["Rain chance",fmt(m.h?.rain,"%")]]){const item=el("div");item.append(el("span","",name),el("strong","",value));stats.append(item);}summary.append(stats);}
 const source=el("p","dk-today-weather-source"),link=el("a","","Open-Meteo");link.href="https://open-meteo.com/";link.target="_blank";link.rel="noopener noreferrer";source.append(link,document.createTextNode(" · Updated "+new Date(m.w.at).toLocaleString()+" · "+(m.w.zone||"Local forecast time")));summary.append(source);
 if(m.w.alertCoverage==="outside US coverage")summary.append(el("p","","Official severe weather alerts are currently US-only."));
 else if(m.w.alerts===null)summary.append(el("p","","US weather alerts unavailable."));else if(!m.w.alerts.length)summary.append(el("p","","No active NWS alerts returned."));
 for(const a of m.w.alerts||[])summary.append(el("p","dk-today-weather-warning",a.headline||a.name));
 summary.append(el("h3","","Next 24 hours"));const hours=el("div","dk-today-hourly");for(const p of m.w.hourly||[]){const card=el("div");card.append(el("span","",localTime(Date.parse(p.start)/1000,m.w.zone,{weekday:"short",hour:"numeric"})),el("strong","",temperature(p.temp)),el("span","",p.description),el("span","","Rain "+fmt(p.rain,"%")));hours.append(card);}summary.append(hours);
 summary.append(el("h3","","Seven-day forecast"));for(const p of m.w.daily||[]){const row=el("div","dk-today-daily");row.append(el("strong","",p.name),el("span","",p.description),el("span","","H "+temperature(p.temp)+" · L "+temperature(p.low)),el("span","","Rain "+fmt(p.rain,"%")));summary.append(row);}
 };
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
 settings.append(el("h3","","Weather location"),el("p","","Search a city, postcode or ZIP code, then choose the matching place. Search terms are sent to Open-Meteo. No GPS or manual coordinates required."));
 const form=el("form","dk-today-location-form"),label=el("input"),msg=el("p"),results=el("div","dk-today-location-results");
 label.placeholder="City, state or postcode";label.maxLength=120;label.minLength=2;label.required=true;label.value=config?.name||"";label.setAttribute("aria-label","City or postcode");label.autocomplete="off";
 const submit=el("button","btn","Find location");submit.type="submit";form.append(label,submit);settings.append(form,msg,results);msg.setAttribute("role","status");let searchTicket=0;
 const selectLocation=async v=>{generation++;config=v;weather=null;weatherError="";write("location",v);write("weather",null);nextWeather=0;label.value=v.name;results.replaceChildren();msg.textContent="Loading weather for "+v.name+"…";drawSummary();if(pending)await pending;await refresh(true);if(dlg.open){msg.textContent=weatherError||"Location saved.";drawSummary();}};
 form.onsubmit=async e=>{e.preventDefault();const q=label.value.trim();if(q.length<2)return;const ticket=++searchTicket;submit.disabled=true;results.replaceChildren();msg.textContent="Searching…";try{const places=await searchLocations(q);if(!dlg.open||ticket!==searchTicket)return;msg.textContent=places.length?"Choose your location:":"No matching location. Try a nearby city or different postcode.";for(const place of places)btn(results,place.name,()=>{void selectLocation(place);});}catch(err){if(dlg.open&&ticket===searchTicket)msg.textContent=String(err.message||err);}finally{if(ticket===searchTicket)submit.disabled=false;}};
 btn(settings,"Refresh forecast",async()=>{await refresh(true);if(dlg.open)drawSummary();});drawCalendar();drawDetails();drawSummary();dlg.showModal();void refresh().then(()=>{if(dlg.open)drawSummary();});void getRecordings(true).then(()=>{if(dlg.open){drawCalendar();drawDetails();}});
 const productionChanged=()=>{if(dlg.open){drawCalendar();drawDetails();}};window.addEventListener("dk-production-changed",productionChanged);
 const timer=setInterval(()=>{drawSummary();void refresh().then(()=>{if(dlg.open)drawSummary();});},60000);dlg.addEventListener("close",()=>{clearInterval(timer);window.removeEventListener("dk-production-changed",productionChanged);dlg.remove();},{once:true});
}
window.DKToday=Object.freeze({paint,open});
})();