/* DK Media Player: browser-side episode & movie artwork metadata.
 * TVmaze (CC BY-SA, https://www.tvmaze.com/api) is keyless and CORS-enabled.
 * Optional TMDb Read Access Token enables a second source (not embedded).
 * No file bytes or full local paths leave the browser: only parsed titles,
 * seasons and episode numbers are sent to the selected provider.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else {root.DKMediaMetadata=api;Object.defineProperty(root,"DKMediaMetadataWorkerSource",{value:factory.toString(),configurable:true});}
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const TV="https://api.tvmaze.com";
 const TM="https://api.themoviedb.org/3";
 const APPLE="https://itunes.apple.com/search";
 const CINEMETA="https://v3-cinemeta.strem.io";
 // Explicit title + year only; the expanded 1916 edition must not be folded into 1915.
 const archiveFilms={"a burlesque on carmen:1915":{title:"A Burlesque on Carmen",year:1915,imdbId:"tt0005077",details:{description:"A silent comedy parody of Carmen, made by Charlie Chaplin for Essanay.",genres:["Comedy","Short"],cast:["Charlie Chaplin","Edna Purviance"],directors:["Charlie Chaplin"]}},"burlesque on carmen:1915":{title:"A Burlesque on Carmen",year:1915,imdbId:"tt0005077",details:{description:"A silent comedy parody of Carmen, made by Charlie Chaplin for Essanay.",genres:["Comedy","Short"],cast:["Charlie Chaplin","Edna Purviance"],directors:["Charlie Chaplin"]}}};
 const marpleArchive={title:"Miss Marple: A Caribbean Mystery",year:1989,imdbId:"tt0097015",details:{genres:["Mystery","Crime","TV Movie"],cast:["Joan Hickson","Donald Pleasence"],directors:["Chris Petit"],runtime:104}};
 archiveFilms["a caribbean mystery:1989"]=marpleArchive;
 archiveFilms["miss marple a caribbean mystery:1989"]=marpleArchive;
 // Exact title/year artwork fallbacks. The historical Carmen poster advertises
 // the four-reel reissue; use it as artwork only, never as a version identity.
 const archivePosters={
  "a burlesque on carmen:1915":{url:"https://upload.wikimedia.org/wikipedia/commons/2/29/Burlesque_on_Carmen_poster.jpg",credit:"https://commons.wikimedia.org/wiki/File:Burlesque_on_Carmen_poster.jpg"},
  "burlesque on carmen:1915":{url:"https://upload.wikimedia.org/wikipedia/commons/2/29/Burlesque_on_Carmen_poster.jpg",credit:"https://commons.wikimedia.org/wiki/File:Burlesque_on_Carmen_poster.jpg"},
  "a caribbean mystery:1989":{url:"https://artworks.thetvdb.com/banners/movies/97060/posters/97060.jpg",credit:"https://thetvdb.com/movies/miss-marple-a-caribbean-mystery"},
  "miss marple a caribbean mystery:1989":{url:"https://artworks.thetvdb.com/banners/movies/97060/posters/97060.jpg",credit:"https://thetvdb.com/movies/miss-marple-a-caribbean-mystery"}
 };
 const MAX_BODY=3*1024*1024;
 function normalize(value){
   return String(value||"").normalize("NFKD")
     .replace(/[\u0300-\u036f]/g,"").replace(/&/g," and ")
     .replace(/['’]/g,"").replace(/[^a-zA-Z0-9\u0400-\u04ff]+/g," ")
     .toLowerCase().replace(/\s+/g," ").trim().replace(/\babbot{1,2}\s+and\s+costell?o\b/g,"abbott and costello");
 }
 function seriesTitleParts(value){
   let title=String(value||"").trim(),year=0,end=0;
   const suffix=/[\s._-]+[\[(]?\s*((?:18|19|20|21)\d{2})(?:\s*(?:[-–—]|to)\s*((?:18|19|20|21)\d{2}|\d{2}))?\s*[\])]?\s*$/i;
   for(let i=0;i<3;i++){const m=suffix.exec(title);if(!m)break;const rest=title.slice(0,m.index).trim();if(!rest)break;
     const y=Number(m[1]),last=m[2]?Number(m[2].length===2?m[1].slice(0,2)+m[2]:m[2]):y;
     if(last>=y){year=y;end=Math.max(end,last);}title=rest;
   }
   return {title,year,end};
 }
 function seriesTitleKey(value){
   const q=normalize(seriesTitleParts(value).title);
   if(/^(?:agatha christie(?:s)? )?poirot$/.test(q))return "poirot";
   if(/^(?:avatar )?(?:the )?last airbender$/.test(q))return "avatar the last airbender";
   return /^a{2,}h{1,} real monsters$/.test(q)?"aaahh real monsters":q;
 }
 function knownSeriesIdentity(title,year){
   const parts=seriesTitleParts(title),q=seriesTitleKey(parts.title),y=parts.year||Number(year)||0;
   if(q==="poirot"&&(!y||y>=1989&&y<=2013))return {title:"Agatha Christie's Poirot",year:1989,end:2013,tvmaze:1166,imdb:"tt0094525"};
   if((q==="avatar the last airbender"||q==="avatar")&&y>=2024&&y<=2026)return {title:"Avatar: The Last Airbender",year:2024,tvmaze:38753,imdb:"tt9018736"};
   if((q==="avatar the last airbender"||q==="avatar")&&y>=2005&&y<=2008)return {title:"Avatar: The Last Airbender",year:2005,end:2008,tvmaze:555,imdb:"tt0417299"};
   if(q==="aaahh real monsters"&&(!y||y>=1994&&y<=1997))return {title:"Aaahh!!! Real Monsters",year:1994,end:1997,tvmaze:8571,imdb:"tt0108684"};
   if(q==="action man"&&y>=1995&&y<=1996)return {title:"Action Man",year:1995,end:1996,tvmaze:7462};
   return null;
 }
 function seriesYearRank(year,start,end){
   const y=Number(year)||0,a=Number(start)||0,b=Number(end)||a;
   return !y?1:y===a?3:a&&y>=a&&y<=b?2:0;
 }
 function cleanTitle(name){
   return String(name||"").replace(/[\\/]/g," ").replace(/\.(?:mp4|m4v|mov|mkv|avi|webm|ogv|ts|mts|m2ts|mpeg|mpg|m2v|mxf|vob|wmv|asf|flv|f4v|3gp|3g2|dv|divx|rm|rmvb|mpv|nut)$/i,"")
     .replace(/[\[\]()]/g," ").replace(/[._]+/g," ")
     .replace(/\s+/g," ").trim().slice(0,170);
 }
 function knownSeriesEpisode(name,relative=""){
   const raw=String(name||"").split(/[\\/]/).pop(),norm=normalize(cleanTitle(raw));
   const alias="(?:farouk omar|omar farouk|faruq umar|umar farouk|farouk umar|omar al farouk|umar al faruq)";
   const seriesFolder=String(relative||"").split(/[\\/]/).slice(0,-1).some(part=>new RegExp("^"+alias+"(?: 2012)?$").test(normalize(part)));
   const code="(?:s0*1\\s*e\\s*0*(\\d{1,2})|season 0*1 (?:episode|ep|e)\\s*0*(\\d{1,2})|1\\s*x\\s*0*(\\d{1,2})|(?:episode|ep|e)?\\s*0*(\\d{1,2}))";
   const match=new RegExp("^"+alias+"(?: 2012)? "+code+"(?= |$)").exec(norm)
     ||new RegExp("^"+code+" "+alias+"(?: |$)").exec(norm)
     ||(seriesFolder?new RegExp("^"+code+"(?= |$)").exec(norm):null);
   if(!match)return null;
   const episode=Number(match.slice(1).find(v=>v!==undefined));
   return Number.isInteger(episode)&&episode>=1&&episode<=31?{type:"episode",series:"Farouk Omar",season:1,episode,year:2012}:null;
 }
 // Exact title/year reference from AFI's Bud Abbott filmography, checked against
 // the Abbott & Costello Fan Club. No fuzzy actor-name or year guessing.
 const abbottFilms=[["One Night in the Tropics",1940],["Hold That Ghost",1941],["Keep 'Em Flying",1941],["In the Navy",1941],["Buck Privates",1941],["Who Done It?",1942],["Rio Rita",1942],["Pardon My Sarong",1942],["Ride 'Em Cowboy",1942],["It Ain't Hay",1943],["Hit the Ice",1943],["In Society",1944],["Lost in a Harem",1944],["Abbott and Costello in Hollywood",1945],["Here Come the Co-Eds",1945],["The Naughty Nineties",1945],["The Time of Their Lives",1946],["Little Giant",1946],["The Wistful Widow of Wagon Gap",1947],["Buck Privates Come Home",1947],["The Noose Hangs High",1948],["Mexican Hayride",1948],["Abbott and Costello Meet Frankenstein",1948],["Africa Screams",1949],["Abbott and Costello Meet the Killer, Boris Karloff",1949],["Abbott and Costello in the Foreign Legion",1950],["Abbott and Costello Meet the Invisible Man",1951],["Comin' Round the Mountain",1951],["Abbott and Costello Meet Captain Kidd",1952],["Lost in Alaska",1952],["Jack and the Beanstalk",1952],["Abbott and Costello Go to Mars",1953],["Abbott and Costello Meet Dr. Jekyll and Mr. Hyde",1953],["Abbott and Costello Meet the Mummy",1955],["Abbott and Costello Meet the Keystone Kops",1955],["Dance with Me, Henry",1956]];
 const abbottAliases=new Map();
 for(const [title,year] of abbottFilms){
  const n=normalize(title),short=n.replace(/^abbott and costello /,"");
  const aliases=[n,"abbott and costello "+short,"bud abbott and lou costello "+short];
  if(n.startsWith("abbott and costello "))aliases.push("abbott and costello "+short);
  if(n==="abbott and costello meet the keystone kops")aliases.push("abbott and costello meet the keystone cops","meet the keystone cops");
  if(n==="abbott and costello meet the killer boris karloff")aliases.push("abbott and costello meet the killer");
  for(const alias of aliases)abbottAliases.set(alias+":"+year,{title,year});
 }
 function classicMovieIdentity(title,year){
  year=Number(year);if(!Number.isInteger(year))return null;
  const n=normalize(title).replace(/^\d{1,2} /,"").replace(/^abbott and costello (?:collection|complete collection) /,"abbott and costello ");
  return abbottAliases.get(n+":"+year)||null;
 }
 // Explicit episode codes and contextual numeric filenames only. Never
 // assign an episode from directory order or guess from a title's numbers.
 function contextualEpisode(name,relative="",seriesHint=""){
   const stem=String(name||"").split(/[\\/]/).pop().replace(/\.[^.]+$/,"");
   const text=stem.replace(/[._]+/g," ").replace(/[\[\]()]/g," ").trim();
   const dirs=String(relative||"").split(/[\\/]/).slice(0,-1).filter(Boolean);
   const seasonFolder=/^(?:season|series|сезон|s)\s*[-_. ]*0*(\d{1,2})(?:\b|$)/i;
   let folderSeason=null,folderSeries="";
   for(let i=dirs.length-1;i>=0;i--){
     const m=seasonFolder.exec(dirs[i]);if(m){folderSeason=Number(m[1]);folderSeries=dirs[i-1]||"";break;}
   }
   const clean=value=>String(value||"").replace(/[._]+/g," ").replace(/^[\s:–—-]+|[\s:–—-]+$/g,"").trim();
   const hint=clean(seriesHint||folderSeries);
   const safe=(series,season,episode,title)=>{
     series=clean(series);const y=/\s+\(?((?:19|20)\d{2})\)?$/.exec(series);
     if(y)series=series.slice(0,y.index).trim();
     if(series.length<2||!Number.isInteger(season)||!(season>=0&&season<=99||season>=1900&&season<=2099)||!Number.isInteger(episode)||episode<1||episode>999)return null;
     title=clean(title).replace(/(?:^|\s)(?:2160p|1080p|720p|480p|4k|bluray|web[ -]?dl|webrip|x26[45]|h26[45]|hevc|aac|remux)(?:\b.*)?$/i,"").trim();
     return {type:"episode",series,season,episode,year:y?Number(y[1]):null,episodeTitle:title.slice(0,140)};
   };
   const code=/(?:^|[\s:-])(?:s(?:eason)?\s*0*(\d{1,4})[\s:-]*e(?:pisode|p)?\s*0*(\d{1,3})|(\d{1,2})\s*x\s*0*(\d{1,3}))(?=$|[\s:–—-])/i.exec(text);
   if(code){
     const prefix=clean(text.slice(0,code.index));
     if(!prefix&&!hint)return null;
     if(code[3]&&/(?:^|\s)(?:19\d{2}|20\d{2}|2160p|1080p|720p|480p|4k|uhd|bluray|web[ -]?dl|webrip|x26[45]|h26[45])(?=\s|$)/i.test(prefix))return null;
     if(/^in the grey(?:\s|$)/i.test(prefix))return null;
     return safe(prefix||hint,Number(code[1]||code[3]),Number(code[2]||code[4]),text.slice(code.index+code[0].length));
   }
   // Compact codes such as Home Improvement - 101 - Pilot, only with confirmed series context.
   if(hint){
     const compact=/^(.+?)\s*[-:–—]\s*(\d{3,4})\s*[-:–—]\s*(.+)$/.exec(text);
     if(compact&&normalize(compact[1])===normalize(hint)){
       const n=compact[2],season=Number(n.slice(0,-2)),episode=Number(n.slice(-2));
       if(season>=1&&episode>=1&&(folderSeason===null||folderSeason===season))
         return safe(hint,season,episode,compact[3]);
     }
   }
   if(folderSeason===null||!hint)return null;
   let rest=text;
   // A series prefix is optional when the season is explicit in the path.
   const escaped=hint.replace(/[.*+?^$()|[\]\\]/g,"\\ function parseFilename(name,{keepSequence=false}={}){");
   rest=rest.replace(new RegExp("^"+escaped+"[\\s:–—-]+","i"),"");
   const indexed=/^(?:episode|ep|e)?[\s:-]*0*(\d{1,3})(?=$|[\s:–—-])/i.exec(rest);
   if(!indexed)return null;
   return safe(hint,folderSeason,Number(indexed[1]),rest.slice(indexed[0].length));
 }
 function parseFilename(name,{keepSequence=false}={}){
   const known=knownSeriesEpisode(name);if(known)return known;
   const text=cleanTitle(name);
   // A technical tag or release year before an apparent episode code is not a TV identifier.
   const technical=/(?:^|\s)(?:19\d{2}|20\d{2}|2160p|1080p|720p|480p|4k|uhd|bluray|web[ -]?dl|webrip|x26[45]|h26[45])(?=\s|$)/i;
   let tv=/(?:^|[\s-])(?:s(\d{1,4})[\s-]*e(\d{1,3})|(\d{1,2})[\s-]*x[\s-]*(\d{1,3}))(?=$|[\s-])/i.exec(text);
   if(tv&&tv[3]&&technical.test(text.slice(0,tv.index)))tv=null;
   if(/^in the grey(?:\s|$)/i.test(text))tv=null;
   if(tv){
     let series=text.slice(0,tv.index).replace(/[\s:-]+$/,"").trim();
     const yearMatch=/\s+((?:19|20)\d{2})$/.exec(series);
     const year=yearMatch?Number(yearMatch[1]):normalize(series)==="1962 the war in the hills"?2021:null;
     series=series.replace(/\s+(?:19|20)\d{2}$/,"").trim();
     if(normalize(series)==="south park")series="South Park";
     const season=Number(tv[1]||tv[3]),episode=Number(tv[2]||tv[4]);
     // A release filename may already provide the episode name. Use it only
     // as a display fallback, never as a substitute for verified metadata.
     const episodeTitle=text.slice(tv.index+tv[0].length)
       .replace(/^[\s:–—-]+/,"")
       .replace(/(?:^|\s)(?:2160p|1080p|720p|480p|4k|uhd|hdr10?|bluray|blu ray|brrip|dvdrip|web[\s-]?rip|web[\s-]?dl|h26[45]|x26[45]|hevc|av1|aac|ac3|ddp|dts|remux|repack|proper)(?:\b.*)?$/i,"")
       .replace(/[\s:–—-]+$/,"").trim();
     if(series.length>=2&&(season<=99||season>=1900&&season<=2099)&&episode>=1&&episode<=999)
       return {type:"episode",series,season,episode,year,
         ...(episodeTitle?{episodeTitle:episodeTitle.slice(0,140)}:{})};
     return null;
   }
   const contextual=contextualEpisode(name);if(contextual)return contextual;
   const withoutTags=text.replace(/\s+(?:2160p|1080p|720p|480p|4k|uhd|hdr10?|dv|bluray|blu ray|brrip|bdrip|dvdrip|webrip|web dl|web rip|h26[45]|x26[45]|hevc|av1|ddp|dts|aac|ac3)(?:\b.*)?$/i,"").trim();
   // Strip collection labels before identifying the release year.
   // Bond collections sometimes put the year BEFORE the actual movie title.
   const bond=/^(?:007\s+James\s+Bond|James\s+Bond\s+007|James\s+Bond|007)(?:\s*[:\-–—]\s*|\s+)/i;
   const collection=bond.test(withoutTags);
   let canonical=withoutTags.replace(bond,"").trim();
   if(collection)canonical=canonical.replace(/^\d{1,2}\s*[-:]?\s+/,"");
   // A numbered collection filename is not necessarily a numbered movie title.
   // Preserve known numeric title forms and try the unstripped exact identity
   // before the stripped fallback when provider evidence is needed.
   const raw=String(name||"").split(/[\\/]/).pop();
   const sequence=/^\s*(?:\d{1,2}[._]+|\d{1,2}\s*[-:–—]\s*|0\d\s+)(?=\D)/.test(raw);
   const numericTitle=/^(?:12 angry men|12 years a slave|8 mile|8 seconds|9 songs|10 things i hate about you|10 cloverfield lane|13 going on 30|13 hours|16 blocks|17 again|21 jump street|22 jump street|24 hour party people|27 dresses|28 days later|28 weeks later|28 years later|30 days of night|40 days and 40 nights|50 first dates|60 seconds|90 minutes in heaven)(?:\s|$)/i;
   if(!keepSequence&&!collection&&sequence&&!numericTitle.test(canonical))
     canonical=canonical.replace(/^\d{1,2}[\s:–—-]+/,"");
   const classicYear=normalize(canonical).match(/(?:^| )((?:19|20)\d{2})(?: |$)/);if(classicYear){const candidate=normalize(canonical).replace(new RegExp("(?:^| )"+classicYear[1]+"(?: |$)")," ").trim().replace(/\s+/g," ");const known=classicMovieIdentity(candidate,Number(classicYear[1]));if(known)return {type:"movie",...known};}
   const leading=/^((?:19|20)\d{2})\s*[-:–—]?\s+(.+)$/.exec(canonical);
   const trailing=/^(.+)\s+((?:19|20)\d{2})(?:\s|$)/.exec(canonical);
   let title=trailing?trailing[1]:leading?leading[2]:canonical;
   title=title.replace(/^[\s:–—-]+|[\s:–—-]+$/g,"").trim();
   if(title.length<2)return null;
   const year=trailing?Number(trailing[2]):leading?Number(leading[1]):null;
   // Exact known title; repair the legacy missing-word alias only for 1974.
   // Never remove individual words from a movie title as release tags.
   title=title.replace(/\bAbbot{1,2}\s*(?:and|&)\s*Costell?o\b/gi,"Abbott and Costello");
   const normalized=normalize(title);
   if((!year||year===1974)&&normalized==="the man with the golden gun"||
      year===1974&&normalized==="the with the golden gun")
     return {type:"movie",title:"The Man with the Golden Gun",year:1974};
   return {type:"movie",title:title.slice(0,120),year};
 }
 function findExact(query,values,getName){
   const norm=normalize(query);
   const matches=(Array.isArray(values)?values:[]).filter(x=>normalize(getName(x))===norm);
   return matches.length===1?matches[0]:null;
 }
 function findShow(info,values){
   const norm=seriesTitleKey(info.series),requested=seriesTitleParts(info.series).year||Number(info.year)||0;
   const compact=value=>seriesTitleKey(value).replace(/\s+/g,"");
   const entries=(Array.isArray(values)?values:[]).filter(x=>x?.show&&
     typeof x.show.name==="string"&&Number.isSafeInteger(x.show.id));
   const exact=entries.filter(x=>[x.show.name,...(Array.isArray(x.show.akas)?x.show.akas.map(a=>a?.name):[])].some(n=>seriesTitleKey(n)===norm));
   if(["popeye the sailor","popeye"].includes(norm)&&(!info.year||Number(info.year)===1933)){
     const original=entries.find(x=>x.show.id===6496);
     if(original)return original.show;
   }
   // Jellyfin-style robust normalization: "Butt-Head", "Butthead" and
   // "Butt.Head" should be one candidate, not three unrelated TV shows.
   const collapsed=entries.filter(x=>compact(x.show.name)===compact(norm));
   const tail=entries.filter(x=>{
     const name=normalize(x.show.name);
     return norm.length>=11 && (name.endsWith(" "+norm)||norm.endsWith(" "+name));
   });
   const candidate=exact.length?exact:collapsed;
   if(requested){
     const ranked=(exact.length?exact:collapsed).map(x=>({show:x.show,rank:seriesYearRank(requested,String(x.show.premiered||"").slice(0,4),String(x.show.ended||"").slice(0,4))})).filter(x=>x.rank>0);
     const best=Math.max(0,...ranked.map(x=>x.rank)),matches=ranked.filter(x=>x.rank===best);
     return matches.length===1?matches[0].show:null;
   }
   // Owner-requested modern series default for the ambiguous exact title.
   // Respect an explicitly named year above, and never accept a fuzzy match.
   if(norm==="the americans"){
     const modern=exact.find(x=>x.show.id===157&&String(x.show.premiered||"").startsWith("2013"));
     if(modern)return modern.show;
   }
   return candidate.length===1?candidate[0].show:null;
 }
 function allowedImage(url,provider){
   if(typeof url!=="string")return null;
   try{
     const parsed=new URL(url);
     const hosts=provider==="TVmaze"?["static.tvmaze.com","images.tvmaze.com"]:
       provider==="TMDb"?["image.tmdb.org"]:[];
     const cinema=provider==="Cinemeta" &&
       parsed.hostname==="images.metahub.space";
     const apple=provider==="Apple" &&
       /^(?:is\d+-ssl|a\d+|is\d+)\.mzstatic\.com$/.test(parsed.hostname);
     return parsed.protocol==="https:"&&(hosts.includes(parsed.hostname)||apple||cinema)?
       parsed.href:null;
   }catch(_){return null;}
 }
 function allowedCredit(url,provider){
   if(typeof url!=="string")return null;
   try{
     const parsed=new URL(url);
     const hosts=provider==="TVmaze"?["www.tvmaze.com","tvmaze.com"]:
       provider==="TMDb"?["www.themoviedb.org","themoviedb.org"]:
       provider==="Apple"?["itunes.apple.com","tv.apple.com"]:
       provider==="Cinemeta"?["www.imdb.com"]:[];
     return parsed.protocol==="https:"&&hosts.includes(parsed.hostname)?parsed.href:null;
   }catch(_){return null;}
 }
 // Apple movie posters are available without a TMDb token. Its public
 // Search API explicitly supports cross-site JSONP, including file://
 // Chromium applications where ordinary CORS fetch may be restricted.
 let jsonpSerial=0;
 function appleJSONP(url){
   if(typeof document==="undefined"||!document.createElement)return Promise.resolve(null);
   return new Promise(resolve=>{
     const callback="__dkKinehallApple"+(++jsonpSerial);
     const script=document.createElement("script");
     let finished=false;
     const finish=value=>{
       if(finished)return;
       finished=true;
       clearTimeout(timer);
       delete globalThis[callback];
       script.remove();
       resolve(value);
     };
     globalThis[callback]=value=>finish(value);
     script.async=true;
     script.referrerPolicy="no-referrer";
     script.onerror=()=>finish(null);
     const timer=setTimeout(()=>finish(null),9500);
     script.src=url+(url.includes("?")?"&":"?")+"callback="+callback;
     document.head.append(script);
   });
 }
 function applePoster(url){
   const source=allowedImage(url,"Apple");
   if(!source)return null;
   // Apple's URLs are 100px thumbnails by default. Request a poster-sized
   // asset from the same trusted CDN without storing image bytes locally.
   const large=source.replace(/\/100x100(?:bb|-75)(\.(?:jpe?g|png|webp))(?:\?.*)?$/i,
     "/400x600bb$1");
   return allowedImage(large,"Apple");
 }
 function detailText(value,max=4000){
   return typeof value==="string"?value.replace(/\s+/g," ").trim().slice(0,max):"";
 }
 function detailNames(value){
   const list=Array.isArray(value)?value:typeof value==="string"?value.split(","):[];
   return [...new Set(list.map(v=>detailText(v,100)).filter(Boolean))].slice(0,24);
 }
 function exactReleaseDate(value){
   const date=String(value||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return "";
   const n=Date.parse(date+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===date?date:"";
 }
 function movieDetails(row,provider){
   const runtime=provider==="Apple"?Math.round(Number(row.trackTimeMillis)/60000):
     parseInt(String(row.runtime||""),10);
   return {
     description:detailText(row.description||row.longDescription||row.shortDescription),
     genres:detailNames(row.genres||row.genre||row.primaryGenreName),
     cast:detailNames(row.cast||row.actors),
     directors:detailNames(row.director||row.directors||(provider==="Apple"?row.artistName:null)),
     runtime:Number.isFinite(runtime)&&runtime>0&&runtime<1500?runtime:null,
     ...(exactReleaseDate(row.releaseDate||row.release_date||row.released||row.premiered)?{releaseDate:exactReleaseDate(row.releaseDate||row.release_date||row.released||row.premiered)}:{}),
     rating:detailText(row.imdbRating||row.contentAdvisoryRating,40),
     backdrop:allowedImage(row.background,"Cinemeta")||allowedImage(row.background,"TMDb")||null,
     ...(detailText(row.collectionName||row.belongs_to_collection?.name,180)?{collectionName:detailText(row.collectionName||row.belongs_to_collection?.name,180)}:{})
   };
 }
 function pickAppleMovie(info,rows){
   const title=normalize(info.title);
   const candidates=(Array.isArray(rows)?rows:[]).filter(row=>{
     if(!row||row.kind!=="feature-movie"||
        normalize(row.trackName||"")!==title)return false;
     return true;
   });
   if(!candidates.length)return null;
   const year=Number(info.year)||null;
   // No poster for an ambiguous remake: a search match needs to agree
   // with the year when the filename identifies one.
   const dated=year?candidates.filter(row=>
     String(row.releaseDate||"").slice(0,4)===String(year)):[];
   const eligible=year?dated:candidates;
   const chosen=eligible.length===1?eligible[0]:null;
   if(!chosen||!applePoster(chosen.artworkUrl100))return null;
   return {type:"movie",still:applePoster(chosen.artworkUrl100),series:null,
     title:chosen.trackName||info.title,year:Number(String(chosen.releaseDate||"").slice(0,4))||info.year,provider:"Apple",
     details:movieDetails(chosen,"Apple"),
     credit:allowedCredit(chosen.trackViewUrl,"Apple")||"https://itunes.apple.com"};
 }
 function pickCinemetaMovie(info,metas){
   const title=normalize(info.title);
   const matches=(Array.isArray(metas)?metas:[]).filter(row=>
     row&&(!row.type||row.type==="movie")&&normalize(row.name||"")===title);
   const year=Number(info.year)||null;
   const rowYear=row=>String(row.year||row.releaseInfo||row.released||"").match(/(?:18|19|20|21)\d{2}/)?.[0]||"";
   const eligible=year?matches.filter(row=>rowYear(row)===String(year)):matches;
   // A known year must be verified; never pick the first of conflicting IDs.
   const chosen=eligible.length===1?eligible[0]:null;
   if(!chosen)return null;
   const id=/^tt\d{6,11}$/.test(String(chosen.id||""))?chosen.id:null;
   if(!id)return null;
   return {type:"movie",still:allowedImage(chosen.poster,"Cinemeta")||(id?"https://images.metahub.space/poster/medium/"+id+"/img":null),
     imdbId:id,details:movieDetails(chosen,"Cinemeta"),
     series:null,title:chosen.name||info.title,year:Number(rowYear(chosen))||null,provider:"Cinemeta",
     credit:id?"https://www.imdb.com/title/"+id+"/":null};
 }
 function create({fetchJSON=typeof fetch==="function"?fetch.bind(globalThis):null,
                  selectImage=null,token=()=>"",enabled=()=>true,
                  appleSearch=typeof document!=="undefined"?appleJSONP:null,
                  sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
   // Keep recent provider promises, including in-flight lookups. The caps
   // limit memory, not library size or the number of titles users can refresh.
   class RecentCache extends Map{
     constructor(limit){super();this.limit=limit;}
     get(key){if(!super.has(key))return undefined;const value=super.get(key);super.delete(key);super.set(key,value);return value;}
     set(key,value){super.delete(key);super.set(key,value);while(this.size>this.limit)super.delete(this.keys().next().value);return this;}
   }
   const searchTV=new RecentCache(256),episodesTV=new RecentCache(48);
   const searchTM=new RecentCache(256),searchApple=new RecentCache(256),searchCinema=new RecentCache(512),movieDetailCache=new RecentCache(256);
   let appleGate=Promise.resolve(),lastAppleRequest=0;
   const queuedApple = url => {
     const task=appleGate.catch(()=>{}).then(async()=>{
       // The public catalog recommends at most ~20 requests per minute.
       // Visible images are prioritized by the sidebar's observer.
       const remaining=Math.max(0,3150-(Date.now()-lastAppleRequest));
       if(remaining)await sleep(remaining);
       lastAppleRequest=Date.now();
       let result=appleSearch?await appleSearch(url):null;
       if(!result)result=await request(url);
       return result;
     });
     appleGate=task.then(()=>undefined,()=>undefined);
     return task;
   };
   let gate=Promise.resolve(),lastRequest=0;
   // One request at a time and at least 650ms apart: well below TVmaze's
   // documented rate limit. Requests for a series share in-flight promises.
   function request(url,headers={}){
     const task=gate.catch(()=>{}).then(async()=>{
       if(!fetchJSON)return null;
       // Retry temporary network errors and rate limits. Never retry
       // permanent 404 responses or a provider's rejected credentials.
       for(let attempt=0;attempt<3;attempt++){
         const wait=Math.max(0,650-(Date.now()-lastRequest));
         if(wait)await sleep(wait);
         lastRequest=Date.now();
         const opts={method:"GET",mode:"cors",credentials:"omit",headers};
         const controller=typeof AbortController!=="undefined"?new AbortController():null;
         let timer;
         if(controller){
           opts.signal=controller.signal;
           timer=setTimeout(()=>controller.abort(),10000);
         }
         try{
           const response=await fetchJSON(url,opts);
           const status=Number(response?.status)||0;
           if(response?.ok){
             if(typeof response.text==="function"){
               const raw=await response.text();
               return raw.length<=MAX_BODY?JSON.parse(raw):null;
             }
             return typeof response.json==="function"?await response.json():null;
           }
           if(status!==429&&(status<500||status>=600))return null;
         }catch(_){/* Network outage or timeout; try again below. */}
         finally{clearTimeout(timer);}
         if(attempt<2)await sleep(1000*(attempt+1));
       }
       return null;
     });
     gate=task.then(()=>undefined,()=>undefined);
     return task;
   }
   // IMDb-keyed Cinemeta is the primary television provider. TVmaze is
   // retained only for legacy numbering schemes or absent exact records.
   const cinemaShowSearch=new RecentCache(256),cinemaShowDetails=new RecentCache(48);
   const cinemaYear=m=>Number(String(m?.year||m?.releaseInfo||m?.released||"").match(/(?:19|20)\d{2}/)?.[0])||0;
   const cinemaArt=value=>allowedImage(value,"Cinemeta")||allowedImage(value,"TMDb");
   const cinemaId=m=>/^tt\d{6,11}$/.test(m?.imdb_id||m?.id||"")?(m.imdb_id||m.id):"";
   const cleanQuery=value=>seriesTitleKey(value);
   async function cinemaSearch(title){
     const q=cleanQuery(title);if(!q)return [];
     if(!cinemaShowSearch.has(q))cinemaShowSearch.set(q,request(CINEMETA+"/catalog/series/top/search="+encodeURIComponent(q)+".json"));
     const data=await cinemaShowSearch.get(q);
     if(!Array.isArray(data?.metas)){cinemaShowSearch.delete(q);return [];}
     return data.metas.filter(m=>cinemaId(m)&&(!m.type||m.type==="series"));
   }
   async function cinemaDetails(id){
     if(!/^tt\d{6,11}$/.test(id||""))return null;
     if(!cinemaShowDetails.has(id))cinemaShowDetails.set(id,request(CINEMETA+"/meta/series/"+id+".json").then(b=>cinemaId(b?.meta)===id?b.meta:null));
     const meta=await cinemaShowDetails.get(id);if(!meta)cinemaShowDetails.delete(id);return meta;
   }
   const tvAliasCache=new RecentCache(256);
   async function tvShowByTitle(info){
     const parts=seriesTitleParts(info.series),known=knownSeriesIdentity(info.series,info.year),query=known?.title||parts.title,year=known?.year||parts.year||info.year;
     const evidence=Array.isArray(info.evidence)?info.evidence:[];
     const identity={series:query,year},key=seriesTitleKey(query)+":"+String(year||"")+":"+JSON.stringify(evidence);
     if(tvAliasCache.has(key))return tvAliasCache.get(key);
     const task=(async()=>{
       if(known?.tvmaze){
         const direct=await request(TV+"/shows/"+known.tvmaze);
         if(direct?.id===known.tvmaze&&seriesTitleKey(direct.name)===seriesTitleKey(query)&&Number(String(direct.premiered||"").slice(0,4))===known.year)return direct;
       }
       const words=normalize(query).split(" "),queries=[query,query.replace(/^(?:the|a|an)\s+/i,"")];
       if(words.length>=3&&words[1].endsWith("s"))queries.push(words[0]+" "+words[1].slice(0,-1)+" "+words.slice(2).join(" "),words.slice(2).join(" "));
       const entries=new Map();
       for(const q of new Set(queries.filter(Boolean))){
         const list=await request(TV+"/search/shows?q="+encodeURIComponent(q));
         for(const item of Array.isArray(list)?list:[])if(Number.isSafeInteger(item?.show?.id))entries.set(item.show.id,item);
         const match=findShow(identity,[...entries.values()]);if(match)return match;
       }
       const candidates=[...entries.values()].filter(x=>!year||seriesYearRank(year,String(x.show.premiered||"").slice(0,4),String(x.show.ended||"").slice(0,4))>0);
       const enriched=[];
       for(const item of candidates){
         const akas=await request(TV+"/shows/"+item.show.id+"/akas");
         enriched.push({show:{...item.show,akas:Array.isArray(akas)?akas:[]}});
       }
       const matched=findShow(identity,enriched);if(matched)return matched;
       if(!evidence.length)return null;
       const possible=enriched.filter(x=>[x.show.name,...x.show.akas.map(a=>a.name)].some(n=>seriesTitleKey(n)===seriesTitleKey(query)));
       const scored=[];
       for(const {show} of possible){
        const episodes=await request(TV+"/shows/"+show.id+"/episodes");
        if(!Array.isArray(episodes))continue;
        let hits=0,conflicts=0;
        for(const local of evidence){
         const row=episodes.find(e=>Number(e.season)===Number(local.season)&&Number(e.number)===Number(local.episode));
         if(!row)continue;
         const expected=normalize(local.title),actual=normalize(row.name);
         if(expected&&expected===actual)hits++;else if(expected&&actual)conflicts++;
        }
        if(hits&&conflicts===0)scored.push({show,hits});
       }
       scored.sort((a,b)=>b.hits-a.hits);
       return scored.length&&(!scored[1]||scored[0].hits>scored[1].hits)?scored[0].show:null;
     })();
     tvAliasCache.set(key,task);const match=await task;if(!match)tvAliasCache.delete(key);return match;
   }
   async function cinemaShow(info){
     const parts=seriesTitleParts(info.series),known=knownSeriesIdentity(info.series,info.year),q=seriesTitleKey(known?.title||parts.title),year=known?.year||parts.year||Number(info.year)||0;
     if(!q)return null;
     const explicit=String(info.imdbId||known?.imdb||"");
     if(/^tt\d{6,11}$/.test(explicit)){const direct=await cinemaDetails(explicit);if(direct)return direct;if(!known||explicit!==known.imdb)return null;}
     // Verified IMDb identity for the reported punctuation-sensitive title.
     if(q==="dexter resurrection"&&(!year||year===2025)){
       const m=await cinemaDetails("tt33043892");if(m&&normalize(m.name)===q&&(!cinemaYear(m)||cinemaYear(m)===2025))return m;
     }
     const results=await cinemaSearch(known?.title||parts.title),matches=results.filter(m=>seriesTitleKey(m.name)===q&&(!year||cinemaYear(m)===year));
     const unique=[...new Map(matches.map(m=>[cinemaId(m),m])).values()];
     if(unique.length!==1)return null;
     const m=unique[0],full=await cinemaDetails(cinemaId(m));
     return full&&seriesTitleKey(full.name)===q&&(!year||!cinemaYear(full)||cinemaYear(full)===year)?full:m;
   }
   function cinemaSeriesRecord(m){
     const id=cinemaId(m);if(!id)return null;
     const art=cinemaArt(m.poster)||"https://images.metahub.space/poster/medium/"+id+"/img";
     return {title:m.name,year:cinemaYear(m)||null,provider:"Cinemeta",providerIds:{Imdb:id},seriesUrl:art,url:art,details:movieDetails(m,"Cinemeta"),credit:"https://www.imdb.com/title/"+id+"/"};
   }
   function cinemaEpisodeRows(m){
     return (Array.isArray(m?.videos)?m.videos:[]).map(e=>({...e,number:Number(e.episode??e.number),season:Number(e.season),name:String(e.title||e.name||"").trim()})).filter(e=>Number.isInteger(e.season)&&e.season>=0&&Number.isInteger(e.number)&&e.number>0&&e.name&&!/^(?:episode\s*\d+|tba|tbd|untitled)$/i.test(e.name));
   }
   async function cinemaEpisode(info){
     if(["popeye the sailor","popeye"].includes(normalize(info.series)))return null;
     const m=await cinemaShow(info);if(!m)return null;
     const matches=cinemaEpisodeRows(m).filter(e=>e.season===Number(info.season)&&e.number===Number(info.episode));
     if(matches.length!==1)return null;
     const e=matches[0],record=cinemaSeriesRecord(m);
     return {title:e.name,show:m.name,year:record.year,still:cinemaArt(e.thumbnail),series:record.seriesUrl,provider:"Cinemeta",credit:record.credit,details:{description:String(e.overview||e.description||""),runtime:e.runtime||null,...(exactReleaseDate(e.released||e.airdate)?{releaseDate:exactReleaseDate(e.released||e.airdate)}:{})}};
   }
   async function preferredEpisode(info){return info.tvmazeId&&!info.imdbId?await tvEpisode(info)||await cinemaEpisode(info):await cinemaEpisode(info)||await tvEpisode(info);}
   const seriesCache=new RecentCache(256);
   function seriesRecord(show){if(!show||!Number.isSafeInteger(show.id))return null;const art=allowedImage(show.image?.medium||show.image?.original,"TVmaze"),year=Number(String(show.premiered||"").slice(0,4))||null;return {title:show.name,year,provider:"TVmaze",providerIds:{Tvmaze:String(show.id),...(/^tt\d{6,11}$/.test(String(show.externals?.imdb||""))?{Imdb:show.externals.imdb}:{})},seriesUrl:art,url:art,details:{description:String(show.summary||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim(),genres:show.genres||[],rating:show.rating?.average||null},credit:allowedCredit(show.url,"TVmaze")||"https://www.tvmaze.com"};}
   async function searchSeries(title,year){
     if(!enabled()||!String(title||"").trim())return [];
     const parts=seriesTitleParts(title),known=knownSeriesIdentity(title,year),q=known?.title||parts.title,y=known?.year||parts.year||Number(year)||0;
     const direct=/^tt\d{6,11}$/i.test(q)?await cinemaDetails(q.toLowerCase()):known?.imdb?await cinemaDetails(known.imdb):null;
     const cinema=(direct?[direct]:await cinemaSearch(q)).map(cinemaSeriesRecord).filter(Boolean);
     const alternate=await tvShowByTitle({series:q,year:y});
     const directTV=known?.tvmaze?await request(TV+"/shows/"+known.tvmaze):null;
     const list=directTV?.id===known?.tvmaze&&directTV?.id?[{show:directTV}]:await request(TV+"/search/shows?q="+encodeURIComponent(q));
     const tvList=[...new Map([...(alternate?[{show:alternate}]:[]),...(Array.isArray(list)?list:[])].filter(x=>x?.show?.id).map(x=>[x.show.id,x])).values()];
     const tv=tvList.map(x=>({record:seriesRecord(x.show),end:Number(String(x.show?.ended||"").slice(0,4))||0})).filter(x=>x.record);
     const candidates=[...cinema.map(record=>({record,end:record.year})),...tv];
     const exact=candidates.filter(x=>seriesTitleKey(x.record.title)===seriesTitleKey(q)||String(x.record.providerIds?.Tvmaze)===String(alternate?.id||""));
     const ranked=(exact.length?exact:candidates).map(x=>({...x,rank:seriesYearRank(y,x.record.year,x.end)}));
     const dated=ranked.filter(x=>x.rank>0);
     return (dated.length?dated:ranked).sort((a,b)=>b.rank-a.rank).map(x=>x.record).slice(0,20);
   }
   // Exact, verified identities for short/numeric titles and filename aliases.
   const knownSeries=(title,year)=>{
     const identity=knownSeriesIdentity(title,year);if(identity)return identity;
     const q=seriesTitleKey(title),y=Number(year)||0;
     if(q==="24"&&(!y||y===2001))return {tvmaze:167,imdb:"tt0285331",title:"24",year:2001};
     if(["3 wives one husband","three wives one husband"].includes(q)&&(!y||y===2017))return {tvmaze:26050,title:"Three Wives, One Husband",year:2017};
     return null;
   };
   async function series(title,{id,imdbId,year,provider,evidence=[]}={}){
     if(!enabled()||!title)return null;
     const parts=seriesTitleParts(title);title=parts.title;year=parts.year||year;
     const known=!id&&!imdbId?knownSeries(title,year):null;
     const key=normalize(title)+":"+(imdbId||id||year||"")+":"+(provider||"auto")+":"+JSON.stringify(evidence);
     if(seriesCache.has(key))return seriesCache.get(key);
     const task=(async()=>{
       if(!year&&!id&&!imdbId&&evidence.length){const identified=await tvShowByTitle({series:title,year,evidence});if(identified)return seriesRecord(identified);}
       if(provider!=="TVmaze"){
         const m=await cinemaShow({series:known?.title||title,year:known?.year||year,imdbId:imdbId||known?.imdb});
         if(m){const record=cinemaSeriesRecord(m);if(record?.seriesUrl)return record;}
       }
       const direct=id||known?.tvmaze;
       if(direct&&/^\d+$/.test(String(direct))){
         const show=await request(TV+"/shows/"+direct);
         if(show&&String(show.id)===String(direct)&&(!known||seriesTitleKey(show.name)===seriesTitleKey(known.title)&&Number(String(show.premiered||"").slice(0,4))===known.year))return seriesRecord(show);
       }
       let show=await tvShowByTitle({series:known?.title||title,year:known?.year||year,evidence});
       if(id&&String(show?.id)!==String(id))return null;
       if(!show&&!id&&normalize(title)==="alf"&&!year)show=await tvShowByTitle({series:title,year:1986});
       return seriesRecord(show);
     })();
     seriesCache.set(key,task);const result=await task;if(!result)seriesCache.delete(key);return result;
   }
   async function tvEpisode(info){
     const parts=seriesTitleParts(info.series),known=knownSeriesIdentity(info.series,info.year);
     info={...info,series:known?.title||parts.title,year:known?.year||parts.year||info.year};
     const key=seriesTitleKey(info.series)+":"+(info.year||"")+":"+String(info.tvmazeId||"")+":"+JSON.stringify(info.evidence||[]);
     if(!searchTV.has(key)){
       searchTV.set(key,(async()=>{
         if(/^\d+$/.test(String(info.tvmazeId||""))){const direct=await request(TV+"/shows/"+info.tvmazeId);if(String(direct?.id)===String(info.tvmazeId))return direct;}
         return tvShowByTitle({...info,series:["popeye the sailor","popeye"].includes(normalize(info.series))?"Popeye":info.series});
       })());
     }
     let show=await searchTV.get(key);if(!show)searchTV.delete(key);
     // A compact alternate query helps with dot-separated and unhyphenated
     // filenames, without accepting an ambiguous result.
     if(!show){
       const compact=info.series
         .replace(/\bbutt[\s-]*head\b/ig,"Butt-Head")
         .replace(/\bjudges\b/ig,"Judge's");
       if(compact!==info.series){
         const alt=await request(TV+"/search/shows?q="+encodeURIComponent(compact));
         show=findShow(info,alt);
       }
     }
     if(!show||!Number.isSafeInteger(show.id)||show.id<=0)return null;
     if(!episodesTV.has(show.id))
       episodesTV.set(show.id,request(TV+"/shows/"+show.id+"/episodes"));
     const episodes=await episodesTV.get(show.id);if(!Array.isArray(episodes))episodesTV.delete(show.id);
     const rows=Array.isArray(episodes)?episodes:[];
     let episode=rows.find(x=>x&&x.season===info.season&&x.number===info.episode);
     if(show.id===6496){
       const title=normalize(info.episodeTitle),season=info.season>=1&&info.season<=26?1932+info.season:info.season;
       const matches=title?rows.filter(x=>normalize(x.name)===title):[];
       const numbered=rows.find(x=>x.season===season&&x.number===info.episode);
       episode=matches.length===1?matches[0]:numbered&&(!title||normalize(numbered.name)===title)?numbered:null;
     }
     // The show's own art is a safe fallback if an episode still is absent
     // or an episode list cannot be retrieved. Never fabricate an image.
     const series=allowedImage(show.image?.medium||show.image?.original,"TVmaze");
     if(!episode&&!series)return null;
     const still=allowedImage(episode?.image?.medium||episode?.image?.original,"TVmaze");
     return {still,series,title:episode?.name||"",show:show.name||"",details:episode?{description:String(episode.summary||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim(),runtime:episode.runtime||null,...(exactReleaseDate(episode.airdate)?{releaseDate:exactReleaseDate(episode.airdate)}:{})}:null,
       provider:"TVmaze",credit:allowedCredit(episode?.url||show.url,"TVmaze")||
         "https://www.tvmaze.com"};
   }
   function tmdbImage(path,size){
     if(typeof path!=="string"||!/^\/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp)$/i.test(path))
       return null;
     return allowedImage("https://image.tmdb.org/t/p/"+size+path,"TMDb");
   }
   async function tmdbSearch(kind,title,year){
     const secret=String(token()||"").trim();
     if(!secret||secret.length<20||secret.length>1500)return null;
     const searchKey=kind+":"+normalize(title)+":"+(year||"")+":"+secret;
     if(!searchTM.has(searchKey)){
       const url=new URL(TM+"/search/"+kind);
       url.searchParams.set("query",title);
       url.searchParams.set("include_adult","false");
       if(year)url.searchParams.set(kind==="movie"?"year":"first_air_date_year",year);
       searchTM.set(searchKey,request(url.href,{Authorization:"Bearer "+secret})
         .then(data=>findExact(title,data?.results,x=>x?.name||x?.title)));
     }
     return searchTM.get(searchKey);
   }
   async function tmdbEpisode(info){
     const found=await tmdbSearch("tv",info.series,null);
     if(!found||!Number.isSafeInteger(found.id)||found.id<=0)return null;
     const secret=String(token()||"").trim();
     const ep=await request(TM+"/tv/"+found.id+"/season/"+info.season+
       "/episode/"+info.episode,{Authorization:"Bearer "+secret});
     if(!ep)return null;
     return {still:tmdbImage(ep.still_path,"w300"),
       series:tmdbImage(found.backdrop_path,"w300")||tmdbImage(found.poster_path,"w185"),
       title:ep.name||"",show:found.name||"",provider:"TMDb",details:{...(exactReleaseDate(ep.air_date)?{releaseDate:exactReleaseDate(ep.air_date)}:{})},
       credit:"https://www.themoviedb.org/tv/"+found.id+
         "/season/"+info.season+"/episode/"+info.episode};
   }
   async function cinemetaMovie(info){
     const key=normalize(info.title)+":"+(info.year||"");
     if(!searchCinema.has(key)){
       const archive=archiveFilms[key];if(archive){const id=archive.imdbId;searchCinema.set(key,Promise.resolve({...archive,type:"movie",provider:"Cinemeta",series:null,still:"https://images.metahub.space/poster/medium/"+id+"/img",credit:"https://www.imdb.com/title/"+id+"/"}));return searchCinema.get(key);}
       // Verified exact identity for the reported ambiguous Bond remake.
       if(key==="casino royale:2006"){
         searchCinema.set(key,Promise.resolve({type:"movie",title:"Casino Royale",year:2006,imdbId:"tt0381061",provider:"Cinemeta",series:null,still:"https://images.metahub.space/poster/medium/tt0381061/img",credit:"https://www.imdb.com/title/tt0381061/"}));
         return searchCinema.get(key);
       }
       // Verified IMDb identity prevents a failed fuzzy title search for this film.
       if(key==="the man with the golden gun:1974"){
         searchCinema.set(key,Promise.resolve({type:"movie",title:"The Man with the Golden Gun",year:1974,imdbId:"tt0071807",provider:"Cinemeta",series:null,still:"https://images.metahub.space/poster/medium/tt0071807/img",credit:"https://www.imdb.com/title/tt0071807/"}));
         return searchCinema.get(key);
       }
       const exactBondIds={"a minecraft movie:2025":"tt3566834","octopussy:1983":"tt0086034","quantum of solace:2008":"tt0830515","skyfall:2012":"tt1074638","spectre:2015":"tt2379713"};
       if(exactBondIds[key]){
         const id=exactBondIds[key];
         searchCinema.set(key,Promise.resolve({type:"movie",title:info.title,year:info.year,imdbId:id,provider:"Cinemeta",series:null,still:"https://images.metahub.space/poster/medium/"+id+"/img",credit:"https://www.imdb.com/title/"+id+"/"}));
         return searchCinema.get(key);
       }
       const url=CINEMETA+"/catalog/movie/top/search="+
         encodeURIComponent(info.title)+".json";
       searchCinema.set(key,(async()=>{
         const data=await request(url);
         const direct=pickCinemetaMovie(info,data?.metas);if(direct)return direct;
         const cleaned=normalize(info.title);if(!cleaned||cleaned===info.title)return null;
         const alternate=await request(CINEMETA+"/catalog/movie/top/search="+encodeURIComponent(cleaned)+".json");
         return pickCinemetaMovie(info,alternate?.metas);
       })());
     }
     const result=await searchCinema.get(key);
     if(!result)searchCinema.delete(key);
     return result;
   }
   async function enrichMovie(data){
     if(!data?.imdbId)return data;
     const id=data.imdbId;
     if(!movieDetailCache.has(id)){
       movieDetailCache.set(id,request(CINEMETA+"/meta/movie/"+id+".json")
         .then(body=>body?.meta?.id===id?body.meta:null));
     }
     const meta=await movieDetailCache.get(id);
     if(!meta){movieDetailCache.delete(id);return data;}
     const extra=movieDetails(meta,"Cinemeta");
     const merged={...data.details};
     for(const [key,value] of Object.entries(extra)){
       if(Array.isArray(value)?value.length:value)merged[key]=value;
     }
     return {...data,details:{...merged,imdbId:id},still:allowedImage(meta.poster,"Cinemeta")||data.still};
   }
   async function appleMovie(info){
     const key=normalize(info.title)+":"+(info.year||"");
     if(!searchApple.has(key)){
       const params=new URLSearchParams({
         term:info.title,country:"US",media:"movie",entity:"movie",
         attribute:"movieTerm",limit:"25"
       });
       const url=APPLE+"?"+params.toString();
       searchApple.set(key,queuedApple(url)
         .then(data=>pickAppleMovie(info,data?.results)));
     }
     const result=await searchApple.get(key);
     if(!result)searchApple.delete(key);
     return result;
   }
   async function tmdbMovie(info){
     const found=await tmdbSearch("movie",info.title,info.year);
     if(!found)return null;
     if(info.year&&typeof found.release_date==="string"&&
        !found.release_date.startsWith(String(info.year)))return null;
     // Prefer a movie poster over a landscape backdrop.
     const art=tmdbImage(found.poster_path,"w342")||tmdbImage(found.backdrop_path,"w300");
     if(!art)return null;
     const secret=String(token()||"").trim();
     const full=Number.isSafeInteger(found.id)?await request(TM+"/movie/"+found.id,{Authorization:"Bearer "+secret}):null;
     const collectionName=detailText(full?.belongs_to_collection?.name,180);
     const collectionPoster=tmdbImage(full?.belongs_to_collection?.poster_path,"w342");
     const details=full?{...movieDetails(full,"TMDb"),...(collectionName?{collectionName}:{}),...(collectionName&&collectionPoster?{collectionPoster}:{})}:undefined;
     return {type:"movie",still:art,series:null,title:found.title||info.title,year:Number(String(found.release_date||"").slice(0,4))||info.year,
       provider:"TMDb",credit:"https://www.themoviedb.org/movie/"+found.id,details};
   }
   function choose(data){
     if(!data)return null;
     // Jellyfin-style image priority is implemented by the source adaptation.
     // Thumb = episode still, SeriesThumb = show fallback artwork.
     const item=data.type==="movie"?
       {Type:"Movie",ImageTags:{Primary:data.still}}:
       {Type:"Episode",ImageTags:{Thumb:data.still},
         SeriesThumbImageTag:data.series};
     const picked=selectImage?selectImage(item,{preferThumb:true}):
       data.still?{url:data.still,kind:"Thumb"}:
       data.series?{url:data.series,kind:"Thumb"}:null;
     return picked?{url:picked.url,kind:picked.kind,provider:data.provider,
       credit:data.credit,title:data.title,year:data.year||null,details:data.details,
       seriesUrl:data.series||null,
       fallbackUrl:data.series&&data.series!==picked.url?data.series:null}:null;
   }
   async function find(filename,options={}){
     if(!enabled())return null;
     const info=parseFilename(filename);
     if(!info)return null;
     if(info.type==="movie"){
       const original=parseFilename(filename,{keepSequence:true});
       // Exact original titles take precedence over a guessed sequence prefix.
       const numberedBond=new Set(["octopussy:1983","quantum of solace:2008","skyfall:2012","spectre:2015"]);
       const candidates=original?.type==="movie"&&normalize(original.title)!==normalize(info.title)?(numberedBond.has(normalize(info.title)+":"+info.year)?[info,original]:[original,info]):[info];
       for(const candidate of candidates){
         const result=await findMovie(candidate,options);
         if(result)return result;
       }
       return null;
     }
     Object.assign(info,{tvmazeId:options.tvmazeId||"",imdbId:options.imdbId||"",evidence:options.evidence||[]});
     if(options.year)info.year=options.year;
     const excluded=new Set(options.excludeProviders||[]);
     const tv=excluded.has("Cinemeta")?(excluded.has("TVmaze")?null:await tvEpisode(info)):excluded.has("TVmaze")?await cinemaEpisode(info):await preferredEpisode(info);
     if(tv?.still||tv?.series&&["popeye the sailor","popeye"].includes(normalize(info.series)))return choose({...tv,type:"episode"});
     if(token()){
       const tm=await tmdbEpisode(info);
       if(tm?.still)return choose({...tm,type:"episode"});
       if(tv?.series)return choose({...tv,type:"episode"});
       return choose(tm?{...tm,type:"episode"}:null);
     }
     return choose(tv?{...tv,type:"episode"}:null);
   }
   async function findMovie(info,options){
       // Broken images can fall back to a different trusted provider.
       const excluded=new Set(Array.isArray(options.excludeProviders)?
         options.excludeProviders:[]);
       if(!excluded.has("TMDb")&&token()){
         const tm=choose(await tmdbMovie(info));
         if(tm)return tm;
       }
       let metadataOnly=null;
       if(!excluded.has("Cinemeta")){
         let data=await cinemetaMovie(info);
         if(options.details&&data)data=await enrichMovie(data);
         const cinema=choose(data);
         if(cinema)return cinema;
         if(options.details&&data)metadataOnly={title:data.title,year:data.year,provider:data.provider,credit:data.credit,details:data.details,url:null};
       }
       if(!excluded.has("Apple")){const apple=choose(await appleMovie(info));if(apple)return apple;}
       const key=normalize(info.title)+":"+info.year,poster=archivePosters[key],archive=archiveFilms[key];
       if(!excluded.has("Archive artwork")&&poster&&archive)return {title:archive.title,year:archive.year,details:archive.details,provider:"Archive artwork",credit:poster.credit,url:poster.url};
       return metadataOnly;
   }
   // Exact numbered episode verification is independent of artwork and uses
   // the resolved show edition rather than a raw release filename.
   async function verifyEpisode(info){
     if(!enabled()||!info?.series||!Number.isInteger(Number(info.season))||Number(info.season)<0||!Number.isInteger(Number(info.episode))||Number(info.episode)<1)return null;
     const lookup={type:"episode",series:info.series,year:info.year||null,season:Number(info.season),episode:Number(info.episode),episodeTitle:info.episodeTitle||"",imdbId:info.imdbId||"",tvmazeId:info.tvmazeId||"",evidence:info.evidence||[]};
     const tv=await preferredEpisode(lookup);
     if(tv?.title)return {kind:"tv",title:lookup.series,series:lookup.series,year:lookup.year,season:lookup.season,episode:lookup.episode,episodeTitle:tv.title,episodeDetails:tv.details,provider:tv.provider};
     return null;
   }
   // Episode names can resolve even when artwork is unavailable.
   async function episodeTitle(filename){
     const info=parseFilename(filename);
     if(info?.type!=="episode")return null;
     const tv=await preferredEpisode(info);
     if(typeof tv?.title==="string"&&tv.title.trim())return tv.title.trim();
     if(token()){
       const tm=await tmdbEpisode(info);
       if(typeof tm?.title==="string"&&tm.title.trim())return tm.title.trim();
     }
     return null;
   }
   // Compare independent movie and television identities. Do not infer an
   // episode number from the folder or from a matching series title alone.
   async function classifyMedia(filename,{seriesHint="",episodeOnly=false,episodeTitle="",seasonHint=null,seriesYear=null}={}){
     if(!enabled())return null;
     const info=parseFilename(filename);
     if(!info)return null;
     if(info.type==="episode"){
       const tv=await preferredEpisode(info);
       return tv?.title?{kind:"tv",title:info.series,series:info.series,season:info.season,episode:info.episode,episodeTitle:tv.title,year:info.year,provider:tv.provider}:null;
     }
     // Existing TV records with title-only names use an independent TV
     // lookup; movie-provider outages must not prevent episode repair.
     if(episodeOnly&&seriesHint){
       const cm=await cinemaShow({series:seriesHint,year:seriesYear});
       if(cm){const sn=normalize(seriesHint),strip=v=>{const n=normalize(v);return n.startsWith(sn+" ")?n.slice(sn.length+1):n;};const names=new Set([strip(info.title),strip(episodeTitle)].filter(n=>n&&n!==sn));const hits=cinemaEpisodeRows(cm).filter(e=>names.has(normalize(e.name))&&(seasonHint===null||e.season===seasonHint));if(hits.length===1){const e=hits[0];return {kind:"tv",title:cm.name,series:cm.name,year:cinemaYear(cm)||null,season:e.season,episode:e.number,episodeTitle:e.name,provider:"Cinemeta"};}if(hits.length>1)return {ambiguous:true};}
       const show=findShow({series:seriesHint,year:seriesYear||null},await request(TV+"/search/shows?q="+encodeURIComponent(seriesHint)));
       if(!show)return null;
       const episodes=await request(TV+"/shows/"+show.id+"/episodes?specials=1");
       if(!Array.isArray(episodes))return null;
       const sn=normalize(seriesHint);
       const strip=value=>{const n=normalize(value);return n.startsWith(sn+" ")?n.slice(sn.length+1):n;};
       const names=new Set([strip(info.title),strip(episodeTitle)].filter(n=>n&&n!==sn));
       const hits=episodes.filter(x=>x&&names.has(normalize(x.name))&&Number.isInteger(x.season)&&x.season>=0&&Number.isInteger(x.number)&&x.number>=1&&x.number<=999&&(seasonHint===null||x.season===seasonHint));
       if(hits.length!==1)return hits.length>1?{ambiguous:true}:null;
       const ep=hits[0];return {kind:"tv",title:show.name,series:show.name,season:ep.season,episode:ep.number,episodeTitle:ep.name,year:Number(String(show.premiered||"").slice(0,4))||null,provider:"TVmaze"};
     }
     const query=info.title, norm=normalize(query);
     const archive=archiveFilms[norm+":"+info.year];if(archive)return {kind:"movie",title:archive.title,year:archive.year,series:null,season:null,episode:null,episodeTitle:"",provider:"Cinemeta",exactArchive:true};
     if(["popeye the sailor","popeye"].includes(normalize(seriesHint))){
       const clean=query.replace(/^v\d+\s*d\d+\s*[-: ]*/i,"");
       const show=findShow({series:"Popeye",year:1933},await request(TV+"/search/shows?q=Popeye"));
       if(show?.id===6496){
         if(!episodesTV.has(show.id))episodesTV.set(show.id,request(TV+"/shows/"+show.id+"/episodes"));
         const list=await episodesTV.get(show.id);
         const matches=(Array.isArray(list)?list:[]).filter(x=>normalize(x.name)===normalize(clean)&&x.season>=1933&&Number.isInteger(x.number));
         if(matches.length===1){const ep=matches[0];return {kind:"tv",title:seriesHint,series:seriesHint,season:ep.season-1932,episode:ep.number,episodeTitle:ep.name,year:null,provider:"TVmaze"};}
       }
     }
     const exactYear=value=>!info.year||Number(String(value||"").slice(0,4))===info.year;
     const [movies,shows,titleShows]=await Promise.all([
       request(CINEMETA+"/catalog/movie/top/search="+encodeURIComponent(query)+".json"),
       request(TV+"/search/shows?q="+encodeURIComponent(seriesHint||query)),
       seriesHint&&normalize(seriesHint)!==norm?request(TV+"/search/shows?q="+encodeURIComponent(query)):Promise.resolve(null)
     ]);
     // Failed requests are unknown evidence, not negative search results.
     if(!Array.isArray(movies?.metas)||!Array.isArray(shows)||seriesHint&&normalize(seriesHint)!==norm&&!Array.isArray(titleShows))return null;
     const candidates=movies.metas.filter(x=>x&&x.type==="movie"&&/^tt\d{6,11}$/.test(x.id||"")&&normalize(x.name)===norm&&exactYear(x.year||x.releaseInfo||x.released));
     const movie=candidates.length===1?candidates[0]:null;
     const exactShows=(titleShows||shows).filter(x=>x?.show&&normalize(x.show.name)===norm&&exactYear(x.show.premiered));
     let episode=null;
     if(seriesHint&&normalize(seriesHint)!==norm){
       const matching=shows.filter(x=>x?.show&&normalize(x.show.name)===normalize(seriesHint)&&Number.isSafeInteger(x.show.id));
       if(matching.length===1){
         const show=matching[0].show;
         const episodes=await request(TV+"/shows/"+show.id+"/episodes?specials=1");
         if(!Array.isArray(episodes))return null;
         const short=norm.startsWith(normalize(seriesHint)+" ")?norm.slice(normalize(seriesHint).length+1):norm;
         const hits=episodes.filter(x=>x&&normalize(x.name)===short&&Number.isInteger(x.season)&&x.season>=0&&x.season<=99&&Number.isInteger(x.number)&&x.number>=1&&x.number<=999&&exactYear(x.airdate));
         if(hits.length>1)return {ambiguous:true};
         if(hits.length===1)episode={kind:"tv",title:show.name,series:show.name,season:hits[0].season,episode:hits[0].number,episodeTitle:hits[0].name,year:Number(String(show.premiered||"").slice(0,4))||null,provider:"TVmaze"};
       }
     }
     if(candidates.length>1||exactShows.length||movie&&episode)return {ambiguous:true};
     if(episode)return episode;
     if(!movie)return null;
     return {kind:"movie",title:movie.name,year:Number(String(movie.year||movie.releaseInfo||movie.released||"").slice(0,4))||info.year,series:null,season:null,episode:null,episodeTitle:"",provider:"Cinemeta"};
   }
   function clear(){
     seriesCache.clear();tvAliasCache.clear();cinemaShowSearch.clear();cinemaShowDetails.clear();searchTV.clear();episodesTV.clear();searchTM.clear();searchApple.clear();searchCinema.clear();movieDetailCache.clear();
   }
   async function season(title,{year,season,tvmazeId,evidence=[]}={}){
     if(!enabled()||!Number.isInteger(Number(season)))return null;
     let show=null;if(/^\d+$/.test(String(tvmazeId||"")))show=await request(TV+"/shows/"+tvmazeId);if(!show)show=await tvShowByTitle({series:title,year,evidence});if(!show)return null;
     const rows=await request(TV+"/shows/"+show.id+"/seasons");
     const match=(Array.isArray(rows)?rows:[]).find(x=>Number(x.number)===Number(season));if(!match)return null;
     const art=allowedImage(match.image?.original||match.image?.medium,"TVmaze");
     return {title:match.name||"Season "+season,year:Number(String(match.premiereDate||"").slice(0,4))||null,provider:"TVmaze",providerIds:{Tvmaze:String(show.id)},url:art,details:{description:String(match.summary||"").replace(/<[^>]*>/g," ").trim(),releaseDate:match.premiereDate||""}};
   }
   return {find,series,season,searchSeries,episodeTitle,verifyEpisode,classifyMedia,clear};
 }

 // One catalogue-aware TV identity for Library, playback and metadata lookup.
 // Undated episodes may join the sole evidenced edition; conflicting editions
 // remain separate. Never strip spin-off words or invent a release year.
 // Search whole normalised words, not substrings inside other words.
 function matchesSearch(value,query){
   const q=normalize(query);return !q||(" "+normalize(value)+" ").includes(" "+q+" ");
 }
 // Explicit season-folder evidence can disambiguate a shortened episode
 // filename (e.g. "Dexter.S01E01" inside "Dexter - New Blood/Season 1").
 // Do not infer series from unrelated directories, release packs or providers.
 function folderSeriesEvidence(name,relative,parsed=null){
   const dirs=String(relative||"").split(/[\\/]/).slice(0,-1);
   const seasonPattern=/^(?:season|series|сезон|s)[ ._-]*0*(\d{1,2})(?:\b|$)/i;
   let at=-1;for(let i=dirs.length-1;i>0;i--)if(seasonPattern.test(dirs[i])){at=i;break;}
   if(at<1)return null;
   const folder=dirs[at-1].replace(/[._]+/g," ").trim(),yearMatch=/\s+[([]?((?:19|20)\d{2})[)\]]?$/.exec(folder);
   const title=(yearMatch?folder.slice(0,yearMatch.index):folder).replace(/[\s:–—-]+$/g,"").trim(),key=normalize(title);
   if(!key||/\b(?:complete|collection|pack|all seasons|full series|1080p|2160p|720p|bluray|web dl|x264|x265)\b/.test(key))return null;
   const p=parsed?.type==="episode"?parsed:contextualEpisode(name,relative);
   if(!p||Number(p.season)!==Number(seasonPattern.exec(dirs[at])[1])||!(Number(p.episode)>0))return null;
   const short=normalize(p.series);
   if(!short||short===key||!key.startsWith(short+" "))return null;
   // The longer name is a separate local series identity, not a substring
   // or a new guessed season. Preserve all episode numbers.
   return {...p,series:title,year:yearMatch?Number(yearMatch[1]):null};
 }
 function seriesEdition(row){
   const raw=String(row?.series||row?.title||"").trim();
   const parts=String(row?.relative||row?.nativePath||"").split(/[\\/]/).slice(0,-1);
   const parsed=parseFilename(row?.filename||"");
   const suffix=v=>seriesTitleParts(v).year;
   const strip=v=>seriesTitleParts(v).title;
   const title=strip(raw)||raw,base=normalize(title);
   const folder=parts.map(v=>v.replace(/[._]+/g," ")).find(v=>suffix(v)&&normalize(strip(v))===base);
   const year=Number(row?.manualFields?.year&&row?.year)||suffix(raw)||suffix(folder)||Number(parsed?.type==="episode"&&normalize(parsed.series)===base&&parsed.year)||Number(row?.year)||0;
   const provider=String(row?.manualMatch?.providerIds?.Tvmaze||"");
   const y=year>=1900&&year<=2099?year:0,p=/^\d+$/.test(provider)?provider:"";
   const label=title+(y?" ("+y+")":p?" [TVmaze "+p+"]":"");
   return {title,base,year:y,provider:p,label,key:normalize(label)};
 }
 function createSeriesResolver(rows){
   const evidence=new Map(),cache=new WeakMap();
   const raw=row=>{if(!row||typeof row!=="object")return seriesEdition(row);let e=cache.get(row);if(!e){e=seriesEdition(row);cache.set(row,e);}return e;};
   for(const row of rows||[]){
     if(row?.kind!=="tv"||row.userHidden||row.scopeExcluded||row.resetArchived)continue;
     const e=raw(row);if(!e.base)continue;
     let bucket=evidence.get(e.base);if(!bucket){bucket={years:new Set(),providers:new Set()};evidence.set(e.base,bucket);}
     if(e.year)bucket.years.add(e.year);if(e.provider)bucket.providers.add(e.provider);
   }
   const resolve=row=>{
     const e=raw(row),b=evidence.get(e.base);if(!b||b.years.size>1||b.providers.size>1)return e;
     const year=e.year||[...b.years][0]||0,provider=e.provider||[...b.providers][0]||"";
     const label=e.title+(year?" ("+year+")":provider?" [TVmaze "+provider+"]":"");
     return {...e,year,provider,label,key:normalize(label)};
   };
   const alias=key=>{
     const k=normalize(key),b=evidence.get(k);
     if(!b||b.years.size>1||b.providers.size>1)return k;
     const year=[...b.years][0],provider=[...b.providers][0];
     return normalize(k+(year?" "+year:provider?" tvmaze "+provider:""));
   };
   return {resolve,alias,raw};
 }
 return {normalize,matchesSearch,seriesTitleParts,seriesTitleKey,knownSeriesIdentity,folderSeriesEvidence,seriesEdition,createSeriesResolver,classicMovieIdentity,abbottFilms:abbottFilms.map(x=>[...x]),knownSeriesEpisode,contextualEpisode,parseFilename,findExact,findShow,allowedImage,allowedCredit,applePoster,pickAppleMovie,pickCinemetaMovie,create};
});