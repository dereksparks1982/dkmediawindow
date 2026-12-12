'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
async function suite(host,today,URLImpl,IntlImpl){
 let n=0;const ck=(v,m)=>{if(!v)throw Error(m);n++;};
 const start=host.indexOf('  const nwsCoordinate='),end=host.indexOf('  const json=kind===',start);
 const allows=new Function('url','kind','const h=url.hostname;'+host.slice(start,end)+';return globalWeather;');
 const source=today.replace('window.DKToday=Object.freeze({paint,open});','window.DKToday=Object.freeze({usableWeather,request,currentFields,hourlyFields,dailyFields,query});');
 const window={DKLibraryBridge:{metadataRequest:async()=>{throw Error("Error invoking remote method dk-library:metadata-request: Metadata provider rejected");}}};
 new Function('window','localStorage','Intl',source)(window,{getItem:()=>null},IntlImpl);
 const t=window.DKToday,params={latitude:37.6872,longitude:-97.3301,current:t.currentFields,hourly:t.hourlyFields,daily:t.dailyFields,temperature_unit:"fahrenheit",wind_speed_unit:"mph",precipitation_unit:"inch",timezone:"auto",timeformat:"unixtime",forecast_days:7};
 const url=p=>new URLImpl('https://api.open-meteo.com/v1/forecast?'+t.query(p));
 ck(allows(url(params),'json'),'actual renderer request admitted including is_day');
 ck(allows(url({...params,current:params.current.replace(',is_day',''),hourly:params.hourly.replace(',is_day','')}),'json'),'legacy exact request admitted');
 for(const change of [{current:params.current+',unknown'},{hourly:params.hourly.replace(',is_day','')},{latitude:91},{longitude:-181},{forecast_days:16},{extra:1}])ck(!allows(url({...params,...change}),'json'),'reject '+JSON.stringify(change));
 ck(!allows(url(params),'image'),'no image route');const bad=url(params);bad.searchParams.append('latitude','1');ck(!allows(bad,'json'),'duplicate query rejected');
 try{await t.request('https://api.open-meteo.com/');throw Error("expected");}catch(e){ck(e.message==="Weather unavailable","IPC exception not exposed");}
 window.DKLibraryBridge.metadataRequest=async()=>({ok:true,text:'{"current":{}}'});ck(!!(await t.request('fixture')).current,'successful response');
 const now=Date.parse('2026-12-12T20:57:00Z'),hour=3600000,iso=t=>new Date(t).toISOString();
 const day={start:'2026-12-12T06:00:00Z',temp:50,low:30},tomorrow={start:'2026-12-13T06:00:00Z',temp:60,low:40};
 const cache={location:'fixture',at:now-60000,zone:'America/Chicago',current:{at:iso(now-60000),temp:45},hourly:[{start:iso(now-hour*2),temp:1},{start:iso(now-20*60000),temp:44},{start:iso(now+40*60000),temp:48}],daily:[{start:'2026-12-11T06:00:00Z',temp:99},day,tomorrow],alerts:[{name:'Fixture'}]};
 const a=t.usableWeather(cache,'fixture',now);ck(a.current.temp===45&&a.h.temp===44&&a.day===day&&a.w.daily.length===2,'fresh data and local calendar day');
 const b=t.usableWeather({...cache,at:now-hour,current:{at:iso(now-hour),temp:99}},'fixture',now);ck(!b.current&&b.h.temp===44&&b.old&&b.w.alerts===null,'stale current and alerts removed');
 const c=t.usableWeather({...cache,current:{at:iso(now+hour),temp:99},hourly:[{start:iso(now+hour),temp:77}],daily:[tomorrow]},'fixture',now);ck(!c.current&&!c.h&&!c.day,'no future temperatures or tomorrow high presented as today');
 ck(t.usableWeather({...cache,at:now-24*hour},'fixture',now)===null,'expired cache');
 ck(t.usableWeather(cache,'other',now)===null,'different location');
 ck(t.usableWeather({...cache,at:now+hour},'fixture',now)===null,'future cache time');
 ck(t.usableWeather({...cache,daily:[day,tomorrow]},'fixture',Date.parse('2026-12-13T05:30:00Z')).day===day,'local day across UTC midnight');
 return n;
}
module.exports=suite;
if(require.main===module)suite(read('desktop/library-host.cjs'),read('docs/today.js'),URL,Intl).then(n=>console.log(n+' Today weather checks passed'),e=>{console.error(e);process.exitCode=1;});
