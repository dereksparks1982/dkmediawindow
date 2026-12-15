"use strict";
/* DK Kinehall standalone-only codec bridge.
 * A bundled FFmpeg/FFprobe pair decodes source video/audio on demand and
 * streams H.264/AAC fragmented MP4 into the ORIGINAL Chromium video element.
 * No file bytes go to the Internet; stream port is loopback-only and tokenized.
 * Requires the packaged executables and their native linked libraries.
 *
 * This module is deliberately independent from the web player and its icons.
 */
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const http=require("node:http");
const crypto=require("node:crypto");
const nativeSpawn=require("node:child_process").spawn;
const workerMode=require.main===module&&process.argv[2]==="--dk-kinehall-broadcast-worker";
const workerChildren=new Set();
function spawn(...args){
 const child=nativeSpawn(...args);
 if(workerMode){workerChildren.add(child);child.once("close",()=>workerChildren.delete(child));}
 return child;
}
const {app,ipcMain,dialog,BrowserWindow}=workerMode?{app:{
 getAppPath:()=>path.dirname(__dirname),
 getPath:name=>{if(name!=="userData")throw Error("Unavailable worker path");return process.argv[3];}
}}:require("electron");
const {capabilityFromEncoders,chooseOutput}=require("./codec-policy.cjs");
const {resolveSource}=require("./codec-source.cjs");
const {inspect:inspectDigitalRoute}=require("./digital-audio-route.cjs");
const {read:readAdjacentSubtitle}=require("./subtitle-sidecar.cjs");
const {sequencePlan,sequenceInput}=require("./sequence-source.cjs");
const {validate:validateBluraySelection,inputArgs:blurayInputArgs,segmentTimeline:bluraySegmentTimeline}=require("./bluray-navigation.cjs");
const checkVideo=(id,filePath)=>require("./library-host.cjs").checkPlayableSource(id,filePath);

const BIND_ADDRESS="127.0.0.1";
const MAX_PROBE_OUTPUT=512*1024;
let installed=false,windowRef=null,playerContents=null,server=null,session=null,availability=null;
const probeCache=new Map();
const MAX_CACHED_PROBES=64;
let frameCache=null,frameProbeBusy=false;
let deinterlaceCapability=null,smoothingCapability=null,dvdCapability=null,dvdPicking=false,networkCapability=null,rtmpsTLSCapability=null;
async function networkFeatures(){
 if(!networkCapability)networkCapability=Promise.all(["ffmpeg","ffprobe"].map(async name=>{
   const [d,p]=await Promise.all([processOutput(binary(name),["-hide_banner","-demuxers"],8000),processOutput(binary(name),["-hide_banner","-protocols"],8000)]);
   const has=n=>d.split("\n").some(line=>{const m=/^\s*D\s+([^\s]+)/.exec(line);return m&&m[1].split(",").includes(n);});
   const proto=n=>p.split("\n").some(line=>line.trim()===n);
   return {hls:has("hls"),mpegts:has("mpegts"),http:proto("http")&&proto("tcp"),crypto:proto("crypto"),srt:proto("srt"),rist:proto("rist"),ftp:proto("ftp")&&proto("tcp"),sftp:proto("sftp"),smb:proto("smb"),mmst:proto("mmst")&&has("asf"),mmsh:proto("mmsh")&&has("asf"),dash:has("dash"),https:proto("https")&&proto("tls"),rtmps:proto("rtmps")&&proto("tls")&&has("flv")};
 })).then(rows=>Object.fromEntries(["hls","mpegts","http","crypto","srt","rist","ftp","sftp","smb","mmst","mmsh","dash","https","rtmps"].map(k=>[k,rows.every(r=>r[k])]))).catch(()=>null);
 return networkCapability;
}
const dvdGrants=new Map();
const isDVD=source=>Boolean(source&&typeof source==="object"&&source.kind==="dvd");
function discInput(source){return source.bluray?"bluray:"+source.path:source.path;}
let blurayCapability=null;
async function blurayAvailable(){
 if(!blurayCapability)blurayCapability=(async()=>{
  if(!(await status()).ready)return false;
  const protocols=await Promise.all(["ffmpeg","ffprobe"].map(name=>processOutput(binary(name),["-hide_banner","-protocols"],8000)));
  return protocols.every(list=>list.split("\n").some(line=>line.trim()==="bluray"));
 })().catch(()=>false);
 return blurayCapability;
}
function blurayPlaylists(root){
 const folder=path.join(root,"BDMV","PLAYLIST");
 if(!fs.statSync(folder).isDirectory()||!fs.statSync(path.join(root,"BDMV","STREAM")).isDirectory())throw Error("Invalid Blu-ray folder");
 return fs.readdirSync(folder,{withFileTypes:true}).filter(entry=>entry.isFile()&&/^\d{5}\.mpls$/i.test(entry.name)).map(entry=>Number(entry.name.slice(0,5))).sort((a,b)=>a-b);
}
// MPLS directory reader: playlist intervals and chapter entry marks in 45 kHz ticks.
function parseBlurayPlaylist(b,playlist){
 if(b.length<40||b.toString("ascii",0,4)!=="MPLS"||!/^\d{4}$/.test(b.toString("ascii",4,8)))return null;
 const pl=b.readUInt32BE(8),mark=b.readUInt32BE(12);
 if(pl<40||pl+10>b.length)return null;
 const end=pl+4+b.readUInt32BE(pl),count=b.readUInt16BE(pl+6);
 if(end>b.length||end<pl+10||!count||count>4096)return null;
 let p=pl+10,total=0,angles=1;const items=[];
 for(let i=0;i<count;i++){
  if(p+2>end)return null;const n=b.readUInt16BE(p);p+=2;
  if(n<32||p+n>end)return null;
  const clip=b.toString("ascii",p,p+5),codec=b.toString("ascii",p+5,p+9),start=b.readUInt32BE(p+12),stop=b.readUInt32BE(p+16);
  if(!/^\d{5}$/.test(clip)||codec!=="M2TS"||stop<start)return null;
  if(b[p+10]&16){if(n<34)return null;const a=b[p+32];if(a<1||a>9||34+(a-1)*10>n)return null;angles=Math.max(angles,a);}
  items.push({clip,start,stop,offset:total});total+=stop-start;p+=n;
 }
 if(!total||total>45000*86400*7)return null;
 const chapters=[];
 if(mark>=40&&mark+6<=b.length){
  const last=mark+4+b.readUInt32BE(mark),n=b.readUInt16BE(mark+4);
  if(last<=b.length&&last>=mark+6+14*n&&n<=4096)for(let i=0;i<n;i++){
   const pos=mark+6+14*i;if(b[pos+1]!==1)continue;const item=items[b.readUInt16BE(pos+2)],stamp=b.readUInt32BE(pos+4);
   if(!item||stamp<item.start||stamp>=item.stop)continue;const offset=item.offset+stamp-item.start;
   if(offset<total)chapters.push(offset/45000);
  }
 }
 return {playlist,duration:total/45000,clips:count,angles,chapters:[...new Set(chapters)].sort((a,b)=>a-b)};
}
const blurayDirectoryPython="import ctypes as C, ctypes.util, json, os, sys\nfrom pathlib import Path\nclass Chapter(C.Structure):\n    _fields_=[(\"idx\",C.c_uint32),(\"start\",C.c_uint64),(\"duration\",C.c_uint64),(\"offset\",C.c_uint64),(\"clip_ref\",C.c_uint)]\nclass Title(C.Structure):\n    _fields_=[(\"idx\",C.c_uint32),(\"playlist\",C.c_uint32),(\"duration\",C.c_uint64),(\"clips\",C.c_uint32),(\"angles\",C.c_uint8),(\"chapters\",C.c_uint32),(\"marks\",C.c_uint32),(\"clip_info\",C.c_void_p),(\"chapter_info\",C.POINTER(Chapter))]\ndef main():\n    root=Path(sys.argv[2])\n    names=[str(p) for p in sorted(root.glob(\"libbluray.so*\")) if p.is_file()]+[ctypes.util.find_library(\"bluray\")]\n    lib=None\n    for name in names:\n        if not name:continue\n        try:\n            lib=C.CDLL(name)\n            if all(hasattr(lib,k) for k in (\"bd_open\",\"bd_close\",\"bd_get_titles\",\"bd_get_title_info\",\"bd_free_title_info\",\"bd_get_playlist_info\")):break\n            lib=None\n        except OSError:pass\n    if lib is None:return []\n    def bind(n,r,*a):\n        f=getattr(lib,n);f.restype=r;f.argtypes=a;return f\n    P=C.c_void_p;U=C.c_uint32;T=C.POINTER(Title)\n    open_disc=bind(\"bd_open\",P,C.c_char_p,C.c_char_p)\n    close=bind(\"bd_close\",None,P)\n    count=bind(\"bd_get_titles\",U,P,C.c_uint8,U)\n    info=bind(\"bd_get_title_info\",T,P,U,C.c_uint)\n    playlist_info=bind(\"bd_get_playlist_info\",T,P,U,C.c_uint)\n    free=bind(\"bd_free_title_info\",None,T)\n    disc=open_disc(os.fsencode(sys.argv[1]),None)\n    if not disc:return []\n    out=[]\n    chosen=int(sys.argv[3])\n    chapter_budget=[16000]\n    def add(p):\n        if not p:return\n        try:\n            t=p.contents\n            if 0<=t.playlist<=99999 and 0<t.duration<=90000*86400*7 and 0<t.clips<=4096 and 1<=t.angles<=9 and t.chapters<=4096:\n                # Limit the directory payload; retain count if times are not reliable.\n                times=[]\n                if t.chapter_info and t.chapters<=999 and (chosen>=0 or chapter_budget[0]>=t.chapters):\n                    prev=-1\n                    for i in range(t.chapters):\n                        c=t.chapter_info[i]\n                        if c.idx!=i or c.clip_ref>=t.clips or c.start<=prev or c.start>=t.duration:\n                            times=[]\n                            break\n                        times.append(c.start/90000)\n                        prev=c.start\n                    if len(times)!=t.chapters or (times and times[0]!=0):\n                        times=[]\n                    chapter_budget[0]-=len(times)\n                out.append({\"playlist\":t.playlist,\"duration\":t.duration/90000,\"clips\":t.clips,\"angles\":t.angles,\"chapterCount\":t.chapters,\"chapters\":times})\n        finally:free(p)\n    try:\n        if chosen>=0:add(playlist_info(disc,chosen,0))\n        else:\n            for i in range(min(count(disc,0,0),2000)):add(info(disc,i,0))\n        return out\n    finally:close(disc)\ntry:print(json.dumps(main(),separators=(\",\",\":\")))\nexcept Exception:print(\"[]\")\n";
function normalizeNativeBluray(rows){
 const unique=new Map();if(!Array.isArray(rows))return [];
 for(const r of rows.slice(0,2000)){
  if(!r||!Number.isInteger(r.playlist)||r.playlist<0||r.playlist>99999||!Number.isFinite(r.duration)||r.duration<=0||r.duration>604800||!Number.isInteger(r.clips)||r.clips<1||r.clips>4096||!Number.isInteger(r.angles)||r.angles<1||r.angles>9||!Number.isInteger(r.chapterCount)||r.chapterCount<0||r.chapterCount>4096)continue;
  const times=Array.isArray(r.chapters)&&r.chapters.length===r.chapterCount&&r.chapters.length<=999&&r.chapters.every((v,i)=>Number.isFinite(v)&&v>=0&&v<r.duration&&(i===0?v===0:v>r.chapters[i-1]))?r.chapters.slice():[];
  unique.set(r.playlist,{playlist:r.playlist,duration:r.duration,clips:r.clips,angles:r.angles,chapterCount:r.chapterCount,chapters:times});
 }
 return [...unique.values()].sort((a,b)=>b.duration-a.duration||a.playlist-b.playlist);
}
async function nativeBlurayDirectory(source,playlist=-1){
 if(!source?.bluray||process.platform!=="linux")return [];
 try{
  verifyDVD(source);
  const rows=JSON.parse(await processOutput(binary("python3"),["-I","-c",blurayDirectoryPython,source.path,path.join(app.getAppPath(),"lib"),String(playlist)],30000,1024*1024));
  verifyDVD(source);return normalizeNativeBluray(rows);
 }catch(_){return [];}
}

async function readSelectedMPLS(source){
 if(!source?.bluray||source.playlist<0)return null;
 const native=(await nativeBlurayDirectory(source,source.playlist)).find(row=>row.playlist===source.playlist)||null;
 if(native||source.iso||source.drive)return native;
 let handle;
 try{
  const dir=path.join(source.path,"BDMV","PLAYLIST"),stem=String(source.playlist).padStart(5,"0"),entry=(await fs.promises.readdir(dir,{withFileTypes:true})).find(e=>e.isFile()&&e.name.toLowerCase()===stem+".mpls");
  if(!entry)return null;handle=await fs.promises.open(path.join(dir,entry.name),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  const st=await handle.stat();if(!st.isFile()||st.size<40||st.size>1024*1024)return null;
  const data=Buffer.alloc(st.size),{bytesRead}=await handle.read(data,0,data.length,0);if(bytesRead!==data.length)return null;
  return parseBlurayPlaylist(data,source.playlist);
 }catch(_){return null;}finally{if(handle)await handle.close().catch(()=>{});}
}
async function blurayDirectory(id){
 const source=await resolvePlaybackSource({kind:"dvd",id});
 if(!source.bluray)return [];
 if(source.iso||source.drive)return nativeBlurayDirectory(source);
 verifyDVD(source);
 const dir=path.join(source.path,"BDMV","PLAYLIST"),names=(await fs.promises.readdir(dir,{withFileTypes:true})).filter(e=>e.isFile()&&/^\d{5}\.mpls$/i.test(e.name)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,2000);
 const result=[];let bytes=0;
 for(const entry of names){
  let fd;
  try{
   fd=await fs.promises.open(path.join(dir,entry.name),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
   const st=await fd.stat();if(!st.isFile()||st.size<40||st.size>1024*1024||bytes+st.size>32*1024*1024)continue;
   bytes+=st.size;const b=Buffer.alloc(st.size),{bytesRead}=await fd.read(b,0,b.length,0);if(bytesRead!==b.length)continue;const info=parseBlurayPlaylist(b,Number(entry.name.slice(0,5)));if(info)result.push(info);
  }catch(_){}finally{if(fd)await fd.close().catch(()=>{});}
 }
 verifyDVD(source);
 return result.sort((a,b)=>b.duration-a.duration||a.playlist-b.playlist);
}
let audioCDCapability=null;
async function audioCDAvailable(){
 if(!audioCDCapability)audioCDCapability=(async()=>{
  if(!(await status()).ready)return false;
  const lists=await Promise.all(["ffmpeg","ffprobe"].map(name=>processOutput(binary(name),["-hide_banner","-devices"],8000)));
  return lists.every(list=>/^\s*D\s+libcdio\s/m.test(list));
 })().catch(()=>false);
 return audioCDCapability;
}
function dvdArgs(source){
  if(source.legacyVideoCD)return ["-protocol_whitelist","file","-f","mpeg"];
  if(source.dvdMenu){const m=source.dvdMenu;return ["-f","dvdvideo","-menu","1","-menu_lu",String(m.lu),"-menu_vts",String(m.vts),"-pgc",String(m.pgc),"-pg",String(m.pg)];}
  if(source.audioCD)return ["-f","libcdio","-paranoia_mode","verify"];
  if(source.bluray)return blurayInputArgs(source);
  return ["-f","dvdvideo","-title",String(source.title),"-chapter_start",String(source.chapter),
    "-angle",String(source.angle),"-preindex",source.drive?"0":"1"];
}
async function dvdAvailable(){
  if(!dvdCapability)dvdCapability=(async()=>{
    if(!(await status()).ready)return false;
    const lists=await Promise.all(["ffmpeg","ffprobe"].map(name=>
      processOutput(binary(name),["-hide_banner","-demuxers"],8000)));
    return lists.every(list=>/^\s*D\s+dvdvideo\s/m.test(list));
  })().catch(()=>false);
  return dvdCapability;
}
function opticalDrives(){
  if(process.platform!=="linux")return [];
  try{return fs.readdirSync("/sys/class/block").filter(name=>/^sr\d+$/.test(name))
    .filter(name=>{try{return fs.readFileSync("/sys/class/block/"+name+"/device/type","utf8").trim()==="5"&&fs.statSync("/dev/"+name).isBlockDevice();}catch(_){return false;}})
    .slice(0,8).map(name=>"/dev/"+name);}
  catch(_){return [];}
}
function mountedDVDs(drives){
  const decode=v=>v.replace(/\\([0-7]{3})/g,(_,n)=>String.fromCharCode(parseInt(n,8)));
  const found=new Map();
  try{
    for(const line of fs.readFileSync("/proc/self/mountinfo","utf8").split("\n")){
      const at=line.indexOf(" - ");if(at<0)continue;
      const lhs=line.slice(0,at).split(" "),rhs=line.slice(at+3).split(" ");
      if(!["udf","iso9660"].includes(rhs[0]))continue;
      let device;try{device=fs.realpathSync(decode(rhs[1]));}catch(_){continue;}
      if(!drives.includes(device))continue;
      try{
        const root=fs.realpathSync(decode(lhs[4])),folder=fs.realpathSync(path.join(root,"VIDEO_TS"));
        if(fs.statSync(path.join(folder,"VIDEO_TS.IFO")).isFile())found.set(device,folder);
      }catch(_){}
    }
  }catch(_){}
  return found;
}
function sameDiscNode(stat,identity){return !identity||(stat.dev===identity.dev&&stat.ino===identity.ino&&stat.size===identity.size&&stat.mtimeMs===identity.modified);}
function discNodeIdentity(stat){return {dev:stat.dev,ino:stat.ino,size:stat.size,modified:stat.mtimeMs};}
function dvdFolderIdentity(root){const file=path.join(root,"VIDEO_TS.IFO"),st=fs.lstatSync(file);if(!st.isFile())throw Error("DVD title information unavailable");return discNodeIdentity(st);}
function verifyDVD(source){
  const stat=fs.statSync(source.path);
  if(source.legacyVideoCD){
    const root=fs.statSync(source.discRoot);
    if(!root.isDirectory()||root.dev!==source.rootDevice||root.ino!==source.rootInode||!stat.isFile()||stat.dev!==source.device||stat.ino!==source.inode||stat.size!==source.size||stat.mtimeMs!==source.modified||fs.realpathSync(source.path)!==source.path)throw Error("Video CD track unavailable or changed");
    return stat;
  }
  if(source.bluray){
    if(source.drive){if(!stat.isBlockDevice()||!opticalDrives().includes(source.path)||stat.rdev!==source.rdev)throw Error("Blu-ray drive unavailable");return stat;}
    if(source.iso){
      if(!stat.isFile()||! /\.iso$/i.test(source.path)||stat.dev!==source.device||stat.ino!==source.inode||stat.size!==source.size||stat.mtimeMs!==source.modified)throw Error("Blu-ray image unavailable or changed");
      return stat;
    }
    if(!stat.isDirectory()||stat.dev!==source.device||stat.ino!==source.inode)throw Error("Blu-ray folder unavailable or changed");
    const playlists=blurayPlaylists(source.path);
    if(!playlists.length||source.playlist>=0&&!playlists.includes(source.playlist))throw Error("Blu-ray playlist unavailable");
    return stat;
  }
  if(source.mountedDevice&&mountedDVDs(opticalDrives()).get(source.mountedDevice)!==source.path)throw Error("Mounted DVD changed or was ejected");
  if(source.drive){
    if(!stat.isBlockDevice()||!opticalDrives().includes(source.path)||source.rdev!==undefined&&stat.rdev!==source.rdev)throw Error("DVD drive unavailable");
  }else if(source.folder){
    if(!stat.isDirectory()||source.device!==undefined&&(stat.dev!==source.device||stat.ino!==source.inode)||!sameDiscNode(fs.lstatSync(path.join(source.path,"VIDEO_TS.IFO")),source.ifoIdentity)||!fs.lstatSync(path.join(source.path,"VIDEO_TS.IFO")).isFile())throw Error("DVD folder unavailable or changed");
  }else if(!stat.isFile()||!(/\.iso$/i.test(source.path))||stat.size!==source.size||stat.mtimeMs!==source.modified||source.device!==undefined&&(stat.dev!==source.device||stat.ino!==source.inode))
    throw Error("DVD image unavailable or changed");
  return stat;
}
const isNetwork=source=>source?.kind==="network";
// Restrict remote inputs to ordinary media containers, excluding playlists,
// concat, image sequences, and other external-resource demuxers.
function rtspInputArgs(options){
 const secure=options?.secure===true,mode=secure?"tcp":options?.mode==="udp"?"udp":options?.mode==="tcp"?"tcp":"tcp+udp";
 return ["-protocol_whitelist",secure?"tcp,tls":mode==="tcp"?"tcp":"tcp,udp,rtp",
 "-format_whitelist","rtsp","-rtsp_transport",mode,"-rtsp_flags",mode==="tcp"?"prefer_tcp":mode==="udp"?"filter_src":"prefer_tcp+filter_src",
 ...(secure?["-tls_verify","1","-verifyhost",options.host]:[]),
 "-timeout","12000000","-probesize","4194304","-analyzeduration","3000000","-f","rtsp"];
}
const rtmpInputArgs=["-protocol_whitelist","rtmp,tcp","-format_whitelist","flv","-rw_timeout","12000000","-probesize","4194304","-analyzeduration","3000000","-rtmp_live","any","-f","flv"];
// Native RTMP forwards protocol options into its TLS child. GnuTLS
// validates the peer hostname; do not assume the same for all FFmpeg TLS
// backends or external librtmp builds. No plaintext fallback.
const rtmpsInputArgs=rtmpInputArgs.map((arg,i)=>i===1?"rtmps,tls,tcp":arg).concat(["-tls_verify","1"]);
async function requireRTMPSTLS(){
 const caps=await networkFeatures();
 if(!caps?.rtmps)throw Error("Bundled decoder lacks RTMPS support");
 if(!rtmpsTLSCapability)rtmpsTLSCapability=Promise.all(["ffmpeg","ffprobe"].map(async name=>{
   const config=await processOutput(binary(name),["-hide_banner","-buildconf"],8000);
   const flags=()=>config.split(/\s+/);
   return flags().includes("--enable-gnutls")&&!flags().includes("--enable-librtmp")&&!flags().includes("--enable-openssl")&&!flags().includes("--enable-mbedtls")&&!flags().includes("--enable-libtls");
 })).then(rows=>rows.every(Boolean)).catch(()=>false);
 if(!await rtmpsTLSCapability)throw Error("Bundled RTMPS TLS backend requires verification");
}
// Restrict nested demuxers to ordinary media files; don't interpret remote
// playlists as access grants to additional hosts or local files.
const transferFormats="mov,matroska,webm,avi,mpeg,mpegts,asf,flv,ogg,mp3,flac,wav,aac,ac3,eac3,ape,rm,ivf,mpc,mpc8,dsf,dff,aiff,wv,tta,au,amr,opus,m4v,h264,hevc";
function transferInputArgs(transport){
 return ["-protocol_whitelist",transport==="smb"?"smb":transport==="sftp"?"sftp":"ftp,tcp","-format_whitelist",transferFormats,"-rw_timeout","12000000","-probesize","4194304","-analyzeduration","3000000",...(transport==="sftp"?["-verify","1"]:transport==="smb"?["-timeout","12000"]:[])];
}
let sftpVerification=null;
async function requireTransfer(transport){
 const caps=await networkFeatures();
 if(!caps?.[transport])throw Error(transport==="smb"?"Bundled decoder lacks SMB support":transport==="sftp"?"Bundled decoder lacks SFTP support":"Bundled decoder lacks FTP support");
 if(transport!=="sftp")return;
 if(!sftpVerification)sftpVerification=Promise.all(["ffmpeg","ffprobe"].map(async name=>{
  const help=await processOutput(binary(name),["-hide_banner","-h","protocol=sftp"],8000);
  return /^\s+-verify\s+.*(?:known_hosts|host key)/im.test(help);
 })).then(rows=>rows.every(Boolean)).catch(()=>false);
 if(!await sftpVerification)throw Error("Bundled SFTP decoder cannot verify server identity");
}
const mmsInputArgs=["-protocol_whitelist","mmst,mmsh,http,tcp","-format_whitelist","asf","-rw_timeout","12000000","-probesize","4194304","-analyzeduration","3000000","-f","asf"];
const dashInputArgs=["-protocol_whitelist","http,https,tcp,tls","-format_whitelist","dash,mov,matroska,webm,mpegts","-tls_verify","1","-rw_timeout","12000000","-probesize","4194304","-analyzeduration","3000000","-f","dash"];
const networkInputArgs=["-protocol_whitelist","http,tcp,crypto","-format_whitelist","hls,mov,matroska,webm,avi,mpeg,mpegts,asf,flv,ogg,mp3,flac,wav,aac,ac3,eac3,ape,rm,ivf,webvtt","-rw_timeout","25000000","-http_proxy","","-probesize","4194304","-analyzeduration","3000000"];
async function resolvePlaybackSource(value){
  if(value?.kind==="network")return {kind:"network",token:value.token,url:await require("./library-host.cjs").resolveNetworkMedia(value.token)};
  if(value?.kind!=="dvd")return resolveSource(value,checkVideo);
  if(typeof value.id!=="string"||!/^dvd:[a-f0-9]{48}$/.test(value.id))throw Error("Invalid DVD selection");
  const source=dvdGrants.get(value.id);
  if(!source)throw Error("DVD selection expired");
  verifyDVD(source);
  if(source.audioCD)await verifyAudioCDIdentity(source);
  return source;
}
// VIDEO_TS.IFO VMGI title-search table: sector pointer 0xC4,
// eight-byte table header, twelve-byte entries. Read only bounded metadata.
function dvdFolderTitles(source){
  if(!source.folder||source.bluray)return [];
  let fd;
  try{
    verifyDVD(source);
    fd=fs.openSync(path.join(source.path,"VIDEO_TS.IFO"),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
    const stat=fs.fstatSync(fd);
    if(!stat.isFile()||stat.size<2048||stat.size>16*1024*1024)return [];
    const header=Buffer.alloc(2048);
    if(fs.readSync(fd,header,0,header.length,0)!==header.length||header.toString("ascii",0,12)!=="DVDVIDEO-VMG")return [];
    const offset=header.readUInt32BE(0xc4)*2048;
    if(offset<2048||offset+8>stat.size)return [];
    const table=Buffer.alloc(8);
    if(fs.readSync(fd,table,0,8,offset)!==8)return [];
    const count=table.readUInt16BE(0),length=table.readUInt32BE(4)+1;
    if(count<1||count>99||length<8+count*12||offset+length>stat.size)return [];
    const entries=Buffer.alloc(count*12);
    if(fs.readSync(fd,entries,0,entries.length,offset+8)!==entries.length)return [];
    return Array.from({length:count},(_,i)=>{
      const p=i*12,angles=entries[p+1],chapters=entries.readUInt16BE(p+2);
      return {title:i+1,chapters:chapters>=1&&chapters<=999?chapters:null,angles:angles>=1&&angles<=9?angles:null};
    });
  }catch(_){return [];}
  finally{if(fd!==undefined)fs.closeSync(fd);}
}
// Use the existing libdvdread runtime for IFO metadata on an explicitly
// selected image or drive. No mount, new dependency, or VM execution.
const dvdIFOPython="import ctypes as C, ctypes.util, json, os, sys, base64\nfrom pathlib import Path\ndef main():\n    root=Path(sys.argv[2])\n    names=[str(p) for p in sorted(root.glob(\"libdvdread.so*\")) if p.is_file()]\n    names += [ctypes.util.find_library(\"dvdread\")]\n    lib=None\n    for name in names:\n        if not name: continue\n        try:\n            lib=C.CDLL(name)\n            if all(hasattr(lib,k) for k in (\"DVDOpen\",\"DVDClose\",\"DVDOpenFile\",\"DVDCloseFile\",\"DVDFileSize\",\"DVDFileSeek\",\"DVDReadBytes\")): break\n            lib=None\n        except OSError: pass\n    if lib is None:return {}\n    def bind(name,restype,*args):\n        f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f\n    P=C.c_void_p\n    open_disc=bind(\"DVDOpen\",P,C.c_char_p)\n    close_disc=bind(\"DVDClose\",None,P)\n    open_file=bind(\"DVDOpenFile\",P,P,C.c_int,C.c_int)\n    close_file=bind(\"DVDCloseFile\",None,P)\n    size=bind(\"DVDFileSize\",C.c_ssize_t,P)\n    seek=bind(\"DVDFileSeek\",C.c_int32,P,C.c_int32)\n    read=bind(\"DVDReadBytes\",C.c_ssize_t,P,P,C.c_size_t)\n    disc=open_disc(os.fsencode(sys.argv[1]))\n    if not disc:return {}\n    total=0\n    out={\"titles\":\"\",\"menus\":[]}\n    def table(file,header,ptr,limit):\n        nonlocal total\n        offset=int.from_bytes(header[ptr:ptr+4],\"big\")*2048\n        length=size(file)*2048\n        if offset<2048 or offset+8>length or offset>16*1024*1024:return b\"\"\n        if seek(file,offset)!=offset:return b\"\"\n        buf=C.create_string_buffer(8)\n        if read(file,buf,8)!=8:return b\"\"\n        n=int.from_bytes(buf.raw[4:8],\"big\")+1\n        if n<8 or n>limit or offset+n>length or total+n>2*1024*1024:return b\"\"\n        if seek(file,offset)!=offset:return b\"\"\n        buf=C.create_string_buffer(n)\n        if read(file,buf,n)!=n:return b\"\"\n        total+=n\n        return buf.raw\n    def read_ifo(vts):\n        file=open_file(disc,vts,0)\n        if not file:return b\"\"\n        try:\n            if size(file)<1 or size(file)>8192:return b\"\"\n            h=C.create_string_buffer(2048)\n            if read(file,h,2048)!=2048:return b\"\"\n            header=h.raw\n            if header[:12]!=(b\"DVDVIDEO-VTS\" if vts else b\"DVDVIDEO-VMG\"):return b\"\"\n            titles=table(file,header,0xc4,2048) if vts==0 else b\"\"\n            menu=table(file,header,0xd0 if vts else 0xc8,1024*1024)\n            if menu:out[\"menus\"].append({\"vts\":vts,\"data\":base64.b64encode(menu).decode(\"ascii\")})\n            return titles\n        finally:close_file(file)\n    try:\n        titles=read_ifo(0)\n        if len(titles)>=8:\n            count=int.from_bytes(titles[:2],\"big\")\n            if 1<=count<=99 and len(titles)>=8+12*count:\n                out[\"titles\"]=base64.b64encode(titles).decode(\"ascii\")\n                if sys.argv[3]==\"menus\":\n                    for vts in sorted(set(titles[8+12*i+6] for i in range(count))):\n                        if 1<=vts<=99:read_ifo(vts)\n        return out\n    finally:close_disc(disc)\ntry:print(json.dumps(main(),separators=(\",\",\":\")))\nexcept Exception:print(\"{}\")\n";

function dvdTitleTable(table){
 if(table.length<8)return [];
 const count=table.readUInt16BE(0),length=table.readUInt32BE(4)+1;
 if(count<1||count>99||length>table.length||length<8+count*12)return [];
 return Array.from({length:count},(_,i)=>{
  const p=8+i*12,angles=table[p+1],chapters=table.readUInt16BE(p+2);
  return {title:i+1,chapters:chapters>=1&&chapters<=999?chapters:null,angles:angles>=1&&angles<=9?angles:null};
 });
}
async function dvdNativeDirectory(source,menus=false){
 if(source.folder||source.bluray||source.audioCD||source.legacyVideoCD||process.platform!=="linux")return {titles:[],menus:[]};
 try{
  verifyDVD(source);
  const raw=JSON.parse(await processOutput(binary("python3"),["-I","-c",dvdIFOPython,source.path,path.join(app.getAppPath(),"lib"),menus?"menus":"titles"],menus?30000:12000,4*1024*1024));
  verifyDVD(source);
  const titles=typeof raw?.titles==="string"&&raw.titles.length<=4096?dvdTitleTable(Buffer.from(raw.titles,"base64")):[],rows=[];
  if(menus&&Array.isArray(raw?.menus))for(const item of raw.menus.slice(0,100)){
   if(!Number.isInteger(item?.vts)||item.vts<0||item.vts>99||typeof item.data!=="string"||item.data.length>1400000)continue;
   rows.push(...dvdMenuTable(Buffer.from(item.data,"base64"),item.vts));if(rows.length>=512)break;
  }
  return {titles,menus:rows.slice(0,512)};
 }catch(_){return {titles:[],menus:[]};}
}
async function dvdDiscTitles(source){return source.folder?dvdFolderTitles(source):(await dvdNativeDirectory(source)).titles;}

async function selectDVD(win,kind,title,chapter,angle,language){
  if(dvdPicking)throw Error("DVD selection already open");
  if(["bluray","blurayIso","blurayDrive"].includes(kind))return selectBluray(win,title,language,kind==="blurayIso",chapter,angle,kind==="blurayDrive");
  if(kind==="audioCD")return selectAudioCD(win,language);
  if(kind==="vcd"||kind==="svcd")return selectVideoCD(win,kind,language);
  if(!["drive","iso","folder"].includes(kind)||!Number.isInteger(title)||title<1||title>99||
     !Number.isInteger(chapter)||chapter<1||chapter>999||!Number.isInteger(angle)||angle<1||angle>9)
    throw Error("Invalid DVD title selection");
  if(!await dvdAvailable())return {unavailable:true};
  if(dvdPicking)throw Error("DVD selection already open");
  dvdPicking=true;
  const t=(en,ru)=>language==="ru"?ru:en;
  try{
    let target,mountedDevice=null;
    if(kind==="drive"){
      const drives=opticalDrives();
      if(!drives.length)return {noDrive:true};
      const mounted=mountedDVDs(drives);
      const chosen=await dialog.showMessageBox(win,{type:"question",message:t("Choose DVD drive","Выберите привод DVD"),
        buttons:[...drives.map(d=>mounted.has(d)?d+" · "+path.basename(path.dirname(mounted.get(d))):d),t("Cancel","Отмена")],cancelId:drives.length,defaultId:0,noLink:true});
      if(chosen.response>=drives.length)return null;
      target=drives[chosen.response];if(mounted.has(target)){mountedDevice=target;target=mounted.get(target);}
    }else{
      const pick=await dialog.showOpenDialog(win,{title:kind==="iso"?t("Open DVD image","Открыть образ DVD"):t("Open DVD folder","Открыть папку DVD"),
        properties:[kind==="iso"?"openFile":"openDirectory"],
        ...(kind==="iso"?{filters:[{name:t("DVD image","Образ DVD"),extensions:["iso"]}]}:{})});
      if(pick.canceled||!pick.filePaths[0])return null;
      target=fs.realpathSync(pick.filePaths[0]);
      if(kind==="folder"&&!fs.existsSync(path.join(target,"VIDEO_TS.IFO")))target=fs.realpathSync(path.join(target,"VIDEO_TS"));
    }
    const stat=fs.statSync(target);
    const id="dvd:"+crypto.randomBytes(24).toString("hex");
    const source={kind:"dvd",id,path:target,title,chapter,angle,drive:kind==="drive"&&!mountedDevice,folder:kind==="folder"||Boolean(mountedDevice),mountedDevice,size:stat.size,modified:stat.mtimeMs,device:stat.dev,inode:stat.ino,rdev:stat.rdev};
    if(source.folder)source.ifoIdentity=dvdFolderIdentity(target);
    verifyDVD(source);
    const titles=await dvdDiscTitles(source),entry=titles.find(row=>row.title===title);
    if(titles.length&&(!entry||(entry.chapters&&chapter>entry.chapters)||(entry.angles&&angle>entry.angles)))throw Error("Selected title, chapter or angle is not on this disc");
    const info=await probe(source);
    if(!info.hasVideo)throw Error("DVD title has no video");
    verifyDVD(source);
    if(win.isDestroyed())return null;
    dvdGrants.set(id,source);
    if(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
    return {id,name:source.folder?path.basename(path.dirname(target)):path.basename(target),title,chapter,angle,titles};
  }finally{dvdPicking=false;}
}
// CD-Text and the real disc TOC come from libcdio, the same specialist
// library used by the audio CD decoder. No network lookup or new player.
const cdTextPython="import ctypes as C, ctypes.util, json, os, sys, hashlib\nfrom pathlib import Path\ndef main():\n    # Load the installed codec library first, or the host's compatible libcdio.\n    root=Path(sys.argv[2])\n    candidates=[str(p) for p in sorted(root.glob(\"libcdio.so*\")) if p.is_file()]\n    candidates += [ctypes.util.find_library(\"cdio\"), \"libcdio.so.19\", \"libcdio.so.20\"]\n    lib=None\n    for name in candidates:\n        if not name: continue\n        try:\n            lib=C.CDLL(name)\n            if hasattr(lib,\"cdtext_get_const\"): break\n            lib=None\n        except OSError: pass\n    if lib is None: return {}\n    def bind(name, result, *args):\n        f=getattr(lib,name); f.restype=result; f.argtypes=args; return f\n    P=C.c_void_p; T=C.c_uint8; S=C.c_char_p; I=C.c_int\n    cd=bind(\"cdio_open\",P,S,I)(os.fsencode(sys.argv[1]),0)\n    if not cd: return {}\n    try:\n        first=bind(\"cdio_get_first_track_num\",T,P)(cd)\n        last=bind(\"cdio_get_last_track_num\",T,P)(cd)\n        if not 1<=first<=last<=99:return {}\n        lsn=bind(\"cdio_get_track_lsn\",C.c_int32,P,T)\n        fmt=bind(\"cdio_get_track_format\",I,P,T)\n        rows=[{\"number\":n,\"lsn\":lsn(cd,n),\"audio\":fmt(cd,n)==0} for n in range(first,last+1)]\n        leadout=lsn(cd,0xaa)\n        if leadout<=rows[-1][\"lsn\"] or any(r[\"lsn\"]<0 for r in rows): return {}\n        toc=json.dumps([first,last,leadout,rows],sort_keys=True,separators=(\",\",\":\"))\n        result={\"tocId\":hashlib.sha256(toc.encode()).hexdigest(),\"leadout\":leadout,\"tracks\":rows,\"disc\":{}}\n        text=bind(\"cdio_get_cdtext\",P,P)(cd)\n        if text:\n            get=bind(\"cdtext_get_const\",S,P,I,T)\n            def fields(n):\n                out={}\n                for k,i in [(\"title\",0),(\"artist\",1),(\"songwriter\",2),(\"composer\",3),(\"arranger\",4),(\"message\",5),(\"genre\",7)]:\n                    value=get(text,i,n)\n                    if value:\n                        out[k]=\" \".join(value.decode(\"utf-8\",\"replace\").split())[:300]\n                return out\n            result[\"disc\"]=fields(0)\n            for r in rows:r.update(fields(r[\"number\"]))\n        return result\n    finally:bind(\"cdio_destroy\",None,P)(cd)\ntry: print(json.dumps(main(),ensure_ascii=True))\nexcept Exception: print(\"{}\")\n";
async function readCDText(source){
  if(!source?.audioCD||process.platform!=="linux")return {};
  try{
    verifyDVD(source);
    const result=JSON.parse(await processOutput(binary("python3"),["-I","-c",cdTextPython,source.path,path.join(app.getAppPath(),"lib")],12000,128*1024));
    return result&&typeof result==="object"&&!Array.isArray(result)?result:{};
  }catch(_){return {};}
}
// A selected drive is not a selected disc. Recheck known TOC identities
// when starting playback, changing position or extracting another track.
function cdIdentityMatches(expected,actual){
 return !expected||typeof actual==="string"&&/^[a-f0-9]{64}$/.test(actual)&&expected===actual;
}
async function verifyAudioCDIdentity(source){
 if(!source?.audioCD||!source.cdTocId)return;
 const raw=await readCDText(source);
 if(!cdIdentityMatches(source.cdTocId,raw.tocId))throw Error("Audio CD changed or could not be identified. Reopen the disc.");
}
function mergeCDText(info,raw){
  const rows=Array.isArray(raw?.tracks)?raw.tracks.filter(t=>t.audio===true):[];
  const tracks=info.cdTracks||[];
  const disc={...info.discMetadata};
  for(const key of ["title","artist","genre","composer","songwriter","arranger"])if(raw?.disc?.[key])disc[key]=String(raw.disc[key]).slice(0,300);
  // Only align CD-Text with the decoder's track boundaries when the TOC
  // count matches and its relative frame offsets agree with the chapters.
  const aligned=rows.length===tracks.length&&rows.length>0&&rows.every((r,i)=>Number.isFinite(r.lsn)&&Math.abs((r.lsn-rows[0].lsn)/75-(tracks[i].start-tracks[0].start))<1.5);
  const merged=tracks.map((track,i)=>{
    const row=aligned?rows[i]:null;
    const out={...track,number:row?.number||track.number};
    for(const key of ["title","artist","genre","composer","songwriter","arranger"])if(row?.[key])out[key]=String(row[key]).slice(0,300);
    if(!out.artist&&disc.artist)out.artist=disc.artist;
    return out;
  });
  const chapters=(info.chapters||[]).map((chapter,i)=>({...chapter,text:merged[i]?.title||"Track "+(merged[i]?.number||i+1)}));
  return {...info,discMetadata:disc,cdTracks:merged,chapters,cdTocId:typeof raw?.tocId==="string"&&/^[a-f0-9]{64}$/.test(raw.tocId)?raw.tocId:null,cdTextPresent:Boolean(Object.values(raw?.disc||{}).some(Boolean)||aligned&&rows.some(r=>r.title||r.artist))};
}
// MusicBrainz Disc ID: all-audio, single-session TOCs only. Mixed-mode
// discs keep their existing local metadata rather than guessing a leadout.
function cdDiscHex(raw){
 const rows=raw?.tracks,leadout=raw?.leadout;
 if(!Array.isArray(rows)||!rows.length||rows.length>99||!Number.isInteger(leadout)||leadout<=0||leadout>1000000)return null;
 if(rows.some((r,i)=>r.audio!==true||r.number!==i+1||!Number.isInteger(r.lsn)||r.lsn<0||r.lsn>=leadout||i>0&&r.lsn<=rows[i-1].lsn))return null;
 const hex=(n,w)=>n.toString(16).toUpperCase().padStart(w,"0");
 return hex(1,2)+hex(rows.length,2)+hex(leadout+150,8)+Array.from({length:99},(_,i)=>hex(i<rows.length?rows[i].lsn+150:0,8)).join("");
}
function musicBrainzDiscId(raw){
 const input=cdDiscHex(raw);if(!input)return null;
 return crypto.createHash("sha1").update(input,"ascii").digest("base64").replace(/\+/g,".").replace(/\//g,"_").replace(/=/g,"-");
}
const cdClean=v=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,300):"";
function cdArtistCredit(v){
 return Array.isArray(v)?cdClean(v.slice(0,20).map(a=>cdClean(a?.name||a?.artist?.name)+cdClean(a?.joinphrase)+(a?.joinphrase?.endsWith(" ")?" ":"")).join("")):"";
}
function cdReleaseChoices(data,id,raw){
 const result=[];
 for(const release of (Array.isArray(data?.releases)?data.releases:[]).slice(0,100)){
  if(!cdClean(release?.title))continue;
  for(const medium of (Array.isArray(release.media)?release.media:[]).slice(0,50)){
   if(!Array.isArray(medium?.discs)||!medium.discs.some(d=>d?.id===id)||!Array.isArray(medium.tracks)||medium.tracks.length!==raw.tracks.length)continue;
   if(medium.tracks.some((t,i)=>Number(t?.position)!==i+1||!cdClean(t.title||t.recording?.title)))continue;
   const tracks=medium.tracks.map((t,i)=>({number:i+1,title:cdClean(t.title||t.recording?.title),artist:cdArtistCredit(t["artist-credit"]||t.recording?.["artist-credit"])}));
   result.push({title:cdClean(release.title),artist:cdArtistCredit(release["artist-credit"]),date:cdClean(release.date),country:cdClean(release.country),tracks});
   if(result.length>=12)return result;
  }
 }
 return result;
}
function mergeOnlineCD(info,choice,raw){
 if(!choice||!info.cdTocId||info.cdTocId!==raw?.tocId||choice.tracks.length!==info.cdTracks.length)return info;
 const disc={...info.discMetadata};
 if(!disc.title)disc.title=choice.title;if(!disc.artist)disc.artist=choice.artist;
 const tracks=info.cdTracks.map((track,i)=>{
  const local=raw.tracks[i],online=choice.tracks[i];if(local?.number!==track.number||online.number!==track.number)return track;
  const title=cdClean(local.title)||cdClean(track.title)||online.title;
  return {...track,title,artist:cdClean(local.artist)||online.artist||track.artist||disc.artist};
 });
 return {...info,discMetadata:disc,cdTracks:tracks,chapters:(info.chapters||[]).map((c,i)=>({...c,text:tracks[i]?.title||c.text}))};
}
async function chooseOnlineCD(win,raw,info){
 const id=musicBrainzDiscId(raw);
 if(!id||!info.cdTocId||info.cdTracks.length!==raw.tracks.length||!raw.tracks.every((r,i)=>info.cdTracks[i]?.number===r.number&&Math.abs((r.lsn-raw.tracks[0].lsn)/75-(info.cdTracks[i].start-info.cdTracks[0].start))<1.5))return null;
 if(info.discMetadata?.title&&info.cdTracks.every(t=>t.title&&t.artist))return null;
 const ask=await dialog.showMessageBox(win,{type:"question",message:"Look up this audio CD?",detail:"Optionally send the disc's calculated identifier (not audio or file paths) to MusicBrainz for album and track names. Offline CD playback remains available.",buttons:["Look up album","Continue offline"],defaultId:1,cancelId:1,noLink:true});
 if(ask.response!==0||win.isDestroyed())return null;
 try{
  const response=await fetch("https://musicbrainz.org/ws/2/discid/"+id+"?inc=recordings+artist-credits+discids&fmt=json&cdstubs=no",{redirect:"error",signal:AbortSignal.timeout(10000),headers:{"User-Agent":"DKMediaWindow/1.183.0 (https://github.com/dereksparks1982/dkmediawindow)","Accept":"application/json"}});
  if(!response.ok||!response.body)return null;
  const reader=response.body.getReader(),parts=[];let bytes=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2*1024*1024)throw Error("Metadata response too large");parts.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const choices=cdReleaseChoices(JSON.parse(Buffer.concat(parts).toString("utf8")),id,raw);
  if(!choices.length||win.isDestroyed())return null;
  const pick=await dialog.showMessageBox(win,{type:"question",message:"Choose matching album",detail:"Confirm the correct release; the disc identifier can match more than one edition.",buttons:[...choices.map(c=>[c.title,c.artist,c.date,c.country].filter(Boolean).join(" · ").slice(0,180)),"Keep local metadata"],defaultId:choices.length,cancelId:choices.length,noLink:true});
  return choices[pick.response]||null;
 }catch(_){return null;}
}

function cdTrackStem(track){
 const title=String(track.title||"").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().replace(/[. ]+$/g,"");
 const prefix=String(track.number).padStart(2,"0");
 return title?prefix+" - "+Array.from(title).slice(0,60).join(""):"Track "+prefix;
}
async function selectAudioCD(win,language){
 if(!await audioCDAvailable())return {unavailable:true};
 if(dvdPicking)throw Error("Disc selection already open");
 dvdPicking=true;
 const t=(en,ru)=>language==="ru"?ru:en;
 try{
  const drives=opticalDrives();if(!drives.length)return {noDrive:true};
  let target=drives[0];
  if(drives.length>1){
   const result=await dialog.showMessageBox(win,{type:"question",message:t("Choose audio CD drive","Выберите привод аудиодиска"),buttons:[...drives,t("Cancel","Отмена")],cancelId:drives.length,defaultId:0,noLink:true});
   if(result.response>=drives.length)return null;target=drives[result.response];
  }
  const source={kind:"dvd",audioCD:true,id:"dvd:"+crypto.randomBytes(24).toString("hex"),path:target,drive:true,title:1,chapter:1,angle:1,rdev:fs.statSync(target).rdev};
  verifyDVD(source);
  const raw=await readCDText(source);let info=mergeCDText(await probe(source),raw);
  if(!info.hasAudio||info.hasVideo||!info.chapters.length)throw Error("No audio CD tracks");
  const choice=await chooseOnlineCD(win,raw,info);
  if(choice){const current=await readCDText(source);if(current.tocId===raw.tocId){info=mergeOnlineCD(info,choice,raw);source.cdOnlineChoice=choice;}}
  source.cdTocId=info.cdTocId;source.cdMetadata=info.discMetadata;source.cdTracks=info.cdTracks;
  if(win.isDestroyed())return null;
  // Keep the disc selection session-scoped; each new open probes the drive again.
  dvdGrants.set(source.id,source);
  if(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
  return {id:source.id,name:info.discMetadata?.title||t("Audio CD","Аудиодиск")+" · "+path.basename(target),audioCD:true,title:1,chapter:1,angle:1,titles:[],chapters:info.chapters,cdTracks:info.cdTracks,discMetadata:info.discMetadata,cdTextPresent:info.cdTextPresent};
 }finally{dvdPicking=false;}
}
// Open mounted or extracted standard VCD/SVCD file layouts. No raw-sector
// reader or playback-control VM is implied by ordinary MPEG playback.
function videoCDTrackNames(kind,entries){
 const re=kind==="vcd"?/^AVSEQ\d{2,3}\.DAT$/i:/^AVSEQ\d{2,3}\.MPG$/i;
 return entries.filter(entry=>entry.isFile()&&re.test(entry.name)).map(entry=>entry.name).sort((a,b)=>a.localeCompare(b,"en",{numeric:true})).slice(0,48);
}
async function selectVideoCD(win,kind,language){
 if(dvdPicking)throw Error("Disc selection already open");
 if(!(await status()).ready)return {unavailable:true};
 if(dvdPicking)throw Error("Disc selection already open");
 dvdPicking=true;
 const t=(en,ru)=>language==="ru"?ru:en;
 try{
  const pick=await dialog.showOpenDialog(win,{title:kind==="vcd"?t("Open VCD folder","Открыть папку видеодиска"):t("Open SVCD folder","Открыть папку супервидеодиска"),properties:["openDirectory"]});
  if(pick.canceled||!pick.filePaths[0])return null;
  const root=fs.realpathSync(pick.filePaths[0]),folderName=kind==="vcd"?"MPEGAV":"MPEG2";
  let folder=root;
  if(path.basename(root).toUpperCase()!==folderName){
   const dir=fs.readdirSync(root,{withFileTypes:true}).find(entry=>entry.isDirectory()&&entry.name.toUpperCase()===folderName);
   if(!dir)throw Error("Standard Video CD folder not found");
   folder=fs.realpathSync(path.join(root,dir.name));
   if(path.dirname(folder)!==root)throw Error("Video CD folder changed");
  }
  const names=videoCDTrackNames(kind,fs.readdirSync(folder,{withFileTypes:true}));
  if(!names.length)throw Error("No Video CD tracks");
  const selection=await dialog.showMessageBox(win,{type:"question",message:t("Choose video tracks","Выберите видеодорожки"),buttons:[t("Play all tracks","Воспроизвести все дорожки"),...names,t("Cancel","Отмена")],cancelId:names.length+1,defaultId:0,noLink:true});
  if(selection.response>names.length)return null;
  const chosen=selection.response===0?names:[names[selection.response-1]],rootStat=fs.statSync(folder),sources=[];
  for(const name of chosen){
   const target=path.join(folder,name),stat=fs.lstatSync(target);
   if(!stat.isFile()||fs.realpathSync(target)!==target||stat.size<=0)throw Error("Invalid Video CD track");
   const id="dvd:"+crypto.randomBytes(24).toString("hex");
   sources.push({kind:"dvd",legacyVideoCD:kind,id,path:target,discRoot:folder,rootDevice:rootStat.dev,rootInode:rootStat.ino,device:stat.dev,inode:stat.ino,size:stat.size,modified:stat.mtimeMs,title:names.indexOf(name)+1,chapter:1,angle:1});
  }
  if(!(await probe(sources[0])).hasVideo)throw Error("Video CD track contains no video");
  if(win.isDestroyed())return null;
  const items=[];
  for(const source of sources){verifyDVD(source);dvdGrants.set(source.id,source);items.push({id:source.id,name:kind.toUpperCase()+" · "+t("Track ","Дорожка ")+source.title,legacyVideoCD:kind,title:source.title,chapter:1,angle:1,titles:[]});}
  while(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
  return {items};
 }finally{dvdPicking=false;}
}
function validBlurayPlaylist(playlist){try{validateBluraySelection(playlist);return true;}catch(_){return false;}}
async function selectBluray(win,playlist,language,iso=false,chapter=1,angle=1,drive=false){
 validateBluraySelection(playlist,chapter,angle);
 if(!await blurayAvailable())return {unavailable:true};
 if(dvdPicking)throw Error("Disc selection already open");
 dvdPicking=true;
 const t=(en,ru)=>language==="ru"?ru:en;
 try{
  let target;
  if(drive){
   const drives=opticalDrives();if(!drives.length)return {noDrive:true};
   const pick=await dialog.showMessageBox(win,{type:"question",message:"Choose Blu-ray drive",buttons:[...drives,"Cancel"],cancelId:drives.length,noLink:true});
   if(pick.response>=drives.length)return null;target=drives[pick.response];
  }else{
   const pick=await dialog.showOpenDialog(win,{title:iso?t("Open Blu-ray image","Открыть образ Блю-рей"):t("Open Blu-ray folder","Открыть папку Блю-рей"),properties:[iso?"openFile":"openDirectory"],...(iso?{filters:[{name:t("Blu-ray image","Образ Блю-рей"),extensions:["iso"]}]}:{})});
   if(pick.canceled||!pick.filePaths[0])return null;
   target=fs.realpathSync(pick.filePaths[0]);
   if(!iso&&path.basename(target).toUpperCase()==="BDMV")target=fs.realpathSync(path.dirname(target));
  }
  const stat=fs.statSync(target),id="dvd:"+crypto.randomBytes(24).toString("hex");
  const source={kind:"dvd",bluray:true,iso,drive,id,path:target,folder:!iso&&!drive,playlist,device:stat.dev,inode:stat.ino,rdev:stat.rdev,size:stat.size,modified:stat.mtimeMs,title:1,chapter,angle};
  verifyDVD(source);
  const authored=await readSelectedMPLS(source);
  validateBluraySelection(playlist,chapter,angle,authored);
  const info=await probe(source);
  if(!info.hasVideo)throw Error("Blu-ray playlist has no video");
  verifyDVD(source);
  if(win.isDestroyed())return null;
  dvdGrants.set(id,source);
  if(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
  return blurayResult(source,info);
 }finally{dvdPicking=false;}
}
function blurayResult(source,info){
 const playlists=source.iso||source.drive?[]:blurayPlaylists(source.path);
 return {id:source.id,name:path.basename(source.path)+(source.playlist>=0?" · "+String(source.playlist).padStart(5,"0"):""),bluray:true,blurayIso:source.iso===true,blurayDrive:source.drive===true,playlist:source.playlist,playlists:playlists.slice(0,2000),title:1,chapter:source.chapter,angle:source.angle,titles:[],chapters:info.chapters||[]};
}
async function changeBluray(win,id,playlist,chapter=1,angle=1){
 validateBluraySelection(playlist,chapter,angle);
 if(dvdPicking)throw Error("Disc selection already open");
 const previous=await resolvePlaybackSource({kind:"dvd",id});
 if(!previous.bluray)throw Error("Open a Blu-ray disc first");
 if(dvdPicking)throw Error("Disc selection already open");
 dvdPicking=true;
 try{
  const source={...previous,id:"dvd:"+crypto.randomBytes(24).toString("hex"),playlist,chapter,angle};
  verifyDVD(source);
  const authored=await readSelectedMPLS(source);
  validateBluraySelection(playlist,chapter,angle,authored);
  const info=await probe(source);if(!info.hasVideo)throw Error("Blu-ray playlist has no video");
  verifyDVD(source);if(win.isDestroyed())return null;
  dvdGrants.set(source.id,source);while(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
  return blurayResult(source,info);
 }finally{dvdPicking=false;}
}
// Change titles on the already-authorized disc without a second file picker.
async function changeDVD(win,id,title,chapter,angle){
  if(dvdPicking)throw Error("DVD selection already open");
  if(!Number.isInteger(title)||title<1||title>99||!Number.isInteger(chapter)||chapter<1||chapter>999||
     !Number.isInteger(angle)||angle<1||angle>9)throw Error("Invalid DVD title selection");
  const previous=await resolvePlaybackSource({kind:"dvd",id});
  if(previous.bluray||previous.audioCD||previous.legacyVideoCD)throw Error("Use the appropriate disc selection");
  if(dvdPicking)throw Error("DVD selection already open");
  dvdPicking=true;
  try{
    const source={...previous,dvdMenu:null,id:"dvd:"+crypto.randomBytes(24).toString("hex"),title,chapter,angle};
    verifyDVD(source);
    const titles=await dvdDiscTitles(source),entry=titles.find(row=>row.title===title);
    if(titles.length&&(!entry||(entry.chapters&&chapter>entry.chapters)||(entry.angles&&angle>entry.angles)))throw Error("Selected title, chapter or angle is not on this disc");
    const info=await probe(source);
    if(!info.hasVideo)throw Error("DVD title has no video");
    verifyDVD(source);
    if(!win||win.isDestroyed())return null;
    dvdGrants.set(source.id,source);
    if(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
    return {id:source.id,name:source.folder?path.basename(path.dirname(source.path)):path.basename(source.path),title,chapter,angle,titles};
  }finally{dvdPicking=false;}
}
// Read authored menu directories without interpreting disc VM commands.
function dvdMenuTable(table,vts){
 if(table.length<8)return [];
 const count=table.readUInt16BE(0),limit=table.readUInt32BE(4)+1;
 if(count<1||count>99||limit>table.length||limit<8+8*count)return [];
 const rows=[];
 for(let u=0;u<count;u++){
  const ptr=8+u*8,lang=table.toString("ascii",ptr,ptr+2),base=table.readUInt32BE(ptr+4);
  if(base<8+count*8||base+8>limit)continue;
  const n=table.readUInt16BE(base),end=base+table.readUInt32BE(base+4)+1;
  if(!n||n>2048||end>limit||end<base+8+8*n)continue;
  for(let j=0;j<n&&rows.length<512;j++){
   const entry=base+8+j*8,pgc=base+table.readUInt32BE(entry+4);
   if(pgc<base+8+8*n||pgc+236>end)continue;
   const programs=table[pgc+2],cells=table[pgc+3];if(!programs||!cells||programs>cells)continue;
   const type=table[entry]&128?table[entry]&15:0;
   rows.push({vts,lu:u+1,pgc:j+1,pg:1,programs,language:/^[a-z]{2}$/.test(lang)?lang:"",type:[2,3,4,5,6,7].includes(type)?type:0});
  }
 }
 return rows;
}
function dvdFolderMenus(source){
 if(!source.folder||source.bluray||source.audioCD||source.legacyVideoCD)return [];
 verifyDVD(source);const rows=[];
 for(const name of fs.readdirSync(source.path).filter(n=>/^VIDEO_TS\.IFO$|^VTS_[0-9]{2}_0\.IFO$/i.test(n)).sort().slice(0,100)){
  let fd;
  try{
   const vts=/^VTS_(\d{2})/i.test(name)?Number(name.slice(4,6)):0;
   fd=fs.openSync(path.join(source.path,name),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
   const st=fs.fstatSync(fd);if(!st.isFile()||st.size<2048||st.size>16*1024*1024)continue;
   const h=Buffer.alloc(2048);if(fs.readSync(fd,h,0,h.length,0)!==h.length||h.toString("ascii",0,12)!==(vts?"DVDVIDEO-VTS":"DVDVIDEO-VMG"))continue;
   const off=h.readUInt32BE(vts?0xd0:0xc8)*2048;if(off<2048||off+8>st.size)continue;
   const head=Buffer.alloc(8);if(fs.readSync(fd,head,0,8,off)!==8)continue;
   const len=head.readUInt32BE(4)+1;if(len<8||len>1024*1024||off+len>st.size)continue;
   const body=Buffer.alloc(len);if(fs.readSync(fd,body,0,len,off)!==len)continue;
   rows.push(...dvdMenuTable(body,vts));if(rows.length>=512)break;
  }catch(_){}finally{if(fd!==undefined)try{fs.closeSync(fd);}catch(_){}}
 }
 return rows.slice(0,512);
}
async function dvdMenuList(id){
 const source=await resolvePlaybackSource({kind:"dvd",id});return source.folder?dvdFolderMenus(source):(await dvdNativeDirectory(source,true)).menus;
}
function validDVDMenu(m){return m&&[m.lu,m.vts,m.pgc,m.pg].every(Number.isInteger)&&m.lu>=1&&m.lu<=99&&m.vts>=0&&m.vts<=99&&m.pgc>=1&&m.pgc<=65535&&m.pg>=1&&m.pg<=255;}
async function previewDVDMenu(win,id,menu,language){
 if(!validDVDMenu(menu))throw Error("Invalid DVD menu coordinates");
 if(dvdPicking)throw Error("Disc selection already open");
 const previous=await resolvePlaybackSource({kind:"dvd",id});
 if(previous.bluray||previous.audioCD||previous.legacyVideoCD)throw Error("Open a DVD first");
 if(dvdPicking)throw Error("Disc selection already open");
 dvdPicking=true;
 try{
  const source={...previous,id:"dvd:"+crypto.randomBytes(24).toString("hex"),dvdMenu:{lu:menu.lu,vts:menu.vts,pgc:menu.pgc,pg:menu.pg}};
  verifyDVD(source);
  const directory=source.folder?{menus:dvdFolderMenus(source),titles:dvdFolderTitles(source)}:await dvdNativeDirectory(source,true);
  if(directory.menus.length&&!directory.menus.some(r=>r.lu===menu.lu&&r.vts===menu.vts&&r.pgc===menu.pgc&&menu.pg<=r.programs))throw Error("Menu program not found on this disc");
  const info=await probe(source);if(!info.hasVideo)throw Error("No DVD menu video");
  verifyDVD(source);if(win.isDestroyed())return null;
  dvdGrants.set(source.id,source);while(dvdGrants.size>64)dvdGrants.delete(dvdGrants.keys().next().value);
  return {id:source.id,name:language==="ru"?"Предпросмотр меню ДВД":"DVD menu preview",dvdMenu:true,menuCoordinates:{lu:menu.lu,vts:menu.vts,pgc:menu.pgc,pg:menu.pg},title:source.title,chapter:source.chapter,angle:source.angle,titles:directory.titles};
 }finally{dvdPicking=false;}
}

function validDVDStill(r){return typeof r.still==="boolean"&&(r.stillRemainingMs===null||(r.still&&Number.isInteger(r.stillRemainingMs)&&r.stillRemainingMs>=0&&r.stillRemainingMs<=254000));}
function validDVDHighlight(r){
 const h=r.highlight;
 if(r.moving!==undefined&&typeof r.moving!=="boolean")return false;
 if(r.moving===true)return h===null&&r.still===false&&typeof r.image==="string"&&r.image.length>4&&r.image.startsWith("/9j/");
 if(h===null)return r.still===true;
 return !!h&&Number.isInteger(h.button)&&h.button>=1&&h.button<=36&&[h.x,h.y,h.width,h.height].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&h.width>0&&h.height>0&&h.x+h.width<=1.00001&&h.y+h.height<=1.00001;
}
function validDVDMotion(r){return (r.displayAspect===null||r.displayAspect==="4:3"||r.displayAspect==="16:9")&&(r.clip===undefined||typeof r.clip==="string"&&r.clip.length<=1266668&&(r.clip===""||r.clip.length%4===0&&/^GkXfo[A-Za-z0-9+/]*={0,2}$/.test(r.clip)));}
function validBDPreview(r){
 const optional=(n,max,min=0)=>n===null||Number.isInteger(n)&&n>=min&&n<=max;
 const encoded=(s,max,prefix)=>typeof s==="string"&&s.length<=max&&(s===""||s.length%4===0&&s.startsWith(prefix)&&/^[A-Za-z0-9+/]+={0,2}$/.test(s));
 return r.kind==="bd-preview"&&optional(r.playlist,99999)&&optional(r.chapter,999,1)&&optional(r.angle,9,1)&&
 (r.position===undefined||r.position===null||r.playlist!==null&&Number.isFinite(r.position)&&r.position>=0&&r.position<=86400)&&
 ["still","releasable","pointer","menuVisible","partial"].every(k=>typeof r[k]==="boolean")&&(!r.releasable||r.still)&&(r.stillRemainingMs===null||r.releasable&&Number.isInteger(r.stillRemainingMs)&&r.stillRemainingMs>=0&&r.stillRemainingMs<=300000)&&encoded(r.image,533336,"/9j/")&&encoded(r.overlay,1200000,"iVBORw0KGgo")&&(r.clip===undefined||encoded(r.clip,1200000,"GkXfo"));
}
let dvdVM=null;
let dvdVMGeneration=0;
function closeDVDVM(){
 dvdVMGeneration++;
 const s=dvdVM;dvdVM=null;if(!s)return;
 clearTimeout(s.idle);clearTimeout(s.timer);
 s.pending?.reject(Error("DVD menu session closed"));s.pending=null;
 try{s.child.kill("SIGKILL");}catch(_){}
}
function nativeDVDVM(source,owner){
 const child=spawn(binary("python3"),["-I",path.join(app.getAppPath(),"docs",source.bluray?"bluray-hdmv-session.py":"dvdnav-session.py"),source.path,path.join(app.getAppPath(),"lib"),binary("ffmpeg")],{stdio:["pipe","pipe","pipe"],env:codecEnvironment(),windowsHide:true});
 const s={source,owner,child,pending:null,buffer:"",idle:null,timer:null};dvdVM=s;
 const fail=()=>{if(dvdVM===s)closeDVDVM();};
 child.once("error",fail);child.once("exit",fail);child.stdin.on("error",fail);child.stderr.resume();
 child.stdout.setEncoding("utf8");child.stdout.on("data",chunk=>{
  if(dvdVM!==s)return;
  s.buffer+=chunk;if(s.buffer.length>(s.source.bluray?3100000:2050000)){fail();return;}
  const end=s.buffer.indexOf("\n");if(end<0)return;
  const line=s.buffer.slice(0,end);s.buffer=s.buffer.slice(end+1);
  if(!s.pending||s.buffer.length){fail();return;}
  const pending=s.pending;s.pending=null;clearTimeout(s.timer);
  let idleMs=120000;
  try{
   const msg=JSON.parse(line);
   if(msg.ok!==true)throw Error(String(msg.error||"DVD menu command failed").slice(0,240));
   verifyDVD(s.source);
   const r=msg.result;
   if(s.source.bluray){if(!r||!validBDPreview(r))throw Error("Invalid Blu-ray preview result");if(r.stillRemainingMs!==null)idleMs=Math.max(idleMs,r.stillRemainingMs+30000);pending.resolve(r);s.idle=setTimeout(fail,idleMs);return;}
   if(!r||!["menu","title","end"].includes(r.kind))throw Error("Invalid DVD menu result");
   if(r.kind==="menu"){
    if(!validDVDHighlight(r)||!validDVDStill(r)||!validDVDMotion(r)||typeof r.image!=="string"||r.image.length>670000||!/^[A-Za-z0-9+/=]*$/.test(r.image))throw Error("Invalid DVD menu snapshot");
   }
   if(r.kind==="title"&&(!Number.isInteger(r.title)||r.title<1||r.title>99||!Number.isInteger(r.chapter)||r.chapter<1||r.chapter>999||r.angle!==undefined&&(!Number.isInteger(r.angle)||r.angle<1||r.angle>9)))throw Error("Invalid DVD title");
   if(r.kind==="menu"&&r.stillRemainingMs!==null)idleMs=Math.max(idleMs,r.stillRemainingMs+30000);
   pending.resolve(r);
  }catch(error){pending.reject(error);}
  s.idle=setTimeout(fail,idleMs);
 });
 return s;
}
const bdVMCommands=new Set(["bd-start","bd-top","bd-popup","bd-up","bd-down","bd-left","bd-right","bd-enter","bd-red","bd-green","bd-yellow","bd-blue","bd-refresh","bd-continue","bd-still-tick","bd-click","bd-hover","bd-motion",...Array.from({length:10},(_,n)=>"bd-digit-"+n)]);
const dvdVMMenuActions=new Set(["first-play","root","title-menu","subtitle-menu","audio-menu","angle-menu","chapter-menu"]);
async function dvdVMCommand(event,id,command){
 if(!onlyWindow(event))throw Error("Rejected DVD menu request");
 const action=command?.action;
 if(action==="close"){if(!dvdVM||dvdVM.owner===event.sender)closeDVDVM();return null;}
 if(!bdVMCommands.has(action)&&!dvdVMMenuActions.has(action)&&!["up","down","left","right","activate","mouse","mouse-select","resume-menu","go-up","refresh","skip-still","still-tick","motion"].includes(action))throw Error("Invalid DVD menu command");
 const generation=dvdVMGeneration;
 const source=await resolvePlaybackSource({kind:"dvd",id});
 if(generation!==dvdVMGeneration||!onlyWindow(event))throw Error("Disc navigation request cancelled");
 if(Boolean(source.bluray)!==bdVMCommands.has(action)||source.audioCD||source.legacyVideoCD||process.platform!=="linux")throw Error("Select the matching Linux optical disc source");
 if(dvdVM?.pending)throw Error("DVD menu is busy");
 if(!dvdVM||dvdVM.source!==source||dvdVM.owner!==event.sender){
  if(!dvdVMMenuActions.has(action)&&action!=="bd-start")throw Error("Disc menu session expired; reopen the menu");
  closeDVDVM();nativeDVDVM(source,event.sender);
 }
 const s=dvdVM;verifyDVD(source);clearTimeout(s.idle);
 const request={action,title:source.title||1};
 if(action==="mouse"||action==="mouse-select"||action==="bd-click"||action==="bd-hover"){
  if(![command.x,command.y].every(x=>Number.isFinite(x)&&x>=0&&x<1))throw Error("Invalid DVD menu pointer");
  request.x=command.x;request.y=command.y;
 }
 return new Promise((resolve,reject)=>{
  s.pending={resolve,reject};s.timer=setTimeout(()=>{if(dvdVM===s)closeDVDVM();},action==="motion"||source.bluray?35000:25000);
  s.child.stdin.write(JSON.stringify(request)+"\n",error=>{if(error&&dvdVM===s)closeDVDVM();});
 });
}

/* Continuous optical playback delegates authored navigation, A/V clock,
 * overlays and rendering to the complete system LibVLC 3 runtime.
 * X11 child drawable only; never launch an external VLC application.
 */
let continuousDisc=null,continuousDiscGeneration=0;
function closeContinuousDisc(){
 continuousDiscGeneration++;
 const s=continuousDisc;continuousDisc=null;if(!s)return;
 clearTimeout(s.timer);clearTimeout(s.watchdog);
 if(s.frame){closeFrameMailbox(s.frame);s.frame=null;}
 if(s.pending){s.pending.reject(Error("Continuous disc session closed"));s.pending=null;}
 try{s.child.stdin.end(JSON.stringify({action:"close"})+"\n");}catch(_){}
 const kill=setTimeout(()=>{if(s.child.exitCode===null&&s.child.signalCode===null)s.child.kill("SIGKILL");},1000);kill.unref?.();
}
function discRect(rect){
 return Array.isArray(rect)&&rect.length===4&&rect.every(Number.isFinite)&&rect[0]>=0&&rect[1]>=0&&rect[2]>0&&rect[3]>0&&rect[0]+rect[2]<=1.00001&&rect[1]+rect[3]<=1.00001;
}
function opticalReply(line){
 let msg;try{msg=JSON.parse(line);}catch(_){throw Error("Malformed native worker reply");}
 if(!msg||typeof msg!=="object"||Array.isArray(msg)||typeof msg.ok!=="boolean")throw Error("Invalid native worker reply");
 if(!msg.ok){if(typeof msg.error!=="string"||!msg.error.trim())throw Error("Invalid native worker error");return {error:msg.error.slice(0,240)};}
 if(!msg.result||typeof msg.result!=="object"||Array.isArray(msg.result))throw Error("Invalid native worker result");
 return {result:msg.result};
}
function discRPC(s,cmd){
 if(continuousDisc!==s||s.pending)return Promise.reject(Error("Continuous disc session busy or closed"));
 clearTimeout(s.watchdog);
 return new Promise((resolve,reject)=>{
  s.pending={resolve,reject};
  s.timer=setTimeout(()=>{if(continuousDisc===s)closeContinuousDisc();},15000);
  try{s.child.stdin.write(JSON.stringify(cmd)+"\n",error=>{if(error&&continuousDisc===s)closeContinuousDisc();});}
  catch(_){if(continuousDisc===s)closeContinuousDisc();}
 });
}
function opticalX11Ready(platform,env){
 return platform==="linux"&&Boolean(env.DISPLAY)&&!env.WAYLAND_DISPLAY&&(!env.XDG_SESSION_TYPE||env.XDG_SESSION_TYPE==="x11");
}
function opticalRuntimeEnv(){
 const env={...process.env,LC_ALL:"C"};
 for(const key of ["LD_PRELOAD","LD_AUDIT","LD_LIBRARY_PATH","VLC_PLUGIN_PATH","VLC_DATA_PATH","PYTHON_VLC_LIB_PATH","PYTHON_VLC_MODULE_PATH","PYTHONPATH","PYTHONHOME"])delete env[key];
 const base=app.getAppPath(),root=path.join(base,"vlc-runtime");
 const privateCore=path.join(root,"lib","libvlc.so.5"),plugins=path.join(root,"plugins");
 if(fs.existsSync(root)){
  if(!fs.existsSync(privateCore)||!fs.existsSync(path.join(root,"lib","libvlccore.so.9"))||!fs.existsSync(plugins))throw Error("Incomplete bundled LibVLC runtime");
  env.LD_LIBRARY_PATH=path.join(root,"lib")+path.delimiter+path.join(base,"lib");
  env.PYTHON_VLC_LIB_PATH=privateCore;env.PYTHON_VLC_MODULE_PATH=plugins;env.VLC_PLUGIN_PATH=plugins;
 }else env.LD_LIBRARY_PATH=path.join(base,"lib"); // legacy installed-runtime compatibility only
 return env;
}
let opticalProbe=null;
async function continuousDiscProbe(event){
 if(!onlyWindow(event))throw Error("Rejected optical runtime probe");
 if(!opticalX11Ready(process.platform,process.env))return {available:false,reason:"Continuous optical playback requires Linux X11."};
 if(!opticalProbe)opticalProbe=(async()=>{
  try{
   const output=await processOutput(binary("python3"),["-I",path.join(app.getAppPath(),"docs","continuous-disc-vlc.py"),"--probe"],8000,8192,opticalRuntimeEnv());
   const msg=JSON.parse(output);
   if(msg.ok!==true)return {available:false,reason:String(msg.error||"LibVLC initialization failed").slice(0,240)};
   const r=msg.result;
   if(!r||typeof r.version!=="string"||!r.version.startsWith("3.")||r.version.length>120||r.binding!=="3.0.21203")return {available:false,reason:"Unexpected LibVLC runtime or binding."};
   return {available:true,version:r.version,binding:r.binding};
  }catch(_){return {available:false,reason:"LibVLC 3.x runtime or its system plugins could not initialize."};}
 })().finally(()=>{opticalProbe=null;});
 return opticalProbe;
}
async function continuousDiscStart(event,id,rect){
 if(!onlyWindow(event)||!discRect(rect)||continuousDisc)throw Error("Invalid continuous disc request");
 if(!opticalX11Ready(process.platform,process.env))throw Error("Continuous native disc playback currently requires an X11 desktop session.");
 const generation=++continuousDiscGeneration;
 const source=await resolvePlaybackSource({kind:"dvd",id});
 if(generation!==continuousDiscGeneration||!onlyWindow(event))throw Error("Continuous disc request cancelled");
 if(source.audioCD||source.legacyVideoCD||continuousDisc)throw Error("Select a DVD or Blu-ray video disc");
 verifyDVD(source);
 return continuousSessionStart(event,source,rect);
}
// Direct local native playback: a bounded signature check on the opened
// regular descriptor. Reject playlists, disc images, URLs and mismatches.
// This is a container sanity check, not a guarantee of decodability.
function nativeAnnexB(b,hevc){
 // Bounded header evidence: a parameter set with payload, not merely a start code.
 const limit=Math.min(b.length,4096);
 for(let i=0;i+5<limit;i++){
  if(b[i]!==0||b[i+1]!==0)continue;
  let j=b[i+2]===1?i+3:b[i+2]===0&&b[i+3]===1?i+4:-1;
  if(j<0||j+2>=limit||(b[j]&128))continue;
  if(hevc){const kind=(b[j]>>1)&63;if([32,33,34].includes(kind)&&(b[j+1]&7)!==0&&j+3<limit)return true;}
  else if((b[j]&31)===7&&(b[j]&96)!==0&&j+3<limit)return true;
 }
 return false;
}
function nativeTransportPacketSize(b){
 // Three aligned sync bytes: standard TS, M2TS with time prefix, RS-protected broadcast TS.
 for(const [offset,stride] of [[0,188],[4,192],[0,204]]){
  if(b.length>offset+2*stride&&[0,1,2].every(i=>b[offset+i*stride]===0x47))return stride;
 }
 return null;
}
function nativeContainer(ext,b){
 const at=(i,v)=>b.length>=i+v.length&&b.subarray(i,i+v.length).equals(Buffer.from(v,"hex"));
 const ascii=(i,s)=>b.length>=i+s.length&&b.toString("ascii",i,i+s.length)===s;
 switch(ext){
  case ".mkv":case ".webm":return at(0,"1a45dfa3")?"ebml":null;
  case ".mp4":case ".m4v":case ".mov":case ".3gp":case ".3g2":
   return b.length>=12&&b.readUInt32BE(0)>=8&&["ftyp","moov","mdat","wide","free","skip"].some(x=>ascii(4,x))?"isobmff":null;
  case ".avi":case ".divx":return ascii(0,"RIFF")&&ascii(8,"AVI ")?"avi":null;
  case ".ogv":case ".ogg":return ascii(0,"OggS")&&b.length>=27&&b[4]===0?"ogg":null;
  case ".flv":return ascii(0,"FLV")&&b.length>=9&&b[3]===1&&(b[4]&1)!==0&&b.readUInt32BE(5)>=9?"flv":null;
  case ".wmv":case ".asf":return at(0,"3026b2758e66cf11a6d900aa0062ce6c")?"asf":null;
  case ".mpg":case ".mpeg":case ".vob":return at(0,"000001ba")?"mpeg-ps":null;
  case ".ts":case ".mts":case ".m2ts":case ".m2t":
   return nativeTransportPacketSize(b)?"mpeg-ts":null;
  case ".mxf":return at(0,"060e2b34020501010d010201")?"mxf":null;
  case ".rm":case ".rmvb":return ascii(0,".RMF")&&b.length>=10&&b.readUInt32BE(4)>=10?"realmedia":null;
  case ".nut":return b.length>=25&&b.subarray(0,25).equals(Buffer.from("nut/multimedia container\0","ascii"))?"nut":null;
  case ".ivf":return b.length>=32&&ascii(0,"DKIF")&&b.readUInt16LE(4)===0&&b.readUInt16LE(6)===32&&["VP80","VP90","AV01"].some(x=>ascii(8,x))&&b.readUInt16LE(12)>0&&b.readUInt16LE(14)>0?"ivf":null;
  case ".y4m":return ascii(0,"YUV4MPEG2 ")&&b.indexOf(10,10)>10?"y4m":null;
  case ".fli":case ".flc":return b.length>=128&&[0xaf11,0xaf12].includes(b.readUInt16LE(4))&&b.readUInt32LE(0)>=128&&b.readUInt16LE(8)>0&&b.readUInt16LE(10)>0?"flic":null;
  case ".ogm":return ascii(0,"OggS")&&b.length>=27&&b[4]===0?"ogg":null;
  case ".m2v":case ".mpv":return at(0,"000001b3")&&b.length>=8?"mpeg-video":null;
  case ".h264":case ".264":case ".avc":return nativeAnnexB(b,false)?"h264-annex-b":null;
  case ".h265":case ".265":case ".hevc":return nativeAnnexB(b,true)?"hevc-annex-b":null;
  default:return null;
 }
}
function openDirectVideo(file){
 if(typeof file!=="string"||!/\.(mkv|webm|mp4|m4v|mov|3gp|3g2|avi|divx|ogv|ogg|flv|wmv|asf|mpg|mpeg|vob|ts|mts|m2ts|m2t|mxf|rm|rmvb|nut|ivf|y4m|fli|flc|ogm|m2v|mpv|h264|264|avc|h265|265|hevc)$/i.test(file))throw Error("Select a supported local video container");
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{
  const stat=fs.fstatSync(fd),header=Buffer.alloc(4096);
  if(!stat.isFile())throw Error("Selected source is not a regular file");
  const count=fs.readSync(fd,header,0,header.length,0);
  const container=nativeContainer(/\.[^.]+$/.exec(file)[0].toLowerCase(),header.subarray(0,count));
  if(!container)throw Error("Selected file does not match its supported container");
  return {fd,container};
 }catch(error){fs.closeSync(fd);throw error;}
}
// Audio-only direct preview never creates a drawable or a video mailbox.
// Extension and bounded magic bytes must agree; playlists and arbitrary URLs
// are intentionally excluded. LibVLC still performs actual format probing.
function nativeDtsHeader(b){
 if(b.length<12)return false;
 const sync=[0x7f,0xfe,0x80,0x01];
 const le=[0xfe,0x7f,0x01,0x80],be14=[0x1f,0xff,0xe8,0x00],le14=[0xff,0x1f,0x00,0xe8];
 const starts=p=>p.every((x,i)=>b[i]===x);
 return starts(sync)||starts(le)||starts(be14)&&(b[4]&0xf0)===0xf0||starts(le14)&&(b[5]&0xf0)===0xf0;
}
function nativeAdts(b){
 if(b.length<7||b[0]!==255||(b[1]&0xf6)!==0xf0||((b[2]>>2)&15)>12)return false;
 const length=((b[3]&3)<<11)|(b[4]<<3)|(b[5]>>5),header=b[1]&1?7:9;
 return length>=header+1&&b.length>=header;
}
function nativeLoas(b){
 if(b.length<4||b[0]!==0x56||(b[1]&0xe0)!==0xe0)return false;
 return ((b[1]&31)<<8|b[2])>0;
}
function nativeAudioContainer(ext,b){
 const ascii=(i,s)=>b.length>=i+s.length&&b.toString("ascii",i,i+s.length)===s;
 const mpeg=b.length>=4&&b[0]===0xff&&(b[1]&0xe0)===0xe0&&(b[1]&0x18)!==0x08&&(b[1]&6)!==0&&(b[2]&0xf0)!==0xf0&&(b[2]&0x0c)!==0x0c;
 const id3=b.length>=10&&ascii(0,"ID3")&&[2,3,4].includes(b[3])&&b.subarray(6,10).every(v=>v<128);
 switch(ext){
  case ".mp3":case ".mp2":case ".mp1":case ".mpa":return mpeg||id3?"mpeg-audio":null;
  case ".flac":return ascii(0,"fLaC")?"flac":null;
  case ".wav":case ".wave":return (ascii(0,"RIFF")||ascii(0,"RF64"))&&ascii(8,"WAVE")?"wave":null;
  case ".rf64":return b.length>=12&&ascii(0,"RF64")&&b.readUInt32LE(4)===0xffffffff&&ascii(8,"WAVE")?"wave":null;
  case ".w64":return b.length>=40&&b.subarray(0,16).equals(Buffer.from("726966662e91cf11a5d628db04c10000","hex"))&&b.readBigUInt64LE(16)>=40n&&b.subarray(24,40).equals(Buffer.from("77617665f3acd3118cd100c04f8edb8a","hex"))?"wave64":null;
  case ".aif":case ".aiff":case ".aifc":return ascii(0,"FORM")&&(ascii(8,"AIFF")||ascii(8,"AIFC"))?"aiff":null;
  case ".oga":case ".ogg":case ".opus":case ".spx":return ascii(0,"OggS")&&b.length>=27&&b[4]===0?"ogg-audio":null;
  case ".m4a":case ".m4b":case ".m4p":case ".m4r":return b.length>=12&&b.readUInt32BE(0)>=8&&["ftyp","moov","mdat","free","wide"].some(x=>ascii(4,x))?"isobmff-audio":null;
  case ".aac":return nativeAdts(b)||id3?"aac":null;
  case ".adts":return nativeAdts(b)?"aac":null;
  case ".loas":case ".latm":return nativeLoas(b)?"aac-loas":null;
  case ".wma":return b.length>=16&&b.subarray(0,16).equals(Buffer.from("3026b2758e66cf11a6d900aa0062ce6c","hex"))?"asf-audio":null;
  case ".ape":return ascii(0,"MAC ")?"ape":null;
  case ".wv":return ascii(0,"wvpk")?"wavpack":null;
  case ".au":case ".snd":return ascii(0,".snd")&&b.length>=24?"au":null;
  // Bounded container headers only: the isolated VLC demuxer still decides
  // whether each selected stream is actually playable.
  case ".mka":return b.length>=4&&b.subarray(0,4).equals(Buffer.from("1a45dfa3","hex"))?"matroska-audio":null;
  case ".caf":return b.length>=8&&ascii(0,"caff")&&b.readUInt16BE(4)===1?"caf":null;
  case ".tta":return b.length>=22&&ascii(0,"TTA1")?"tta":null;
  case ".tak":return b.length>=8&&ascii(0,"tBaK")?"tak":null;
  case ".voc":return b.length>=26&&b.subarray(0,20).equals(Buffer.from("Creative Voice File\x1a","ascii"))&&b.readUInt16LE(20)>=26?"voc":null;
  case ".amr":return b.length>=6&&b.subarray(0,6).equals(Buffer.from("#!AMR\n"))?"amr-nb":null;
  case ".awb":return b.length>=9&&b.subarray(0,9).equals(Buffer.from("#!AMR-WB\n"))?"amr-wb":null;
  // DSD and historical tracker containers have explicit local signatures.
  // Admission is not a decoder guarantee; the private LibVLC probe still decides.
  case ".dsf":return b.length>=80&&ascii(0,"DSD ")&&b.readBigUInt64LE(4)===28n&&b.readBigUInt64LE(12)>=80n&&ascii(28,"fmt ")&&b.readBigUInt64LE(32)===52n&&b.readUInt32LE(40)===1&&b.readUInt32LE(52)>0&&b.readUInt32LE(56)>0&&[1,8].includes(b.readUInt32LE(60))?"dsf":null;
  case ".dff":return b.length>=16&&ascii(0,"FRM8")&&b.readBigUInt64BE(4)>=4n&&ascii(12,"DSD ")?"dsdiff":null;
  case ".mpc":case ".mp+":case ".mpp":
   return b.length>=8&&(ascii(0,"MPCK")||ascii(0,"MP+")&&(b[3]&15)===7)?"musepack":null;
  case ".xm":return b.length>=80&&ascii(0,"Extended Module: ")&&b[37]===0x1a&&b.readUInt16LE(58)===0x0104&&b.readUInt32LE(60)>=20&&b.readUInt16LE(68)>0&&b.readUInt16LE(68)<=64?"xm":null;
  case ".it":return b.length>=192&&ascii(0,"IMPM")&&b.readUInt16LE(32)>0?"it":null;
  case ".s3m":return b.length>=96&&b[28]===0x1a&&b[29]===0x10&&ascii(44,"SCRM")&&b.readUInt16LE(32)>0?"s3m":null;
  case ".mod":return b.length>=1084&&b[950]>0&&b[950]<=128&&["M.K.","M!K!","4CHN","6CHN","8CHN","FLT4","FLT8"].some(s=>ascii(1080,s))?"mod":null;
  case ".dts":return nativeDtsHeader(b)?"dts-core":null;
  case ".ac3":case ".eac3":case ".ec3":{
   if(b.length<7||b[0]!==0x0b||b[1]!==0x77)return null;
   const bsid=b[5]>>3;
   if(ext===".ac3")return bsid<=10&&(b[4]>>6)!==3&&(b[4]&63)<=37?"ac3":null;
   return bsid>=11&&bsid<=16&&(b[2]>>6)!==3&&((((b[2]&7)<<8)|b[3])+1)*2>=7?"eac3":null;
  }
  default:return null;
 }
}
function openDirectAudio(file){
 if(typeof file!=="string"||!/\.(mp3|mp2|mp1|mpa|flac|wav|wave|rf64|w64|aif|aiff|aifc|oga|ogg|opus|spx|m4a|m4b|m4p|m4r|aac|adts|loas|latm|wma|ape|wv|au|snd|mka|caf|tta|tak|voc|amr|awb|ac3|eac3|ec3|dts|dsf|dff|mpc|mp\+|mpp|xm|it|s3m|mod)$/i.test(file))throw Error("Select a supported local audio file");
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{
  if(!fs.fstatSync(fd).isFile())throw Error("Selected source is not a regular file");
  const header=Buffer.alloc(4096),count=fs.readSync(fd,header,0,header.length,0);
  const container=nativeAudioContainer(/\.[^.]+$/.exec(file)[0].toLowerCase(),header.subarray(0,count));
  if(!container)throw Error("Selected file does not match its supported audio container");
  return {fd,container};
 }catch(error){fs.closeSync(fd);throw error;}
}
async function continuousFileStart(event,value,rect){
 if(!onlyWindow(event)||!discRect(rect)||continuousDisc)throw Error("Invalid native file request");
 if(!opticalX11Ready(process.platform,process.env))throw Error("Native file rendering currently requires Linux X11");
 if(!fs.existsSync(path.join(app.getAppPath(),"vlc-runtime","MANIFEST.json")))throw Error("Private LibVLC runtime not packaged");
 if(typeof value!=="string"&&value?.kind!=="native")throw Error("Select a local file");
 const generation=++continuousDiscGeneration;
 const file=await resolveSource(value,checkVideo);
 if(generation!==continuousDiscGeneration||!onlyWindow(event)||continuousDisc)throw Error("Native file request cancelled");
 const {fd,container}=openDirectVideo(file);
 try{return continuousSessionStart(event,{directFile:true,container},rect,fd);}
 finally{fs.closeSync(fd);}
}

// A bounded, unlinked local mailbox; the renderer never receives its path or fd.
function memoryFrameSize(width,height){
 return Number.isInteger(width)&&Number.isInteger(height)&&width>=16&&width<=1280&&height>=16&&height<=720&&width%8===0;
}
function openFrameMailbox(width,height){
 if(!memoryFrameSize(width,height))throw Error("Unsupported native frame dimensions");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-vlc-frame-")),name=path.join(dir,"frame");
 let fd;
 try{
  fd=fs.openSync(name,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_RDWR,0o600);
  fs.ftruncateSync(fd,16+width*height*4);
  fs.unlinkSync(name);
  return {fd,width,height,length:width*height*4,last:0n,lastRead:0n,busy:false,closing:false};
 }catch(error){if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(name);}catch(_){}throw error;}
 finally{fs.rmdirSync(dir);}
}
// One asynchronous frame read per mailbox. Defer closing the descriptor
// until all reads settle: a cancelled read must never touch a reused fd.
function closeFrameMailbox(frame){
 frame.closing=true;
 if(frame.busy||frame.fd===null)return;
 const fd=frame.fd;frame.fd=null;
 fs.close(fd,()=>{});
}
function readFrameBytes(fd,buffer,position){
 return new Promise((resolve,reject)=>fs.read(fd,buffer,0,buffer.length,position,(error,count)=>error?reject(error):resolve(count)));
}
async function readNativeFrame(frame){
 const now=process.hrtime.bigint();
 if(frame.closing||frame.fd===null||frame.busy||(frame.lastRead!==0n&&now-frame.lastRead<30000000n))return null;
 frame.busy=true;frame.lastRead=now;
 try{
  const fd=frame.fd,header=Buffer.alloc(8);
  if(await readFrameBytes(fd,header,0)!==8||frame.closing)return null;
  const seq=header.readBigUInt64LE();
  if(seq===0n||seq%2n||seq<=frame.last)return null;
  // This allocation belongs to exactly one transfer. Never mutate a buffer
  // which Electron may still be serialising for the renderer.
  const pixels=Buffer.allocUnsafe(frame.length);
  if(await readFrameBytes(fd,pixels,16)!==pixels.length||frame.closing)return null;
  if(await readFrameBytes(fd,header,0)!==8||frame.closing||header.readBigUInt64LE()!==seq)return null;
  frame.last=seq;
  return {width:frame.width,height:frame.height,format:"BGRX",sequence:seq.toString(),pixels:new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength)};
 }finally{
  frame.busy=false;
  if(frame.closing)closeFrameMailbox(frame);
 }
}
async function continuousMemoryProbe(event){
 if(!onlyWindow(event)||process.platform!=="linux")return {available:false,reason:"Native Linux playback unavailable"};
 if(!fs.existsSync(path.join(app.getAppPath(),"vlc-runtime","MANIFEST.json")))return {available:false,reason:"Private LibVLC runtime not packaged"};
 try{
  const output=await processOutput(binary("python3"),["-I",path.join(app.getAppPath(),"docs","continuous-disc-vlc.py"),"--probe"],8000,8192,opticalRuntimeEnv());
  const msg=JSON.parse(output);
  if(msg.ok!==true||!msg.result?.version?.startsWith("3.")||msg.result.binding!=="3.0.21203")return {available:false,reason:"Private LibVLC initialization failed"};
  return {available:true,version:msg.result.version};
 }catch(_){return {available:false,reason:"Private LibVLC initialization failed"};}
}
// Explicit native preparse: one bounded worker, no playback or remote metadata.
let nativeFileProbeBusy=false;
async function continuousFileInformation(event,value){
 if(!onlyWindow(event)||process.platform!=="linux"||nativeFileProbeBusy||continuousDisc)throw Error("Native file information unavailable");
 if(!fs.existsSync(path.join(app.getAppPath(),"vlc-runtime","MANIFEST.json")))throw Error("Private LibVLC runtime not packaged");
 if(typeof value!=="string"&&value?.kind!=="native")throw Error("Select a local file");
 nativeFileProbeBusy=true;let fd,child;
 try{
  const file=await resolveSource(value,checkVideo);
  if(!onlyWindow(event)||continuousDisc)throw Error("Native file information cancelled");
  try{fd=openDirectVideo(file).fd;}catch(videoError){try{fd=openDirectAudio(file).fd;}catch(_){throw videoError;}}
  const env=opticalRuntimeEnv();
  const data=await new Promise((resolve,reject)=>{
   child=spawn(binary("python3"),["-I",path.join(app.getAppPath(),"docs","continuous-disc-vlc.py"),"--inspect-fd"],{stdio:["ignore","pipe","ignore",fd],env,shell:false});
   let output="",finished=false;
   const finish=(error,result)=>{if(finished)return;finished=true;clearTimeout(timer);if(error){try{child.kill("SIGKILL");}catch(_){}reject(error);}else resolve(result);};
   const timer=setTimeout(()=>finish(Error("Native file information timed out")),8000);
   child.stdout.setEncoding("utf8");
   child.stdout.on("data",chunk=>{output+=chunk;if(output.length>65536)finish(Error("Native file information exceeds limit"));});
   child.on("error",error=>finish(error));
   child.on("close",code=>{if(code!==0)return finish(Error("Native file information worker failed"));try{const msg=JSON.parse(output);if(msg.ok!==true)throw Error(String(msg.error||"Native preparse unavailable").slice(0,240));if(!opticalMediaInformation(msg.result))throw Error("Invalid native media information");finish(null,msg.result);}catch(error){finish(error);}});
  });
  if(!onlyWindow(event)||continuousDisc)throw Error("Native file information cancelled");
  return data;
 }finally{if(fd!==undefined)fs.closeSync(fd);nativeFileProbeBusy=false;}
}
async function continuousMemoryStart(event,value,width,height){
 const audioOnly=width===0&&height===0;
 if(!onlyWindow(event)||process.platform!=="linux"||continuousDisc||(!audioOnly&&!memoryFrameSize(width,height)))throw Error("Invalid native memory playback request");
 if(!fs.existsSync(path.join(app.getAppPath(),"vlc-runtime","MANIFEST.json")))throw Error("Private LibVLC runtime not packaged");
 if(typeof value!=="string"&&value?.kind!=="native")throw Error("Select a local file");
 const generation=++continuousDiscGeneration,file=await resolveSource(value,checkVideo);
 if(generation!==continuousDiscGeneration||!onlyWindow(event)||continuousDisc)throw Error("Native file request cancelled");
 const {fd,container}=audioOnly?openDirectAudio(file):openDirectVideo(file);
 let frame;
 try{
  if(audioOnly)return await continuousSessionStart(event,{directFile:true,container,audioOnly:true},[0,0,1,1],fd);
  frame=openFrameMailbox(width,height);
  // Session owns the mailbox after spawn; startup failures close it below.
  return await continuousSessionStart(event,{directFile:true,container,memoryOutput:true},[0,0,1,1],fd,frame);
 }catch(error){if(frame&&!frame.owned)try{fs.closeSync(frame.fd);}catch(_){}throw error;}
 finally{fs.closeSync(fd);}
}
async function continuousMemoryFrame(event,id){
 const s=continuousDisc;
 if(!onlyWindow(event)||!s||s.owner!==event.sender||s.id!==id||!s.frame)return null;
 const frame=s.frame;
 try{
  const result=await readNativeFrame(frame);
  return continuousDisc===s&&s.frame===frame&&!frame.closing&&onlyWindow(event)?result:null;
 }catch(error){
  if(continuousDisc!==s||frame.closing)return null;
  closeContinuousDisc();throw Error("Native video frame transfer failed");
 }
}

async function continuousSessionStart(event,source,rect,fd=null,frame=null){
 if(!windowRef||windowRef.isDestroyed())throw Error("Native application window unavailable");
 const xid=frame||source.audioOnly?0:windowRef.getNativeWindowHandle().readUInt32LE(0);
 if(!frame&&!source.audioOnly&&!xid)throw Error("Native application drawable unavailable");
 closeDVDVM();closeNativeQueue();closeDigital();cancelStream();
 // Use the same isolated system library environment as preflight.
 const env=opticalRuntimeEnv();
 const args=["-I",path.join(app.getAppPath(),"docs","continuous-disc-vlc.py"),frame?"file-frame":source.audioOnly?"file-audio":source.directFile?"file-fd":source.bluray?"bluray":"dvdnav",source.directFile?"3":source.path,String(xid)];
 if(frame)args.push(String(frame.width),String(frame.height));
 const child=spawn(binary("python3"),args,{stdio:frame?["pipe","pipe","pipe",fd,frame.fd]:source.directFile?["pipe","pipe","pipe",fd]:["pipe","pipe","pipe"],env,shell:false});
 const s={child,source,frame,owner:event.sender,id:crypto.randomBytes(18).toString("hex"),pending:null,buffer:"",timer:null,watchdog:null};
 if(frame)frame.owned=true;
 continuousDisc=s;
 const fail=()=>{if(continuousDisc===s)closeContinuousDisc();};
 child.once("error",fail);child.once("exit",fail);child.stdin.on("error",fail);child.stdout.once("error",fail);child.stdout.once("end",fail);child.stderr.on("error",fail);child.stderr.resume();
 child.stdout.setEncoding("utf8");child.stdout.on("data",chunk=>{
  if(continuousDisc!==s)return;
  s.buffer+=chunk;if(s.buffer.length>65536){fail();return;}
  const end=s.buffer.indexOf("\n");if(end<0)return;
  const line=s.buffer.slice(0,end);s.buffer=s.buffer.slice(end+1);
  const p=s.pending;if(!p||s.buffer.length){fail();return;}
  s.pending=null;clearTimeout(s.timer);
  try{
   const reply=opticalReply(line);
   if(reply.error){p.reject(Error(reply.error));s.watchdog=setTimeout(fail,6000);return;}
   const result=reply.result;
   if(!result||typeof result.state!=="string"||typeof result.seekable!=="boolean"||!["time","duration","volume","title","chapter"].every(k=>Number.isFinite(result[k])))throw Error("Invalid optical state");
   const repeat=result.repeatRange;
   if(!repeat||![repeat.a,repeat.b].every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=86400)||repeat.b!==null&&(repeat.a===null||repeat.b-repeat.a<0.999)||typeof repeat.note!=="string"||repeat.note.length>120)throw Error("Invalid optical repeat range");
   if(!["titleCount","chapterCount"].every(k=>Number.isInteger(result[k])&&result[k]>=0&&result[k]<=10000))throw Error("Invalid optical navigation counts");
   const validTracks=rows=>Array.isArray(rows)&&rows.length<=48&&rows.every(row=>row&&Number.isInteger(row.id)&&row.id>=-1&&row.id<=2147483647&&typeof row.label==="string"&&row.label.length<=200)&&new Set(rows.map(row=>row.id)).size===rows.length;
   if(!validTracks(result.audioTracks)||!validTracks(result.subtitleTracks)||!validTracks(result.videoTracks)||result.videoTracks.some(row=>row.id<0)||!Number.isInteger(result.videoTrack)||result.videoTrack< -1||result.videoTrack>2147483647||!Number.isInteger(result.audioTrack)||!Number.isInteger(result.subtitleTrack)||typeof result.muted!=="boolean")throw Error("Invalid optical track state");
   if(!Array.isArray(result.audioDevices)||result.audioDevices.length>32||!result.audioDevices.every(row=>row&&opticalDeviceId(row.id)&&typeof row.label==="string"&&row.label.length<=240)||new Set(result.audioDevices.map(row=>row.id)).size!==result.audioDevices.length||![result.audioDevice,result.audioDeviceRequested].every(id=>id===null||opticalDeviceId(id)))throw Error("Invalid optical audio devices");
   if(!Array.isArray(result.equalizerPresets)||result.equalizerPresets.length>64||!result.equalizerPresets.every(row=>row&&Number.isInteger(row.id)&&row.id>=0&&row.id<64&&typeof row.label==="string"&&row.label.length<=200)||new Set(result.equalizerPresets.map(row=>row.id)).size!==result.equalizerPresets.length||!(result.equalizerSelected===-2||result.equalizerSelected===-1||Number.isInteger(result.equalizerSelected)&&result.equalizerSelected>=0&&result.equalizerSelected<64))throw Error("Invalid optical equalizer state");
   if(!Array.isArray(result.equalizerFrequencies)||result.equalizerFrequencies.length>32||!result.equalizerFrequencies.every(v=>Number.isFinite(v)&&v>0&&v<=100000)||!opticalEqualizerValue(result.equalizerValues,true)||result.equalizerValues.bands.length!==result.equalizerFrequencies.length)throw Error("Invalid optical equalizer bands");
   if(result.audioChannel!==null&&![1,2,3,4,5].includes(result.audioChannel))throw Error("Invalid optical audio channel state");
   if(typeof result.pausable!=="boolean"||!Number.isFinite(result.rate)||Math.abs(result.rate)>100)throw Error("Invalid optical transport state");
   if(!result.pictureRequested||!Object.keys(opticalPicturePresets).every(k=>opticalPictureValue(k,result.pictureRequested[k])))throw Error("Invalid optical picture state");
   if(Object.hasOwn(result,"adjustmentRequested")&&!opticalAdjustmentValue(result.adjustmentRequested))throw Error("Invalid optical adjustment state");
   if(!["audioDelay","subtitleDelay"].every(k=>Number.isFinite(result[k])&&Math.abs(result[k])<=86400000))throw Error("Invalid optical synchronization state");
   if(Object.hasOwn(result,"discDescriptions")&&!opticalDescriptions(result.discDescriptions))throw Error("Invalid optical descriptions");
   if(Object.hasOwn(result,"discStatistics")&&!opticalStatistics(result.discStatistics))throw Error("Invalid optical statistics");
   if(Object.hasOwn(result,"mediaInformation")&&!opticalMediaInformation(result.mediaInformation))throw Error("Invalid native media information");
   p.resolve(result);
  }catch(error){p.reject(error);fail();return;}
  s.watchdog=setTimeout(fail,6000);
 });
 try{return {id:s.id,state:await discRPC(s,{action:"start",rect})};}
 catch(error){if(continuousDisc===s)closeContinuousDisc();throw error;}
}
const opticalPicturePresets=Object.freeze({
 aspect:["default","4:3","16:9","16:10","1:1","5:4","3:2","21:9","2.21:1","2.35:1","2.39:1"],
 crop:["default","4:3","16:9","16:10","1:1","5:4","3:2","21:9","2.21:1","2.35:1","2.39:1"],
 scale:["fit","half","original","double"],
 deinterlace:["off","discard","blend","mean","bob","linear","x","yadif","yadif2x","phosphor","ivtc"]
});
function opticalPictureValue(action,value){
 return Object.hasOwn(opticalPicturePresets,action)&&opticalPicturePresets[action].includes(value);
}
const opticalAdjustmentRanges=Object.freeze({contrast:[0,2],brightness:[0,2],hue:[-180,180],saturation:[0,3],gamma:[0.1,10]});
function opticalAdjustmentValue(v){
 return !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===6&&Object.hasOwn(v,"enabled")&&typeof v.enabled==="boolean"&&Object.entries(opticalAdjustmentRanges).every(([k,[low,high]])=>Object.hasOwn(v,k)&&Number.isFinite(v[k])&&v[k]>=low&&v[k]<=high);
}
function opticalDeviceId(value){
 return typeof value==="string"&&value.length>0&&Buffer.byteLength(value,"utf8")<=256&&!/[\x00-\x1f\x7f-\x9f]/.test(value);
}
function opticalEqualizerValue(value,allowEmpty=false){
 const gain=v=>typeof v==="number"&&Number.isFinite(v)&&v>=-20&&v<=20;
 return !!value&&typeof value==="object"&&gain(value.preamp)&&Array.isArray(value.bands)&&value.bands.length<33&&(allowEmpty||value.bands.length>0)&&Array.from(value.bands).every(gain);
}
function opticalDescriptions(value){
 const seconds=v=>v===null||Number.isFinite(v)&&v>=0&&v<=864000;
 const list=(data,chapters)=>!!data&&Number.isInteger(data.count)&&data.count>=0&&data.count<=10000&&Array.isArray(data.rows)&&data.rows.length<=64&&data.rows.length<=data.count&&new Set(data.rows.map(r=>r?.id)).size===data.rows.length&&data.rows.every(r=>r&&Number.isInteger(r.id)&&r.id>=0&&r.id<Math.min(64,data.count)&&typeof r.label==="string"&&r.label.length<=128&&seconds(r.duration)&&(chapters?seconds(r.offset):Number.isInteger(r.flags)&&r.flags>=0&&r.flags<=4294967295));
 return !!value&&Number.isInteger(value.title)&&value.title>=-1&&value.title<10000&&list(value.titles,false)&&list(value.chapters,true);
}
// Native stream data is a bounded, typed read-only snapshot. IDs are
// demuxer-specific, not necessarily the same as the selectable track IDs.
function opticalMediaInformation(value){
 const whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const nullableInt=(v,min,max)=>v===null||whole(v,min,max);
 const nullableNumber=(v,max)=>v===null||typeof v==="number"&&Number.isFinite(v)&&v>0&&v<=max;
 const text=(v,max)=>typeof v==="string"&&Array.from(v).length<=max;
 const tags=["Title","Artist","Album","AlbumArtist","Genre","Date","TrackNumber","TrackTotal","DiscNumber","DiscTotal","Director","ShowName","Season","Episode","Publisher","Language","Copyright","EncodedBy"];
 const common=["id","type","codec","fourcc","originalFourcc","profile","level","bitrate","language","description"];
 const typeKeys={audio:["channels","sampleRate"],video:["width","height","frameRate","pixelAspect"],subtitle:["encoding"],unknown:[]};
 if(!value||typeof value!=="object"||!whole(value.count,0,4294967295)||!Array.isArray(value.tracks)||value.tracks.length>Math.min(24,value.count)||!value.tags||typeof value.tags!=="object"||Array.isArray(value.tags)||Object.entries(value.tags).some(([key,v])=>!tags.includes(key)||!text(v,160)))return false;
 return value.tracks.every(t=>{
  if(!t||typeof t!=="object"||!Object.hasOwn(typeKeys,t.type)||!whole(t.id,-2147483648,2147483647)||!text(t.codec,120)||!text(t.fourcc,4)||!text(t.originalFourcc,4)||!nullableInt(t.profile,0,2147483647)||!nullableInt(t.level,0,2147483647)||!nullableInt(t.bitrate,1,4294967295)||!text(t.language,40)||!text(t.description,120)||Object.keys(t).some(k=>!common.includes(k)&&!typeKeys[t.type].includes(k)))return false;
  if(t.type==="audio")return (!Object.hasOwn(t,"channels")||nullableInt(t.channels,1,1024))&&(!Object.hasOwn(t,"sampleRate")||nullableInt(t.sampleRate,1,2000000));
  if(t.type==="video")return (!Object.hasOwn(t,"width")||nullableInt(t.width,1,65536))&&(!Object.hasOwn(t,"height")||nullableInt(t.height,1,65536))&&(!Object.hasOwn(t,"frameRate")||nullableNumber(t.frameRate,10000))&&(!Object.hasOwn(t,"pixelAspect")||nullableNumber(t.pixelAspect,1000));
  if(t.type==="subtitle")return !Object.hasOwn(t,"encoding")||text(t.encoding,64);
  return true;
 });
}
function opticalStatistics(value){
 if(value===null)return true;
 const counters=["read_bytes","demux_read_bytes","demux_corrupted","demux_discontinuity","decoded_video","decoded_audio","displayed_pictures","lost_pictures","played_abuffers","lost_abuffers"];
 return !!value&&counters.every(k=>value[k]===null||Number.isInteger(value[k])&&value[k]>=0&&value[k]<=2147483647)&&["input_bitrate","demux_bitrate"].every(k=>value[k]===null||Number.isFinite(value[k])&&value[k]>=0&&value[k]<=1e9);
}
function opticalSourceValid(source,verify,close){
 if(source.directFile)return;
 try{verify(source);}catch(error){close();throw error;}
}
async function continuousDiscControl(event,id,action,value){
 const s=continuousDisc;
 if(!onlyWindow(event)||!s||s.owner!==event.sender||s.id!==id)return null;
 if(action==="close"){closeContinuousDisc();return null;}
 opticalSourceValid(s.source,verifyDVD,closeContinuousDisc);
 if(s.source.directFile&&["activate","up","down","left","right","popup","title"].includes(action))throw Error("Disc menu navigation is not available for local files");
 if(s.source.audioOnly&&["frame-step","video-track","subtitle-track","subtitle-delay","aspect","crop","scale","deinterlace","adjust","adjust-reset"].includes(action))throw Error("Video controls are unavailable during audio-only playback");
 if(action==="status"&&discRect(value))return discRPC(s,{action,rect:value});
 if(["seek","jump","loop-a","loop-b","loop-clear"].includes(action)){
  const loop=action.startsWith("loop-");
  const target=s.source.directFile?value:value?.seconds;
  const valid=loop?true:action==="jump"?[-60,-10,10,60].includes(target):Number.isFinite(target)&&target>=0&&target<=86400;
  if(!valid)throw Error("Invalid optical seek or repeat control");
  if(s.source.directFile)return discRPC(s,loop?{action}:{action,value:target});
  if(!value||!Number.isInteger(value.title)||value.title<0||value.title>=10000||Object.keys(value).length!==(loop?1:2))throw Error("Disc title selection expired");
  return discRPC(s,loop?{action,expectedTitle:value.title}:{action,value:target,expectedTitle:value.title});
 }
 if(["pause","frame-step","activate","up","down","left","right","popup","previous","next"].includes(action))return discRPC(s,{action});
 if(action==="volume"&&Number.isInteger(value)&&value>=0&&value<=100)return discRPC(s,{action,value});
 if(action==="rate"&&[0.25,0.5,0.75,1,1.25,1.5,2].includes(value))return discRPC(s,{action,value});
 if(opticalPictureValue(action,value))return discRPC(s,{action,value});
 if(action==="adjust-reset")return discRPC(s,{action});
 if(action==="adjust"&&opticalAdjustmentValue(value))return discRPC(s,{action,value:{enabled:value.enabled,...Object.fromEntries(Object.keys(opticalAdjustmentRanges).map(k=>[k,value[k]]))}});
 if(action==="audio-channel"&&[1,2,3,4,5].includes(value))return discRPC(s,{action,value});
 if(["equalizer-presets","disc-descriptions","disc-statistics"].includes(action))return discRPC(s,{action});
 if(action==="equalizer-custom"&&opticalEqualizerValue(value))return discRPC(s,{action,value:{preamp:value.preamp,bands:[...value.bands]}});
 if(action==="equalizer"&&Number.isInteger(value)&&value>=-1&&value<64)return discRPC(s,{action,value});
 if(action==="audio-devices")return discRPC(s,{action});
 if(action==="audio-device"&&opticalDeviceId(value))return discRPC(s,{action,value});
 if(action==="chapter"&&!s.source.directFile&&value&&Object.keys(value).length===2&&Number.isInteger(value.title)&&value.title>=0&&value.title<10000&&Number.isInteger(value.index)&&value.index>=0&&value.index<10000)return discRPC(s,{action,value:value.index,expectedTitle:value.title});
 if((action==="title"||action==="chapter"&&s.source.directFile)&&Number.isInteger(value)&&value>=0&&value<10000)return discRPC(s,{action,value});
 if(["audio-delay","subtitle-delay"].includes(action)&&Number.isInteger(value)&&Math.abs(value)<=60000)return discRPC(s,{action,value});
 if(action==="video-track"&&Number.isInteger(value)&&value>=0&&value<=2147483647)return discRPC(s,{action,value});
 if(["audio-track","subtitle-track"].includes(action)&&Number.isInteger(value)&&value>=-1&&value<=2147483647||action==="mute"&&typeof value==="boolean")return discRPC(s,{action,value});
 throw Error("Invalid optical control");
}

function frameRate(value){
  const [n,d=1]=String(value||"").split("/").map(Number);
  const fps=n/d;return Number.isFinite(fps)&&fps>0?fps:null;
}

function binary(name) {
  const base=app.getAppPath();
  return path.join(base,"bin",name);
}
function codecEnvironment() {
  const libs=path.join(app.getAppPath(),"lib");
  return {...process.env,
    LD_LIBRARY_PATH:libs+path.delimiter+(process.env.LD_LIBRARY_PATH||""),
    PATH:path.join(app.getAppPath(),"bin")+path.delimiter+(process.env.PATH||"")};
}
function executable(file) {
  try {fs.accessSync(file,fs.constants.X_OK);return true;}
  catch(_){return false;}
}
function processOutput(command,args,timeout=15000,maxOutput=MAX_PROBE_OUTPUT,environment=codecEnvironment()) {
  return new Promise((resolve,reject)=>{
    const child=spawn(command,args,{stdio:["ignore","pipe","pipe"],windowsHide:true,
      env:environment});
    const stdoutChunks=[];
    let stdoutBytes=0,stderr="",settled=false;
    const settle=(err,result)=>{
      if(settled)return;
      settled=true;clearTimeout(timer);
      if(err)reject(err);else resolve(result);
    };
    const timer=setTimeout(()=>{
      child.kill("SIGKILL");settle(new Error("Native decoder timed out"));
    },timeout);
    child.on("error",error=>settle(error));
    child.stdout.on("data",buffer=>{
      stdoutBytes+=buffer.length;
      if(stdoutBytes>maxOutput) {
        child.kill("SIGKILL");settle(new Error("Codec output exceeds safety limit"));
      }else stdoutChunks.push(buffer);
    });
    child.stderr.on("data",buffer=>{
      if(stderr.length<4096)stderr+=buffer.toString("utf8").slice(0,4096);
    });
    child.on("close",code=>{
      if(code===0) {
        // Decode Unicode once, after receiving complete bytes. Splitting a
        // multibyte subtitle character over chunks must not corrupt text.
        settle(null,Buffer.concat(stdoutChunks,stdoutBytes).toString("utf8"));
      } else {
        let reason=(stderr.trim()||"Native codec process exited with an error")
          .slice(-500);
        for(const arg of args) {
          if(typeof arg==="string" && (path.isAbsolute(arg)||/^http:\/\/127\.0\.0\.1:/.test(arg)))
            reason=reason.split(arg).join("selected media");
        }
        settle(new Error(reason));
      }
    });
  });
}
// Native VA-API is optional. Discover only real, accessible Linux render
// nodes and a decoder capability listed by the bundled FFmpeg. A successful
// initialization is not inferred from the capability list.
let vaapiCapability=null;
const failedHardware=new Set();
async function vaapiDevice(){
 if(process.platform!=="linux")return null;
 if(!vaapiCapability)vaapiCapability=(async()=>{
  const supported=await processOutput(binary("ffmpeg"),["-hide_banner","-hwaccels"],5000);
  if(!supported.split(/\r?\n/).some(line=>line.trim()==="vaapi"))return null;
  for(const name of fs.readdirSync("/dev/dri").filter(n=>/^renderD\d+$/.test(n)).sort()){
   const device=path.join("/dev/dri",name);
   try{if(!fs.statSync(device).isCharacterDevice())continue;fs.accessSync(device,fs.constants.R_OK|fs.constants.W_OK);return device;}catch(_){}
  }
  return null;
 })().catch(()=>null);
 return vaapiCapability;
}
async function hardwarePlan(info,enabled,copyVideo,network,frameStep,cleanLocalMP4=false){
 if(!enabled||copyVideo||frameStep||!info.hasVideo||!["h264","hevc","mpeg2video","vp8","vp9"].includes(info.videoCodec))return null;
 const tenBit=info.videoPixelFormat==="yuv420p10le"||info.videoPixelFormat==="p010le";
 if(!["yuv420p","nv12"].includes(info.videoPixelFormat)&&!(tenBit&&["hevc","vp9"].includes(info.videoCodec)))return null;
 const device=await vaapiDevice(),key=device+":"+info.videoCodec+":"+info.videoPixelFormat+":"+(cleanLocalMP4?"local-mp4":network?"network":"local");
 if(!device||failedHardware.has(key))return null;
 let encode=false;
 if(cleanLocalMP4){
  const [encoders,filters]=await Promise.all([processOutput(binary("ffmpeg"),["-hide_banner","-encoders"],5000),processOutput(binary("ffmpeg"),["-hide_banner","-filters"],5000)]).catch(()=>["",""]);
  encode=/\bh264_vaapi\b/.test(encoders)&&/\bscale_vaapi\b/.test(filters);
 }
 return {device,key,downloadFormat:tenBit?"p010le":"nv12",encode};
}
// Read-only receiver capabilities. An ELD report describes an attached sink,
// not a promise that the OS has routed audio to that sink.
// Read-only display capabilities: CTA-861 static HDR data blocks, not proof of active HDR scanout.
function parseHDRDisplay(b){
 if(b.length<128||b.length%128||[0,255,255,255,255,255,255,0].some((v,i)=>b[i]!==v))return null;
 const valid=offset=>{let sum=0;for(let i=offset;i<offset+128;i++)sum+=b[i];return sum%256===0;};
 if(!valid(0))return null;
 const eotfs=new Set();let staticType1=false,bt2020=false,peakNits=null,averageNits=null,minimumNits=null;
 for(let i=1;i<=Math.min(b[126],b.length/128-1,16);i++){
  const off=i*128;if(!valid(off)||b[off]!==2)continue;
  const end=b[off+2];if(end<4||end>127)continue;
  for(let p=off+4;p<off+end;){
   const tag=b[p]>>5,len=b[p]&31;p++;if(p+len>off+end)break;
   if(tag===7&&len>=3&&b[p]===6){
    for(const [bit,name] of [[0,"SDR"],[1,"HDR"],[2,"PQ"],[3,"HLG"]])if(b[p+1]&(1<<bit))eotfs.add(name);
    staticType1 ||= !!(b[p+2]&1);
    const peak=len>=4&&b[p+3]?50*Math.pow(2,b[p+3]/32):null;
    if(peak!==null)peakNits=Math.round(peak);
    if(len>=5&&b[p+4])averageNits=Math.round(50*Math.pow(2,b[p+4]/32));
    if(peak!==null&&len>=6&&b[p+5])minimumNits=Number((peak*Math.pow(b[p+5]/255,2)/100).toFixed(4));
   }
   if(tag===7&&len>=2&&b[p]===5)bt2020 ||= !!(b[p+1]&224);
   p+=len;
  }
 }
 return {eotfs:[...eotfs],staticType1,bt2020,peakNits,averageNits,minimumNits};
}
async function displayHDRDiagnostics(){
 const displays=[];
 if(process.platform==="linux"){
  const root="/sys/class/drm";
  try{for(const name of (await fs.promises.readdir(root)).filter(n=>/^card\d+-(?:HDMI-A|DP|eDP|DVI-D|DVI-I|Virtual)-\d+(?:-\d+)*$/.test(n)).slice(0,32)){
   try{if((await fs.promises.readFile(path.join(root,name,"status"),"utf8")).trim()!=="connected")continue;
    const handle=await fs.promises.open(path.join(root,name,"edid"),"r");let caps;
    try{const bytes=Buffer.alloc(2176),{bytesRead}=await handle.read(bytes,0,bytes.length,0);caps=parseHDRDisplay(bytes.subarray(0,bytesRead));}finally{await handle.close();}
    displays.push({connector:name,capabilities:caps});
   }catch(_){}
  }}catch(_){}
 }
 return {platform:process.platform,sessionType:["wayland","x11"].includes(process.env.XDG_SESSION_TYPE)?process.env.XDG_SESSION_TYPE:"unknown",displays,toneMapping:await hdrFiltersAvailable(),nativeOutputVerified:false};
}
function sourceHDRMetadata(video){
 const side=Array.isArray(video?.side_data_list)?video.side_data_list:[];
 const mastering=side.find(x=>x.side_data_type==="Mastering display metadata");
 const light=side.find(x=>x.side_data_type==="Content light level metadata");
 const dv=side.find(x=>/DOVI configuration record|Dolby Vision configuration/i.test(x.side_data_type||""));
 const rational=v=>{const m=/^(\d{1,12})(?:\/(\d{1,12}))?$/.exec(String(v??""));if(!m)return null;const n=Number(m[1])/Number(m[2]||1);return Number.isFinite(n)&&n>=0&&n<=100000?n:null;};
 const integer=v=>v!==null&&v!==undefined&&v!==""&&(typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v))&&Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=65535?Number(v):null;
 return {masteringMax:rational(mastering?.max_luminance),masteringMin:rational(mastering?.min_luminance),maxCLL:integer(light?.max_content),maxFALL:integer(light?.max_average),dolbyVision:dv?{profile:integer(dv.dv_profile),level:integer(dv.dv_level),compatibility:integer(dv.dv_bl_signal_compatibility_id)}:null};
}
function parseReceiverELD(text){
 const fields=new Map(String(text).split(/\r?\n/).map(line=>{const match=/^(\S+)\s+(.+)$/.exec(line.trim());return match?[match[1],match[2].trim()]:["",""];}));
 const connected=fields.get("monitor_present")==="1",valid=fields.get("eld_valid")==="1";
 if(!connected||!valid)return null;
 const codes={1:"LPCM",2:"AC3",3:"MPEG1",4:"MP3",5:"MPEG2",6:"AAC",7:"DTS",8:"ATRAC",9:"DSD",10:"EAC3",11:"DTSHD",12:"TRUEHD",13:"DST",14:"WMA"};
 const formats=new Set();let pcmChannels=0;
 for(let j=0;j<32;j++){
  const raw=fields.get("sad"+j+"_coding_type")||"",match=/^\[0x([0-9a-f]+)\]/i.exec(raw);
  if(!match)continue;
  const codec=codes[parseInt(match[1],16)];if(!codec)continue;
  formats.add(codec);
  const count=Number(fields.get("sad"+j+"_channels"));
  if(codec==="LPCM"&&Number.isInteger(count)&&count>=1&&count<=32)pcmChannels=Math.max(pcmChannels,count);
 }
 return {name:(fields.get("monitor_name")||"").slice(0,100),formats:[...formats],pcmChannels};
}

// Linux /proc/asound ELD is per display connector. Matching an ALSA CARD id
// is reliable only when exactly one HDMI receiver on that card is connected.
// SPDIF output and ambiguous multiple-display routes are NOT blocked solely
// for lacking ELD; mpv must independently negotiate IEC61937 in every case.
async function digitalReceiverRoute(device,codec){
 if(!digitalDevicePattern.test(device))throw Error("Invalid digital audio device");
 const cards=[],root="/proc/asound";
 try{
  const names=(await fs.promises.readdir(root)).filter(name=>/^card\d+$/.test(name)).slice(0,32);
  for(const name of names){
   try{
    const id=(await fs.promises.readFile(path.join(root,name,"id"),"utf8")).trim();
    if(!/^[A-Za-z0-9_]+$/.test(id))continue;
    const files=(await fs.promises.readdir(path.join(root,name))).filter(f=>/^eld#\d+\.\d+$/.test(f)).slice(0,32);
    const elds=[];
    for(const file of files){
     try{
      const text=(await fs.promises.readFile(path.join(root,name,file),"utf8")).slice(0,32768);
      const parsed=parseReceiverELD(text);
      elds.push({connected:/^monitor_present\s+1\s*$/m.test(text),
       valid:/^eld_valid\s+1\s*$/m.test(text),
       connector:name+"/"+file,name:parsed?.name||"",formats:parsed?.formats||[]});
     }catch(_){}
    }
    cards.push({card:name,id,elds});
   }catch(_){}
  }
 }catch(_){}
 return inspectDigitalRoute(device,codec,cards);
}
/* Native IEC 61937 output in an audio-only mpv session. The Chromium
 * picture remains in place. Never write encapsulated packets to a PCM sink. */
let digitalSession=null;
const digitalRoot=()=>path.join(app.getAppPath(),"digital-audio");
const digitalMpv=()=>{const file=path.join(digitalRoot(),"bin","mpv");return process.platform==="linux"&&executable(file)?file:null;};
function digitalEnvironment(){
 const env={...process.env,LD_LIBRARY_PATH:path.join(digitalRoot(),"lib"),LC_ALL:"C"};
 delete env.LD_PRELOAD;delete env.LD_AUDIT;return env;
}
const digitalDevicePattern=/^alsa\/(?:hdmi|iec958|spdif):CARD=[A-Za-z0-9_]+(?:,DEV=\d{1,2})?$/;
function digitalCodec(track){
 if(track?.codec==="ac3")return "ac3";
 if(track?.codec==="eac3")return "eac3";
 if(track?.codec==="truehd")return "truehd";
 if(track?.codec==="dts")return /DTS.HD|DTS:X|DTS Express/i.test(track.profile||"")?"dts-hd":"dts";
 return null;
}
function digitalFormatMatches(codec,format,ao){
 const expected={ac3:"spdif-ac3",eac3:"spdif-eac3",dts:"spdif-dts","dts-hd":"spdif-dtshd",truehd:"spdif-truehd"};
 return ao==="alsa"&&Object.hasOwn(expected,codec)&&expected[codec]===format;
}
async function digitalDevices(){
 const cmd=digitalMpv();if(!cmd)return [];
 const lines=await processOutput(cmd,["--no-config","--audio-device=help"],5000,65536,digitalEnvironment());
 return [...new Set(lines.split(/\r?\n/).map(line=>/^\s*'([^']+)'/.exec(line)?.[1]).filter(v=>v&&digitalDevicePattern.test(v)))].slice(0,32);
}
function closeDigital(){
 const s=digitalSession;digitalSession=null;if(!s)return;
 clearTimeout(s.watchdog);s.socket?.destroy();
 for(const pending of s.pending.values()){clearTimeout(pending.timer);pending.reject(Error("Digital output closed"));}
 s.pending.clear();
 if(s.child&&s.child.exitCode===null&&s.child.signalCode===null)s.child.kill("SIGKILL");

}
function digitalRPC(s,command){
 if(digitalSession!==s||!s.socket||s.socket.destroyed)return Promise.reject(Error("Digital output closed"));
 return new Promise((resolve,reject)=>{
  const request_id=++s.seq,timer=setTimeout(()=>{s.pending.delete(request_id);reject(Error("Digital audio command timed out"));},1800);
  s.pending.set(request_id,{resolve,reject,timer});
  s.socket.write(JSON.stringify({command,request_id})+"\n",error=>{if(error){const p=s.pending.get(request_id);if(p){clearTimeout(p.timer);s.pending.delete(request_id);p.reject(error);}}});
 });
}
const digitalGet=(s,name)=>digitalRPC(s,["get_property",name]);
async function digitalStart(source,device,index,position){
 if(digitalSession||nativeQueue)throw Error("Native audio output already in use");
 if(!digitalDevicePattern.test(device)||!Number.isInteger(index)||index<0||index>255||!Number.isFinite(position)||position<0)throw Error("Invalid digital audio request");
 const mpv=digitalMpv();if(!mpv)throw Error("Native digital audio runtime unavailable");
 const file=selectedFile(await resolveSource(source,checkVideo)),identity=fs.statSync(file),info=await probe(file);
 const track=info.audioTracks[index],codec=digitalCodec(track);
 if(!codec||!Number.isFinite(info.duration)||position>=info.duration)throw Error("Unsupported digital soundtrack");
 const devices=await digitalDevices();
 const options=await processOutput(mpv,["--no-config","--list-options"],5000,MAX_PROBE_OUTPUT,digitalEnvironment());
 const scriptFlags=["load-scripts","ytdl"].filter(name=>new RegExp("^\\s*--"+name+"(?:\\s|=|$)","m").test(options)).map(name=>"--"+name+"=no");
 if(!devices.includes(device))throw Error("Digital device unavailable");
 const route=await digitalReceiverRoute(device,codec);
 if(["unsupported","disconnected"].includes(route.status))throw Error(route.reason);
 if(digitalSession||!windowRef||windowRef.isDestroyed())throw Error("Digital output unavailable");
 const s={id:crypto.randomBytes(18).toString("hex"),pending:new Map(),seq:0,codec,device,busy:false,paused:true,
  receiverEvidence:route.status==="advertised"?route.evidence:null,receiverCheckedAt:Date.now()};
 digitalSession=s;
 let handle;
 try{
  // Only the validated opened file and a private inherited duplex IPC channel
  // are passed to mpv. It exits automatically when the parent channel closes.
  handle=await fs.promises.open(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  const actual=await handle.stat(),expected=identity;
  if(!actual.isFile()||actual.dev!==expected.dev||actual.ino!==expected.ino||actual.size!==expected.size||actual.mtimeMs!==expected.mtimeMs)throw Error("Digital source changed");
  if(digitalSession!==s||!windowRef||windowRef.isDestroyed())throw Error("Digital output closed");
  const args=["--no-config",...scriptFlags,"--autoload-files=no","--access-references=no","--demuxer=lavf","--no-video","--audio-display=no","--pause","--no-terminal","--idle=no","--aid="+String(index+1),"--audio-spdif="+codec,"--audio-fallback-to-null=no","--audio-device="+device,"--input-ipc-client=fd://3","--","/proc/self/fd/4"];
  s.child=spawn(mpv,args,{stdio:["ignore","ignore","ignore","pipe",handle.fd],shell:false,env:digitalEnvironment()});
  s.socket=s.child.stdio[3];
  s.child.once("error",()=>{if(digitalSession===s)closeDigital();});
  s.child.once("exit",()=>{if(digitalSession===s)closeDigital();});
  if(!s.socket)throw Error("Digital IPC unavailable");
  const deadline=Date.now()+8000;
  let incoming="";
  s.socket.setEncoding("utf8");
  s.socket.on("data",data=>{
   incoming+=data;if(incoming.length>262144){if(digitalSession===s)closeDigital();return;}
   let end;while((end=incoming.indexOf("\n"))>=0){
    const line=incoming.slice(0,end);incoming=incoming.slice(end+1);
    let msg;try{msg=JSON.parse(line);}catch(_){continue;}
    if(msg.event==="end-file"||msg.event==="shutdown"){if(digitalSession===s)closeDigital();return;}
    const p=s.pending.get(msg.request_id);if(!p)continue;
    clearTimeout(p.timer);s.pending.delete(msg.request_id);
    if(msg.error==="success")p.resolve(msg.data);else p.reject(Error("Digital audio property unavailable"));
   }
  });
  s.socket.on("error",()=>{if(digitalSession===s)closeDigital();});
  s.socket.on("close",()=>{if(digitalSession===s)closeDigital();});
  let tracks;
  while(Date.now()<deadline&&digitalSession===s){
   tracks=await digitalGet(s,"track-list").catch(()=>null);
   if(Array.isArray(tracks)&&tracks.some(t=>t.type==="audio"))break;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  const selected=tracks?.find(t=>t.type==="audio"&&t["ff-index"]===track.streamIndex&&!t.external);
  if(!selected||!Number.isInteger(selected.id))throw Error("Could not match selected audio stream");
  await digitalRPC(s,["set_property","aid",selected.id]);
  await digitalRPC(s,["seek",position,"absolute+exact"]);
  let format="",ao="";
  const outputDeadline=Date.now()+4000;
  while(Date.now()<outputDeadline&&digitalSession===s){
   format=String(await digitalGet(s,"audio-out-params/format").catch(()=>""));
   ao=String(await digitalGet(s,"current-ao").catch(()=>""));
   if(digitalFormatMatches(codec,format,ao))break;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  if(digitalSession!==s||!digitalFormatMatches(codec,format,ao))throw Error("Receiver did not negotiate compressed output");
  s.format=format;s.lastCommand=Date.now();
  const watchdog=()=>{if(digitalSession!==s)return;if(Date.now()-s.lastCommand>4000){closeDigital();return;}s.watchdog=setTimeout(watchdog,500);};watchdog();
  return {id:s.id,format,device,receiver:route.status,receiverName:route.evidence?.name||""};
 }catch(error){if(digitalSession===s)closeDigital();throw error;}finally{if(handle)await handle.close().catch(()=>{});}
}
// Intentional seeks are not clock instability. Repeated corrective seeks
// are a failed synchronization session, not something to mask indefinitely.
function digitalCorrection(history,now,drift,forced){
 const recent=forced?[]:history.filter(at=>now-at<10000);
 const seek=forced||Math.abs(drift)>.35;
 if(seek&&!forced)recent.push(now);
 return {seek,recent,unstable:recent.length>3};
}
async function digitalSync(id,position,paused,forced=false){
 const s=digitalSession;
 if(!s||s.id!==id)throw Error("Digital output ended");
 if(!Number.isFinite(position)||position<0||typeof paused!=="boolean"||typeof forced!=="boolean")throw Error("Invalid digital clock");
 if(s.busy)return {busy:true};
 s.busy=true;s.lastCommand=Date.now();
 try{
  if(paused&&!s.paused){await digitalRPC(s,["set_property","pause",true]);s.paused=true;}
  let at=await digitalGet(s,"audio-pts").catch(()=>null);
  if(!Number.isFinite(at))at=await digitalGet(s,"time-pos");
  if(!Number.isFinite(at))throw Error("Digital clock unavailable");
  const drift=position-at,plan=digitalCorrection(s.corrections||[],Date.now(),drift,forced);
  if(plan.unstable)throw Error("Digital playback clocks could not remain synchronized");
  s.corrections=plan.recent;
  if(plan.seek)await digitalRPC(s,["seek",position,"absolute+exact"]);
  if(!paused&&s.paused){await digitalRPC(s,["set_property","pause",false]);s.paused=false;}
  const format=await digitalGet(s,"audio-out-params/format"),ao=await digitalGet(s,"current-ao");
  if(!digitalFormatMatches(s.codec,format,ao))throw Error("Compressed output lost");
  // If we started on a specifically identified HDMI receiver, fail closed on
  // hot-unplug or format change. Existing renderer will restore decoded PCM.
  if(s.receiverEvidence&&Date.now()-s.receiverCheckedAt>=4500){
   s.receiverCheckedAt=Date.now();
   const route=await digitalReceiverRoute(s.device,s.codec);
   if(route.status!=="advertised"||route.evidence?.connector!==s.receiverEvidence.connector)
    throw Error("HDMI receiver disconnected or lost compressed format support");
  }
  return {format,drift,corrected:plan.seek};
 }catch(e){if(digitalSession===s)closeDigital();throw e;}finally{s.busy=false;}
}


/* Explicit audio-only queue using one upstream mpv process and one AO.
 * No renderer-supplied mpv commands, external paths or network playlists.
 */
// Bounded newline-delimited mpv IPC; valid coalesced frames are not mistaken for a giant single frame.
function nativeQueueFrames(onMessage,onFailure,max=262144){
 let rest="",closed=false;
 return data=>{
  if(closed)return;
  if(typeof data!=="string"){closed=true;onFailure();return;}
  let start=0;
  for(;;){
   const end=data.indexOf("\n",start);
   const part=end<0?data.slice(start):data.slice(start,end);
   if(rest.length+part.length>max){closed=true;rest="";onFailure();return;}
   rest+=part;
   if(end<0)return;
   let msg;try{msg=JSON.parse(rest);}catch(_){msg=null;}
   rest="";start=end+1;
   if(msg&&typeof msg==="object"&&!Array.isArray(msg)&&onMessage(msg)===false){closed=true;return;}
  }
 };
}
function queueStartupIdentity(playlist,current,size,start){
 return Array.isArray(playlist)&&playlist.length===size&&playlist.every((row,i)=>row?.filename==="/proc/self/fd/"+(i+4))&&current==="/proc/self/fd/"+(start+4);
}
function queueAudioReady(count,index,tracks,size,start){
 return count===size&&index===start&&Array.isArray(tracks)&&tracks.some(t=>t?.type==="audio"&&t.selected===true)&&!tracks.some(t=>t?.type==="video"&&t.selected===true);
}
let nativeQueue=null;
function closeNativeQueue(){
 const s=nativeQueue;nativeQueue=null;if(!s)return;
 clearTimeout(s.watchdog);s.socket?.destroy();
 for(const p of s.pending.values()){clearTimeout(p.timer);p.reject(Error("Native queue closed"));}
 s.pending.clear();
 if(s.child&&s.child.exitCode===null&&s.child.signalCode===null)s.child.kill("SIGKILL");
}
function queueDeadlineBudget(deadline,now){
 return Math.max(0,Math.min(2500,deadline-now));
}
function queueRPC(s,command,timeout=2500){
 if(nativeQueue!==s||!s.socket||s.socket.destroyed)return Promise.reject(Error("Native queue closed"));
 if(s.pending.size>=64)return Promise.reject(Error("Native queue command backlog full"));
 return new Promise((resolve,reject)=>{
  const request_id=++s.seq,timer=setTimeout(()=>{s.pending.delete(request_id);reject(Error("Native queue command timed out"));},timeout);
  s.pending.set(request_id,{resolve,reject,timer});
  const fail=error=>{if(error){const p=s.pending.get(request_id);if(p){clearTimeout(p.timer);s.pending.delete(request_id);p.reject(error);}}};
  try{s.socket.write(JSON.stringify({command,request_id})+"\n",fail);}catch(error){fail(error);}
 });
}
const queueGet=(s,name,timeout)=>queueRPC(s,["get_property",name],timeout);
function queueFileSame(expected,actual){
 return actual.isFile()&&actual.dev===expected.dev&&actual.ino===expected.ino&&actual.size===expected.size&&actual.mtimeMs===expected.mtimeMs&&actual.ctimeMs===expected.ctimeMs;
}
async function nativeQueueStart(event,entries,volume,startIndex=0){
 if(nativeQueue||!onlyWindow(event)||!Array.isArray(entries)||entries.length<2||entries.length>64||!Number.isInteger(startIndex)||startIndex<0||startIndex>=entries.length||!Number.isFinite(volume)||volume<0||volume>100)throw Error("Select 2–64 local audio files");
 const mpv=digitalMpv();if(!mpv)throw Error("Bundled mpv audio runtime unavailable");
 const s={id:crypto.randomBytes(18).toString("hex"),owner:event.sender,pending:new Map(),seq:0,last:Date.now(),size:entries.length,ready:false};
 nativeQueue=s;
 const handles=[];
 try{
  for(const entry of entries){
   if(nativeQueue!==s||!onlyWindow(event))throw Error("Native queue closed");
   if(typeof entry!=="string"&&entry?.kind!=="native")throw Error("Only local audio is supported");
   const file=selectedFile(await resolveSource(entry,checkVideo)),expected=fs.statSync(file);
   if(nativeQueue!==s||!onlyWindow(event))throw Error("Native queue closed");
   const info=await probe(file);
   if(nativeQueue!==s||!onlyWindow(event))throw Error("Native queue closed");
   if(info.hasVideo!==false||info.hasAudio!==true||!Number.isFinite(info.duration)||info.duration<=0)throw Error("Every queue item must be a finite audio-only file");
   const fd=await fs.promises.open(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
   handles.push(fd);const actual=await fd.stat();
   if(!queueFileSame(expected,actual))throw Error("Audio source changed during preparation");
  }
  if(nativeQueue!==s||!onlyWindow(event))throw Error("Native queue closed");
  closeContinuousDisc();closeDVDVM();closeDigital();cancelStream();
  const args=["--no-config","--load-scripts=no","--ytdl=no","--autoload-files=no","--access-references=no","--no-video","--audio-display=no","--playlist-start="+startIndex,"--replaygain=no","--replaygain-clip=no","--audio-pitch-correction=yes","--audio-channels=auto-safe","--pause","--no-terminal","--idle=no","--gapless-audio=yes","--audio-fallback-to-null=no","--volume="+volume,"--input-ipc-client=fd://3","--",...handles.map((_,i)=>"/proc/self/fd/"+(i+4))];
  s.child=spawn(mpv,args,{stdio:["ignore","ignore","ignore","pipe",...handles.map(h=>h.fd)],shell:false,env:digitalEnvironment()});
  s.socket=s.child.stdio[3];if(!s.socket)throw Error("Native queue IPC unavailable");
  const fail=()=>{if(nativeQueue===s)closeNativeQueue();};
  s.child.once("error",fail);s.child.once("exit",fail);s.socket.on("error",fail);s.socket.on("close",fail);
  s.socket.setEncoding("utf8");
  s.socket.on("data",nativeQueueFrames(msg=>{
    if(nativeQueue!==s)return false;
    if(msg.event==="shutdown"||msg.event==="end-file"&&msg.reason==="error"){fail();return false;}
    if(msg.event==="start-file"||msg.event==="end-file"){s.loopEpoch=(s.loopEpoch||0)+1;s.loopTouched=false;}
    if(!Number.isSafeInteger(msg.request_id)||msg.request_id<1||typeof msg.error!=="string")return true;
    const p=s.pending.get(msg.request_id);if(!p)return true;
    clearTimeout(p.timer);s.pending.delete(msg.request_id);
    if(msg.error==="success")p.resolve(msg.data);else p.reject(Error("Native queue property unavailable"));
    return true;
  },fail));
  const deadline=Date.now()+8000;let count=0,tracks=null,index=-1,identityReady=false,epochReady=-1;
  while(nativeQueue===s&&Date.now()<deadline){
   const remaining=queueDeadlineBudget(deadline,Date.now());if(!remaining)break;
   const epoch=s.loopEpoch||0;
   let playlist,current;
   [count,tracks,index,playlist,current]=await Promise.all([
    queueGet(s,"playlist-count",remaining).catch(()=>0),
    queueGet(s,"track-list",remaining).catch(()=>null),
    queueGet(s,"playlist-pos",remaining).catch(()=>-1),
    queueGet(s,"playlist",remaining).catch(()=>null),
    queueGet(s,"path",remaining).catch(()=>null)
   ]);
   identityReady=queueStartupIdentity(playlist,current,entries.length,startIndex)&&(s.loopEpoch||0)===epoch;
   epochReady=epoch;
   if(identityReady&&queueAudioReady(count,index,tracks,entries.length,startIndex))break;
   const wait=Math.min(100,queueDeadlineBudget(deadline,Date.now()));
   if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
  }
  if(nativeQueue!==s||!onlyWindow(event)||!identityReady||(s.loopEpoch||0)!==epochReady||!queueAudioReady(count,index,tracks,entries.length,startIndex))throw Error("Native queue could not load verified audio source");
  await queueRPC(s,["set_property","pause",false]);
  if(nativeQueue!==s||!onlyWindow(event))throw Error("Native queue closed during startup");
  s.ready=true;s.last=Date.now();
  const watchdog=()=>{if(nativeQueue!==s)return;if(Date.now()-s.last>10000){closeNativeQueue();return;}s.watchdog=setTimeout(watchdog,1000);};watchdog();
  return {id:s.id,count:s.size,index:startIndex};
 }catch(error){if(nativeQueue===s)closeNativeQueue();throw error;}
 finally{await Promise.all(handles.map(h=>h.close().catch(()=>{})));}
}
function nativeQueueDevices(rows){
 const out=[{name:"auto",description:"System default"}],seen=new Set(["auto"]);
 if(!Array.isArray(rows))return out;
 for(const row of rows){
  const name=row?.name;
  if(typeof name!=="string"||!name.length||name.length>256||/[\x00-\x1f\x7f]/.test(name)||seen.has(name))continue;
  const description=typeof row.description==="string"?row.description.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,160):"";
  out.push({name,description:description||name});seen.add(name);
  if(out.length>=64)break;
 }
 return out;
}
function nativeQueueTrackDetails(tracks,metadata){
 const clean=(v,max=160)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
 const rows=[],seen=new Set();
 if(Array.isArray(tracks))for(const row of tracks.slice(0,128)){
  if(row?.type!=="audio"||row.external===true||!Number.isInteger(row.id)||row.id<1||row.id>2147483647||seen.has(row.id))continue;
  seen.add(row.id);rows.push({id:row.id,title:clean(row.title),language:clean(row.lang,24),codec:clean(row.codec,60),selected:row.selected===true});
 }
 const tags={};
 if(metadata&&typeof metadata==="object"&&!Array.isArray(metadata)){
  const allowed=new Set(["title","artist","album","album_artist","genre","date","track","disc","composer","replaygain_track_gain","replaygain_album_gain","replaygain_track_peak","replaygain_album_peak"]);
  for(const [key,value] of Object.entries(metadata).slice(0,128)){const k=key.toLowerCase();if(allowed.has(k)&&typeof value==="string"&&!Object.hasOwn(tags,k))tags[k]=clean(value,240);}
 }
 return {tracks:rows,tags};
}
function queueSnapshotStable(before,after,position,confirmed){
 return before===after&&Number.isInteger(position)&&position>=0&&position===confirmed;
}
function repeatMode(file,playlist){
 const on=v=>v===true||v==="inf"||v==="force"||Number.isInteger(v)&&v>0;
 const off=v=>v===false||v==="no"||v===0;
 return on(file)&&off(playlist)?"track":off(file)&&on(playlist)?"queue":off(file)&&off(playlist)?"off":null;
}
async function changeRepeat(get,set,mode){
 if(!["off","track","queue"].includes(mode))throw Error("Invalid repeat mode");
 const original=await Promise.all([get("loop-file"),get("loop-playlist")]);if(repeatMode(...original)===null)throw Error("Repeat state unavailable");
 try{
  if(mode==="track"){await set("loop-playlist","no");await set("loop-file","inf");}
  else{await set("loop-file","no");await set("loop-playlist",mode==="queue"?"inf":"no");}
  if(repeatMode(...await Promise.all([get("loop-file"),get("loop-playlist")]))!==mode)throw Error("Repeat readback mismatch");return mode;
 }catch(e){try{await set("loop-file",original[0]);await set("loop-playlist",original[1]);}catch(_){}throw e;}
}
async function nativeQueueControl(event,id,action,value){
 const s=nativeQueue;
 if(!onlyWindow(event)||!s||s.owner!==event.sender||s.id!==id||!s.ready)return null;
 s.last=Date.now();
 // Polls must not interleave with shuffle/repeat/seek transactions. Stop is immediate.
 if(action==="stop"){closeNativeQueue();return null;}
 if(action==="status"&&s.controlDepth)return {transitioning:true};
 if(action==="status"&&s.statusPending)return s.statusPending;
 if(s.controlDepth>=8)throw Error("Native queue control backlog full");
 if(action!=="status")s.controlDepth=(s.controlDepth||0)+1;
 const previous=s.controlTail||Promise.resolve();
 const task=previous.catch(()=>{}).then(()=>{
  if(nativeQueue!==s||!onlyWindow(event)||s.owner!==event.sender||!s.ready)return null;
  return nativeQueueControlTransaction(event,id,action,value);
 });
 s.controlTail=task;
 if(action==="status")s.statusPending=task;
 try{return await task;}
 finally{
  if(action==="status"){if(s.statusPending===task)s.statusPending=null;}
  else s.controlDepth--;
  if(s.controlTail===task)s.controlTail=null;
 }
}
async function nativeQueueControlTransaction(event,id,action,value){
 const s=nativeQueue;
 if(!onlyWindow(event)||!s||s.owner!==event.sender||s.id!==id||!s.ready)return null;
 s.last=Date.now();
 // Each original entry has a unique inherited descriptor, even duplicate songs.
 // Map only our exact fd paths; do not expose paths or trust arbitrary playlist data.
 const readOrder=async()=>{
  const playlist=await queueGet(s,"playlist").catch(()=>null);
  if(!Array.isArray(playlist)||playlist.length!==s.size)return null;
  const order=playlist.map(row=>{
   const name=row?.filename,prefix="/proc/self/fd/";
   if(typeof name!=="string"||!name.startsWith(prefix))return -1;
   const fd=Number(name.slice(prefix.length));
   return Number.isSafeInteger(fd)&&name===prefix+fd?fd-4:-1;
  });
  return order.every(i=>Number.isInteger(i)&&i>=0&&i<s.size)&&new Set(order).size===s.size?order:null;
 };
 let chapterInfo,trackDetails,replaygainSettings;
 if(action==="stop"){closeNativeQueue();return null;}
 if(action==="pause")await queueRPC(s,["cycle","pause"]);
 else if(action==="next"||action==="previous")await queueRPC(s,[action==="next"?"playlist-next":"playlist-prev","weak"]);
 else if(action==="select"&&Number.isInteger(value)&&value>=0&&value<s.size){
  const order=await readOrder();
  if(!order)throw Error("Native queue order is unavailable");
  const position=order.indexOf(value);
  if(position<0)throw Error("Native queue entry unavailable");
  await queueRPC(s,["set_property","playlist-pos",position]);
 }
 else if(action==="shuffle"&&typeof value==="boolean"){
  if(value!==!!s.shuffle||s.shuffleUncertain){
   if(!(await readOrder()))throw Error("Native queue identities are unavailable");
   s.shuffleUncertain=true;
   try{
    await queueRPC(s,[value?"playlist-shuffle":"playlist-unshuffle"]);
    if(!(await readOrder()))throw Error("Native queue order could not be read");
    s.shuffle=value;s.shuffleUncertain=false;s.orderUncertain=false;
   }catch(error){s.orderUncertain=true;throw error;}
  }
 }
 else if(action==="jump"){
  const epoch=s.loopEpoch||0,index=value?.sourceIndex,seconds=value?.seconds;
  if(!Number.isInteger(index)||index<0||index>=s.size||value?.epoch!==epoch||![-60,-10,10,60].includes(seconds))throw Error("Audio skip selection expired");
  const [current,duration]=await Promise.all(["path","duration"].map(k=>queueGet(s,k).catch(()=>null)));
  if(nativeQueue!==s||(s.loopEpoch||0)!==epoch||current!=="/proc/self/fd/"+(index+4)||!Number.isFinite(duration)||duration<=0)throw Error("Audio skip selection expired");
  await queueRPC(s,["seek",seconds,"relative+exact"]);
 }
 else if(action==="repeat"&&["off","track","queue"].includes(value)){
  s.repeat=await changeRepeat(k=>queueGet(s,k),(k,v)=>queueRPC(s,["set_property",k,v]),value);
 }
 else if(action==="mute"&&typeof value==="boolean")await queueRPC(s,["set_property","mute",value]);
 else if(action==="speed"&&[0.5,0.75,1,1.25,1.5,2].includes(value))await queueRPC(s,["set_property","speed",value]);
 else if(action==="replaygain"&&["no","track","album"].includes(value))await queueRPC(s,["set_property","replaygain",value]);
 else if(action==="pitch-correction"&&typeof value==="boolean")await queueRPC(s,["set_property","audio-pitch-correction",value]);
 else if(action==="audio-layout"&&["auto-safe","mono","stereo","5.1,stereo","7.1,5.1,stereo"].includes(value)){
  await queueRPC(s,["set_property","audio-channels",value]);s.audioLayout=value;
 }
 else if(action==="audio-effect"||action==="audio-equalizer"){
  const graphs=Object.freeze({"audio-echo":"aecho=0.8:0.7:60:0.3","audio-gate":"agate=threshold=0.025:ratio=4:attack=10:release=150","audio-expander":"agate=threshold=0.06:ratio=2:attack=15:release=180","audio-bass":"bass=g=4:f=100","audio-treble":"treble=g=4:f=4000","audio-bandpass":"highpass=f=300,lowpass=f=3400","audio-notch":"bandreject=f=50:t=h:w=10","audio-notch60":"bandreject=f=60:t=h:w=10","audio-softclip":"asoftclip=type=tanh:threshold=0.8","audio-crusher":"acrusher=bits=8:mix=0.5","audio-dc":"highpass=f=10","audio-mono":"aformat=channel_layouts=mono","dialogue":"aformat=channel_layouts=stereo,dialoguenhance=enhance=1","compressor":"acompressor=threshold=0.125:ratio=3:attack=20:release=150","limiter":"alimiter=limit=0.8:level=0","declick":"adeclick","declip":"adeclip","noise-reduction":"afftdn=nr=12:nf=-45","phase":"aphaser","tremolo":"tremolo=f=4:d=0.5","vibrato":"vibrato=f=5:d=0.4","stereo-balance":"aformat=channel_layouts=stereo,stereotools=balance_out=0.2","headphone-wide":"aformat=channel_layouts=stereo,haas","low-cut":"highpass=f=80","high-cut":"lowpass=f=8000", "off":"","chorus":"chorus=0.5:0.7:40:0.4:0.25:2","flanger":"flanger=delay=2:depth=2:regen=0:width=50:speed=0.5","normalize":"dynaudnorm=f=250:g=15:p=0.9","karaoke":"aformat=channel_layouts=stereo,pan=stereo|c0=0.5*c0-0.5*c1|c1=0.5*c1-0.5*c0","crossfeed":"aformat=channel_layouts=stereo,crossfeed=strength=0.5:range=0.5","soxr":"aresample=48000:resampler=soxr:precision=28","bandlimited":"aresample=48000:resampler=swr:filter_size=64:phase_shift=10:cutoff=0.95","fast-resample":"aresample=48000:resampler=swr:filter_size=0:phase_shift=0:linear_interp=0","bandlimited-44100":"aresample=44100:resampler=swr:filter_size=64:phase_shift=10:cutoff=0.95","bandlimited-96000":"aresample=96000:resampler=swr:filter_size=64:phase_shift=10:cutoff=0.95","stereo-wide":"aformat=channel_layouts=stereo,stereowiden=delay=20:feedback=0.25:crossfeed=0.3:drymix=0.8"});
  const frequencies=[31,62,125,250,500,1000,2000,4000,8000,16000];
  const validEQ=v=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===2&&Number.isFinite(v.preamp)&&Math.abs(v.preamp)<=12&&Array.isArray(v.bands)&&v.bands.length===10&&Array.from(v.bands).every(n=>Number.isFinite(n)&&Math.abs(n)<=12);
  const graphEQ=v=>["volume="+v.preamp+"dB",...frequencies.map((f,i)=>"equalizer=f="+f+":t=o:w=1:g="+v.bands[i])].join(",");
  if(action==="audio-equalizer"&&!validEQ(value)||action==="audio-effect"&&(typeof value!=="string"||!Object.hasOwn(graphs,value)))throw Error("Unsupported native audio effect or equalizer");
  const mode=action==="audio-equalizer"?"equalizer":value,eq=mode==="equalizer"?{preamp:value.preamp,bands:[...value.bands]}:null;
  const previous=s.audioEffect===null?null:s.audioEffect||"off",previousEQ=s.audioEqualizer;
  if(mode!==previous||mode==="equalizer"){
   const apply=(m,v)=>m==="off"?queueRPC(s,["af","clr",""]):queueRPC(s,["af","set","lavfi=["+(m==="equalizer"?graphEQ(v):graphs[m])+"]"]);
   try{await apply(mode,eq);s.audioEffect=mode;s.audioEqualizer=eq;}
   catch(_){try{const restore=previous===null?"off":previous;await apply(restore,previousEQ);s.audioEffect=restore;s.audioEqualizer=restore==="equalizer"?previousEQ:null;}catch(_){s.audioEffect=null;s.audioEqualizer=null;}throw Error("Native audio effect unavailable; check the selected runtime or choose Off");}
  }
 }
 else if(["loop-a","loop-b","loop-clear"].includes(action)){
  const epoch=s.loopEpoch||0,index=value?.sourceIndex;
  if(!Number.isInteger(index)||index<0||index>=s.size||value?.epoch!==epoch)throw Error("Audio repeat selection expired");
  const current="/proc/self/fd/"+(index+4);
  const same=async()=>nativeQueue===s&&(s.loopEpoch||0)===epoch&&await queueGet(s,"path").catch(()=>null)===current&&(s.loopEpoch||0)===epoch;
  if(!await same())throw Error("Audio repeat selection expired");
  const set=async(key,v)=>{if(!await same())throw Error("Audio track changed");await queueRPC(s,["set_property","file-local-options/ab-loop-"+key,v]);if(await same())s.loopTouched=true;else throw Error("Audio track changed");};
  if(action==="loop-clear"){await set("b","no");await set("a","no");}
  else {
   const [now,duration,a]=await Promise.all(["time-pos","duration","ab-loop-a"].map(k=>queueGet(s,k).catch(()=>null)));
   if(!Number.isFinite(now)||!Number.isFinite(duration)||now<0||now>=Math.min(duration,86400))throw Error("Repeat requires a finite audio track");
   if(action==="loop-a"){await set("b","no");await set("a",now);}
   else{if(!Number.isFinite(a)||a<0||now-a<0.25||now>=duration-0.1)throw Error("Mark B at least a quarter second after A, before the track ends");await set("b",now);}
  }
  if(!await same())throw Error("Audio track changed");
  s.loopTouched=true;
 }
 else if(action==="chapters"||action==="chapter-select"){
  // Revalidate the current inherited source identity, not merely a playlist position.
  const epoch=s.loopEpoch||0,current=await queueGet(s,"path").catch(()=>null);
  const match=typeof current==="string"?/^\/proc\/self\/fd\/(\d+)$/.exec(current):null;
  const sourceIndex=match?Number(match[1])-4:-1;
  const same=async()=>nativeQueue===s&&(s.loopEpoch||0)===epoch&&await queueGet(s,"path").catch(()=>null)===current&&(s.loopEpoch||0)===epoch;
  if(!Number.isInteger(sourceIndex)||sourceIndex<0||sourceIndex>=s.size||current!=="/proc/self/fd/"+(sourceIndex+4)||!await same())throw Error("Current audio source unavailable");
  const list=await queueGet(s,"chapter-list").catch(()=>null);
  const duration=await queueGet(s,"duration").catch(()=>null);
  const chapters=[];
  if(Array.isArray(list))for(let i=0;i<Math.min(list.length,1000);i++){
   const row=list[i];if(!Number.isFinite(row?.time)||row.time<0||row.time>86400||Number.isFinite(duration)&&row.time>=duration)continue;
   const title=typeof row.title==="string"?row.title.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,160):"";
   chapters.push({index:i,time:row.time,title:title||"Chapter "+(i+1)});
  }
  if(action==="chapter-select"){
   if(value?.sourceIndex!==sourceIndex||value?.epoch!==epoch||!Number.isInteger(value?.chapter)||!chapters.some(c=>c.index===value.chapter))throw Error("Chapter selection is no longer available");
   if(!await same())throw Error("Audio track changed");
   await queueRPC(s,["set_property","chapter",value.chapter]);
  }
  const selected=await queueGet(s,"chapter").catch(()=>null);
  if(await same())chapterInfo={sourceIndex,epoch,chapters,selected:Number.isInteger(selected)?selected:null};
  else if(action==="chapter-select")throw Error("Audio track changed");
 }
 else if(action==="track-details"||action==="audio-stream"){
  const epoch=s.loopEpoch||0,current=await queueGet(s,"path").catch(()=>null);
  const match=typeof current==="string"?/^\/proc\/self\/fd\/(\d+)$/.exec(current):null;
  const sourceIndex=match?Number(match[1])-4:-1;
  const same=async()=>nativeQueue===s&&(s.loopEpoch||0)===epoch&&await queueGet(s,"path").catch(()=>null)===current&&(s.loopEpoch||0)===epoch;
  if(!Number.isInteger(sourceIndex)||sourceIndex<0||sourceIndex>=s.size||current!=="/proc/self/fd/"+(sourceIndex+4)||!await same())throw Error("Current audio source unavailable");
  const [tracks,metadata]=await Promise.all(["track-list","metadata"].map(k=>queueGet(s,k).catch(()=>null)));
  let details=nativeQueueTrackDetails(tracks,metadata);
  if(action==="audio-stream"){
   if(value?.sourceIndex!==sourceIndex||value?.epoch!==epoch||!Number.isInteger(value?.id)||!details.tracks.some(t=>t.id===value.id)||!await same())throw Error("Audio stream selection is no longer available");
   await queueRPC(s,["set_property","file-local-options/aid",value.id]);
   details=nativeQueueTrackDetails(await queueGet(s,"track-list").catch(()=>null),metadata);
  }
  if(await same())trackDetails={sourceIndex,epoch,...details};
 }
 else if(action==="replaygain-preamp"||action==="replaygain-fallback"||action==="replaygain-clip"){
  if(action==="replaygain-clip"?typeof value!=="boolean":!Number.isFinite(value)||value< -12||value>12)throw Error("Invalid ReplayGain setting");
  await queueRPC(s,["set_property",action,value]);
 }
 else if(action==="audio-info"||action==="replaygain-settings"){ /* Read only, below. */ }
 else if(action==="devices")s.devices=nativeQueueDevices(await queueGet(s,"audio-device-list").catch(()=>[]));
 else if(action==="device"&&typeof value==="string"){
  const devices=nativeQueueDevices(await queueGet(s,"audio-device-list").catch(()=>[]));s.devices=devices;
  if(!devices.some(d=>d.name===value))throw Error("Audio device is no longer available");
  await queueRPC(s,["set_property","audio-device",value]);
 }
 else if(action==="seek"){
  const epoch=s.loopEpoch||0,index=value?.sourceIndex,seconds=value?.seconds;
  if(!Number.isInteger(index)||index<0||index>=s.size||value?.epoch!==epoch||!Number.isFinite(seconds)||seconds<0||seconds>86400)throw Error("Audio seek selection expired");
  const [current,duration]=await Promise.all(["path","duration"].map(k=>queueGet(s,k).catch(()=>null)));
  if(nativeQueue!==s||(s.loopEpoch||0)!==epoch||current!=="/proc/self/fd/"+(index+4)||!Number.isFinite(duration)||duration<=0||seconds>duration)throw Error("Audio seek selection expired");
  await queueRPC(s,["seek",seconds,"absolute+exact"]);
 }
 else if(action==="volume"&&Number.isFinite(value)&&value>=0&&value<=100)await queueRPC(s,["set_property","volume",value]);
 else if(action!=="status")throw Error("Invalid native queue control");
 const snapshotEpoch=s.loopEpoch||0;
 const [playlistPosition,position,duration,paused,volume,muted,speed,device,replaygain,pitchCorrection]=await Promise.all(["playlist-pos","time-pos","duration","pause","volume","mute","speed","audio-device","replaygain","audio-pitch-correction"].map(k=>queueGet(s,k).catch(()=>null)));
 const order=await readOrder();
 const [loopFile,loopPlaylist]=await Promise.all([queueGet(s,"loop-file").catch(()=>null),queueGet(s,"loop-playlist").catch(()=>null)]);
 const actualRepeat=repeatMode(loopFile,loopPlaylist);
 if(["replaygain-settings","replaygain-preamp","replaygain-fallback","replaygain-clip"].includes(action)){
  const [preamp,fallback,clip]=await Promise.all(["replaygain-preamp","replaygain-fallback","replaygain-clip"].map(k=>queueGet(s,k).catch(()=>null)));
  const gain=v=>Number.isFinite(v)&&Math.abs(v)<=12?v:null;
  replaygainSettings={preamp:gain(preamp),fallback:gain(fallback),clip:typeof clip==="boolean"?clip:null};
 }
 let audioInfo;
 if(action==="audio-info"||action==="audio-layout"){
  const [decoded,output,bitrate,driver,tracks]=await Promise.all(["audio-params","audio-out-params","audio-bitrate","current-ao","track-list"].map(k=>queueGet(s,k).catch(()=>null)));
  const safeText=v=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,100):null;
  const bounded=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi?v:null;
  const format=v=>v&&typeof v==="object"?{format:safeText(v.format),sampleRate:bounded(v.samplerate,1,1536000),channels:safeText(v.channels),channelCount:bounded(v["channel-count"],1,128)}:null;
  const selected=Array.isArray(tracks)?tracks.slice(0,128).find(t=>t?.type==="audio"&&t.selected===true):null;
  audioInfo={decoded:format(decoded),output:format(output),bitrate:bounded(bitrate,0,1000000000),driver:safeText(driver),codec:safeText(selected?.codec)};
 }
 let repeatRange={a:null,b:null};
 if(s.loopTouched){const epoch=s.loopEpoch||0;const [a,b]=await Promise.all(["ab-loop-a","ab-loop-b"].map(k=>queueGet(s,k).catch(()=>null)));if((s.loopEpoch||0)===epoch){repeatRange={a:Number.isFinite(a)&&a>=0?a:null,b:Number.isFinite(b)&&b>=0?b:null};}}
 const confirmedPosition=await queueGet(s,"playlist-pos").catch(()=>null);
 if(nativeQueue!==s)return null;
 if(!queueSnapshotStable(snapshotEpoch,s.loopEpoch||0,playlistPosition,confirmedPosition))return {transitioning:true};
 if(order&&!s.shuffleUncertain)s.orderUncertain=false;
 const index=Number.isInteger(playlistPosition)&&playlistPosition>=0&&playlistPosition<s.size&&order?order[playlistPosition]:null;
 return {index,trackEpoch:snapshotEpoch,playlistPosition,order,shuffle:!!s.shuffle,shuffleUncertain:!!s.shuffleUncertain,orderUncertain:!!s.orderUncertain,audioLayout:s.audioLayout||"auto-safe",audioEffect:s.audioEffect===null?null:s.audioEffect||"off",audioEqualizer:s.audioEqualizer||null,audioInfo,chapterInfo,trackDetails,replaygainSettings,repeatRange,position,duration,paused,volume,muted,speed,device,replaygain:["no","track","album"].includes(replaygain)?replaygain:null,pitchCorrection:typeof pitchCorrection==="boolean"?pitchCorrection:null,devices:action==="devices"||action==="device"?s.devices:undefined,count:s.size,repeat:actualRepeat};
}

async function digitalAudioDiagnostics(){
 const receivers=[],devices=[];
 if(process.platform==="linux"){
  const root="/proc/asound";
  try{
   const pcm=await fs.promises.readFile(path.join(root,"pcm"),"utf8");
   for(const line of pcm.split("\n").slice(0,128))if(/playback\s+\d+/i.test(line)&&/HDMI|IEC958|S\/PDIF|SPDIF|Digital/i.test(line))devices.push(line.slice(0,180));
  }catch(_){}
  try{
   const cards=(await fs.promises.readdir(root)).filter(name=>/^card\d+$/.test(name)).slice(0,32);
   for(const card of cards){
    try{
     const files=(await fs.promises.readdir(path.join(root,card))).filter(name=>/^eld#\d+\.\d+$/.test(name)).slice(0,32);
     for(const file of files){
      try{const value=parseReceiverELD((await fs.promises.readFile(path.join(root,card,file),"utf8")).slice(0,32768));if(value)receivers.push({...value,connector:card+"/"+file});}catch(_){}
     }
    }catch(_){}
   }
  }catch(_){}
 }
 const list=async flag=>{try{return await processOutput(binary("ffmpeg"),["-hide_banner",flag],5000);}catch(_){return "";}};
 const mpv=digitalMpv();
 const [muxers,outputs,decoders,drivers]=await Promise.all([list("-muxers"),list("-devices"),list("-decoders"),mpv?processOutput(mpv,["--no-config","--ao=help"],5000,65536,digitalEnvironment()).catch(()=>""):""]);
 const decoded=["ac3","eac3","dca","truehd"].filter(name=>decoders.split("\n").some(line=>new RegExp("^\\s*A\\S{5}\\s+"+name+"\\s").test(line)));
 return {platform:process.platform,receivers:receivers.slice(0,32),devices:devices.slice(0,32),
  spdifMuxer:/^\s*E\s+spdif\s/m.test(muxers),alsaOutput:/^\s*alsa\s/m.test(drivers)||/^\s*(?:DE|E)\s+alsa\s/m.test(outputs)||/^\s*D?\s+E\s+alsa\s/m.test(outputs),
  decoders:decoded,backend:digitalSession?.format?"native-digital":"decoded-pcm",passthroughActive:!!digitalSession?.format,nativeRuntime:!!digitalMpv()};
}
// Explicit software decoder selection from the actual private inventory.
const modernVideoDecoders=Object.freeze({av1:["libdav1d","libaom-av1","av1"],avs2:["avs2","libdavs2"],avs3:["avs3","libuavs3d"],evc:["evc","libxevd"],prores_raw:["prores_raw"],apv:["apv"],rv60:["rv60"]});
function modernDecoder(codec,inventory){
 const choices=Object.hasOwn(modernVideoDecoders,codec)?modernVideoDecoders[codec]:null;
 if(!choices)return null;
 const names=new Set(String(inventory).split("\n").flatMap(line=>{const m=/^\s*V[A-Z.]{5}\s+([\w-]+)\s/.exec(line);return m?[m[1]]:[];}));
 return choices.find(name=>names.has(name))||null;
}
let modernDecoderInventory=null;
async function selectModernDecoder(codec){
 if(!Object.hasOwn(modernVideoDecoders,codec))return null;
 if(!modernDecoderInventory)modernDecoderInventory=processOutput(binary("ffmpeg"),["-hide_banner","-decoders"],8000).catch(error=>{modernDecoderInventory=null;throw error;});
 const selected=modernDecoder(codec,await modernDecoderInventory);
 if(!selected)throw Error("Included video decoder unavailable for "+codec.toUpperCase()+"; a compatible native decoder bundle is required.");
 return selected;
}
async function status() {
  if(availability)return availability;
  const ffmpeg=binary("ffmpeg"),ffprobe=binary("ffprobe");
  if(!executable(ffmpeg)||!executable(ffprobe))
    return {ready:false,reason:"Bundled FFmpeg/FFprobe are missing"};
  try {
    const encoders=await processOutput(ffmpeg,["-hide_banner","-encoders"]);
    await processOutput(ffprobe,["-version"],8000);
    availability={...capabilityFromEncoders(encoders),network:await networkFeatures()};
    return availability;
  }catch(error){
    return {ready:false,reason:String(error.message||error).slice(0,200)};
  }
}
function selectedFile(localPath) {
  if(typeof localPath!=="string"||localPath.length>4096||
     !path.isAbsolute(localPath)||localPath.includes("\0"))
    throw new Error("A local selected file is required");
  const stat=fs.statSync(localPath);
  if(!stat.isFile())throw new Error("Selected path is not a file");
  return localPath;
}
async function probe(localPath) {
  // Probing chapters and streams does not require a usable output encoder.
  if(!executable(binary("ffprobe")))throw new Error("Bundled FFprobe is missing");
  const dvd=isDVD(localPath)?localPath:null;
  const network=isNetwork(localPath);
  const transport=network?require("./library-host.cjs").networkTransport(localPath.token):null;
  const file=network?await require("./library-host.cjs").resolveNetworkMedia(localPath.token):dvd?discInput(dvd):selectedFile(localPath);
  const stat=network?null:dvd?verifyDVD(dvd):fs.statSync(file);
  const sequence=!network&&!dvd?sequencePlan(file):null;
  const key=JSON.stringify([file,stat?.dev,stat?.ino,stat?.size,stat?.mtimeMs,stat?.ctimeMs,dvd?.id||null]);
  const cacheable=!network&&!dvd?.drive&&!sequence;
  if(cacheable&&probeCache.has(key))return probeCache.get(key);
  const work=(async()=>{
  if(transport==="rtmps")await requireRTMPSTLS();
  if(["ftp","sftp","smb"].includes(transport))await requireTransfer(transport);
  let stdout;
  try{
    const args=[
    "-v","error","-show_entries",
    "format=duration,format_name,start_time:format_tags=title,artist,album,replaygain_track_gain,replaygain_album_gain,replaygain_track_peak,replaygain_album_peak:stream=index,codec_type,codec_name,profile,pix_fmt,width,height,color_space,color_transfer,color_primaries,color_range,field_order,avg_frame_rate,r_frame_rate,channels,channel_layout,sample_rate,duration:stream_disposition=attached_pic,default:stream_tags=language,title,replaygain_track_gain,replaygain_album_gain,replaygain_track_peak,replaygain_album_peak:stream_side_data=side_data_type,max_luminance,min_luminance,max_content,max_average,dv_profile,dv_level,dv_bl_signal_compatibility_id:chapter=start_time,end_time:chapter_tags=title,artist",
    "-show_chapters","-of","json",...(network?(transport==="rtsp"?rtspInputArgs(require("./library-host.cjs").rtspOptions(localPath.token)):transport==="rtmp"?rtmpInputArgs:transport==="rtmps"?rtmpsInputArgs:transport==="dash"?dashInputArgs:transport==="mms"?mmsInputArgs:["ftp","sftp","smb"].includes(transport)?transferInputArgs(transport):[...networkInputArgs,...(["udp","rtp","srt","rist","virtual"].includes(transport)?["-f","mpegts"]:[])]):dvd?dvdArgs(dvd):[]),"-i"
    ];
    if(transport==="mms"){
      const host=require("./library-host.cjs"),caps=await networkFeatures();
      const candidates=host.mmsCandidates(localPath.token).filter(v=>!caps||caps[new URL(v).protocol.slice(0,-1)]);
      if(!candidates.length)throw Error("Bundled decoder lacks MMS support");
      let lastError;
      for(const address of candidates){try{stdout=await processOutput(binary("ffprobe"),[...args,address],15000);const parsed=JSON.parse(stdout);if(!parsed.streams?.some(s=>s.codec_type==="video"||s.codec_type==="audio"))throw Error("No MMS media tracks");host.selectMMS(localPath.token,address);break;}catch(error){stdout=undefined;lastError=error;}}
      if(stdout===undefined)throw lastError||Error("MMS stream could not be opened");
    }else stdout=await processOutput(binary("ffprobe"),sequence?[...args.slice(0,-1),"-protocol_whitelist","file,pipe",...sequenceInput(sequence).args]:[...args,file],dvd&&!dvd.drive?90000:30000);
  }catch(error){
    if(!network)throw error;
    const failure=require("./library-host.cjs").networkFailure(localPath.token);
    const caps=await networkFeatures();
    const msg=String(error?.message||"");
    const reason={denied:"TV stream denied by broadcaster",offline:"TV stream no longer available",upstream:"TV broadcaster returned an error",format:"Unsupported TV stream format",manifest:"Unsupported HLS manifest",address:"TV stream destination rejected",timeout:"TV stream timed out",connection:"TV stream connection failed"}[failure];
    if(reason)throw Error(reason);
    if(transport==="rtsp")throw Error("RTSP stream could not be opened");
    if(transport==="smb")throw Error("SMB file could not be opened");
    if(transport==="ftp"||transport==="sftp")throw Error(transport==="sftp"?"SFTP file could not be opened or server key is untrusted":"FTP file could not be opened");
    if(transport==="mms"){if(/lacks MMS support/.test(msg))throw Error("Bundled decoder lacks MMS support");throw Error("MMS stream could not be opened");}
    if(transport==="rtmp")throw Error("RTMP stream could not be opened");
    if(transport==="rtmps")throw Error("RTMPS stream could not be opened securely");
    if(transport==="dash"){if(caps&&!caps.dash)throw Error("Bundled decoder lacks DASH support");throw Error("DASH manifest could not be opened");}
    if(transport==="rist"){if(caps&&!caps.rist)throw Error("Bundled decoder lacks RIST support");throw Error("RIST stream could not be opened");}
    if(transport==="srt"){if(caps&&!caps.srt)throw Error("Bundled decoder lacks SRT support");throw Error("SRT stream could not be opened");}
    if(transport!=="http"&&caps&&!caps.mpegts)throw Error("Bundled decoder lacks MPEG-TS support");
    if(transport==="http"&&/\.m3u8$/.test(file)&&caps&&!caps.hls)throw Error("Bundled decoder lacks HLS support");
    if(caps&&!caps.http)throw Error("Bundled decoder lacks HTTP support");
    if(/timed out/i.test(msg))throw Error("TV stream timed out");
    if(transport==="http"){const detail=msg.replace(/https?:\/\/[^\s\x27\x22]+/g,"[stream]").replace(/[\x00-\x1f\x7f]+/g," ").trim().slice(0,150);throw Error("TV stream could not be decoded"+(detail?": "+detail:""));}
    throw Error("TV stream could not be decoded");
  }
  const json=JSON.parse(stdout);
  const streams=Array.isArray(json.streams)?json.streams:[];
  const video=streams.find(s=>s.codec_type==="video"&&!Number(s.disposition?.attached_pic));
  const hasVideo=Boolean(video);
  const hasAudio=streams.some(s=>s.codec_type==="audio");
  if(!hasVideo&&!hasAudio)throw new Error("The selected file has no playable media streams");
  const cdEnd=dvd?.audioCD?Math.max(0,...(Array.isArray(json.chapters)?json.chapters:[]).map(c=>Number(c.end_time)||0)):0;
  const authored=await readSelectedMPLS(dvd);
  const discSegment=bluraySegmentTimeline(dvd,authored);
  const seconds=sequence?sequence.count/sequence.fps:discSegment?.duration??(cdEnd||Number(json.format?.duration)||Number(streams.find(s=>s.codec_type==="audio")?.duration)||(dvd?.bluray&&dvd.chapter>1?null:authored?.duration));
  const fps=frameRate(video?.avg_frame_rate)||frameRate(video?.r_frame_rate);
  const cores=typeof os.availableParallelism==="function"?os.availableParallelism():os.cpus().length;
  const autoSmoothing=Boolean(!sequence&&fps&&fps<59.5&&video?.width<=1280&&video?.height<=720&&
    video?.width>0&&video?.height>0&&cores>=8&&os.totalmem()>=7*1024**3);
  // Return only the four standard ReplayGain tags from selected audio and
  // container metadata, never arbitrary file tags or decoder arguments.
  const replayTags=(...sources)=>{
    const tags={};
    for(const source of sources)for(const [key,value] of Object.entries(source||{}))
      if(typeof value==="string")tags[key.toLowerCase()]=value.slice(0,48);
    return {trackGain:tags.replaygain_track_gain||null,
      albumGain:tags.replaygain_album_gain||null,
      trackPeak:tags.replaygain_track_peak||null,
      albumPeak:tags.replaygain_album_peak||null};
  };
  return {ready:true,duration:Number.isFinite(seconds)&&seconds>0?seconds:null,
    hasVideo,hasAudio,format:String(json.format?.format_name||"").slice(0,120),
    ...(sequence?{imageSequence:{count:sequence.count,fps:sequence.fps,start:sequence.start}}:{}),
    startTime:Number.isFinite(Number(json.format?.start_time))?Number(json.format.start_time):0,
    videoCodec:String(video?.codec_name||""),
    videoPixelFormat:String(video?.pix_fmt||""),
    colorTransfer:String(video?.color_transfer||""),colorPrimaries:String(video?.color_primaries||""),colorSpace:String(video?.color_space||""),colorRange:String(video?.color_range||""),
    hdr:video?.color_transfer==="smpte2084"?"PQ":video?.color_transfer==="arib-std-b67"?"HLG":null,
    hdrMetadata:sourceHDRMetadata(video),
    fieldOrder:["progressive","tt","bb","tb","bt"].includes(video?.field_order)?video.field_order:"unknown",
    videoStreamIndex:hasVideo?video.index:null,sourceFps:fps,autoSmoothing,
    videoTracks:streams.filter(s=>s.codec_type==="video"&&!Number(s.disposition?.attached_pic))
      .slice(0,16).map((s,index)=>({
        index,streamIndex:s.index,codec:String(s.codec_name||"").slice(0,60),
        pixelFormat:String(s.pix_fmt||""),width:Number(s.width)||null,height:Number(s.height)||null,
        colorTransfer:String(s.color_transfer||""),colorPrimaries:String(s.color_primaries||""),
        colorSpace:String(s.color_space||""),colorRange:String(s.color_range||""),
        fieldOrder:["progressive","tt","bb","tb","bt"].includes(s.field_order)?s.field_order:"unknown",
        sourceFps:frameRate(s.avg_frame_rate)||frameRate(s.r_frame_rate),
        hdr:s.color_transfer==="smpte2084"?"PQ":s.color_transfer==="arib-std-b67"?"HLG":null,
        hdrMetadata:sourceHDRMetadata(s),default:s.disposition?.default===1,
        language:String(s.tags?.language||"").slice(0,20),title:String(s.tags?.title||"").slice(0,100)
      })),
    width:Number(video?.width)||null,height:Number(video?.height)||null,
    audioCodec:String(streams.find(s=>s.codec_type==="audio")?.codec_name||""),
    replayGain:replayTags(json.format?.tags),
    audioTracks:streams.filter(s=>s.codec_type==="audio").map((s,index)=>({
      replayGain:replayTags(json.format?.tags,s.tags),
      index,streamIndex:s.index,codec:String(s.codec_name||""),profile:String(s.profile||"").slice(0,40),default:s.disposition?.default===1,
      channels:Number(s.channels)||null,layout:String(s.channel_layout||"").slice(0,40),sampleRate:Number(s.sample_rate)||null,
      language:String(s.tags?.language||"").slice(0,20),
      title:String(s.tags?.title||"").slice(0,100)
    })),
    subtitleTracks:streams.filter(s=>s.codec_type==="subtitle")
      .map((s,index)=>({
        index,streamIndex:s.index,codec:String(s.codec_name||"").slice(0,60),
        language:String(s.tags?.language||"").slice(0,20),
        title:String(s.tags?.title||"").slice(0,100)
      })),
    ...(dvd?.audioCD?{discMetadata:{title:String(json.format?.tags?.title||"").slice(0,180),artist:String(json.format?.tags?.artist||"").slice(0,180)},cdTracks:(Array.isArray(json.chapters)?json.chapters:[]).slice(0,99).map((chapter,index)=>({number:index+1,start:Number(chapter.start_time),end:Number(chapter.end_time),title:String(chapter.tags?.title||"").slice(0,180),artist:String(chapter.tags?.artist||"").slice(0,180)})).filter(track=>Number.isFinite(track.start)&&Number.isFinite(track.end)&&track.start>=0&&track.end>track.start)}:{}),
    chapters:discSegment?discSegment.chapters.slice(0,500):(Array.isArray(json.chapters)&&json.chapters.length?json.chapters:(dvd?.bluray&&dvd.chapter>1?[]:(authored?.chapters||[])).map(start_time=>({start_time}))).slice(0,500)
      .map((chapter,index)=>({
        startTime:Number(chapter.start_time),
        text:String(chapter.tags?.title||"Chapter "+(index+1)).slice(0,180)
      }))
      .filter(chapter=>Number.isFinite(chapter.startTime)&&chapter.startTime>=0)
      .sort((a,b)=>a.startTime-b.startTime)};
  })();
  if(cacheable)probeCache.set(key,work);
  if(probeCache.size>MAX_CACHED_PROBES)
    probeCache.delete(probeCache.keys().next().value);
  try{return await work;}
  catch(error){probeCache.delete(key);throw error;}
}
// Read presentation timestamps from the selected video stream. Bounded
// windows and one in-flight probe avoid indexing an entire film in RAM.
async function adjacentFrame(localPath,position,direction){
  if(![-1,1].includes(direction)||!Number.isFinite(position)||position<0||position>7*86400)
    throw Error("Invalid frame step");
  if(frameProbeBusy)throw Error("Frame lookup is already running");
  frameProbeBusy=true;
  try{
    const file=selectedFile(localPath),info=await probe(file);
    if(!info.hasVideo)throw Error("No video stream");
    if(info.imageSequence){const {fps,count}=info.imageSequence,index=Math.floor(position*fps+0.00025)+direction;if(index<0||index>=count)return null;return {target:index/fps,sample:index/fps};}
    const stat=fs.statSync(file),key=JSON.stringify([file,stat.size,stat.mtimeMs,info.videoStreamIndex]);
    const select=times=>{
      // The current frame is the final timestamp at or before the playhead.
      // Do not estimate a fixed FPS, including on variable-frame-rate files.
      const epsilon=0.00025;
      let index=-1;
      for(let i=0;i<times.length&&times[i]<=position+epsilon;i++)index=i;
      if(index<0&&position>0.001)return null;
      const targetIndex=index+direction;
      if(targetIndex<0||targetIndex>=times.length)return null;
      const target=times[targetIndex],next=times[targetIndex+1];
      return {target,sample:Number.isFinite(next)&&next>target?
        target+Math.min(0.005,(next-target)/2):target};
    };
    if(frameCache?.key===key&&frameCache.times[0]<=position+0.00025&&
       frameCache.times.at(-1)>position){
      const result=select(frameCache.times);
      if(result)return result;
    }
    for(const lookback of [3,15,45]){
      const begin=Math.max(0,position-lookback),end=position+3;
      const interval=(begin===0?"":(begin+info.startTime).toFixed(6))+"%"+(end+info.startTime).toFixed(6);
      const data=await processOutput(binary("ffprobe"),[
        "-v","error","-select_streams",String(info.videoStreamIndex),
        "-read_intervals",interval,"-show_frames","-show_entries",
        "frame=best_effort_timestamp_time","-of","json","-i",file
      ],18000,1024*1024);
      const json=JSON.parse(data);
      const times=[...new Set((Array.isArray(json.frames)?json.frames:[])
        .map(frame=>Number(frame.best_effort_timestamp_time)-info.startTime)
        .filter(value=>Number.isFinite(value)&&value>=-0.00025)
        .map(value=>Math.max(0,value)))].sort((a,b)=>a-b);
      frameCache={key,times};
      // If a bounded probe did not reach the playhead, do not mistake
      // its final decoded frame for the current one.
      const reachesPlayhead=times.at(-1)>=position-0.00025||
        (info.duration!==null&&end>=info.duration&&position<=info.duration&&times.length>0);
      const result=reachesPlayhead?select(times):null;
      if(result)return result;
      if(begin===0)break;
    }
    return null;
  }finally{frameProbeBusy=false;}
}
function nativeBitmapDecoder(codec,network=false,recorded=false){
 const codecs={dvb_subtitle:"dvbsub",hdmv_pgs_subtitle:"pgssub",dvd_subtitle:"dvdsub",xsub:"xsub"};
 return typeof codec==="string"&&Object.hasOwn(codecs,codec)?codecs[codec]:(network||recorded)&&codec==="dvb_teletext"?"libzvbi_teletextdec":null;
}
function normalizeBlurayCapabilities(r){
 if(!r||typeof r.version!=="string"||!/^1\.\d+\.\d+$/.test(r.version)||!["firstPlay","topMenu","noMenu","javaDetected","javaHandled"].every(k=>typeof r[k]==="boolean")||!["hdmv","bdj","unsupported"].every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=100000))return null;
 return {version:r.version,firstPlay:r.firstPlay,topMenu:r.topMenu,noMenu:r.noMenu,javaDetected:r.javaDetected,javaHandled:r.javaHandled,hdmv:r.hdmv,bdj:r.bdj,unsupported:r.unsupported};
}
const blurayCapabilitiesPython="import ctypes as C, ctypes.util, json, os, sys\nfrom pathlib import Path\nP=C.c_void_p\nU=C.c_uint32\nB=C.c_uint8\nclass Disc(C.Structure):\n    _fields_=[(\"detected\",B),(\"name\",P),(\"volume\",P),(\"id\",B*20),\n      (\"no_menu\",B),(\"first_play\",B),(\"top_menu\",B),(\"titles\",U),\n      (\"title_table\",P),(\"first_title\",P),(\"top_title\",P),\n      (\"hdmv\",U),(\"bdj\",U),(\"unsupported\",U),(\"bdj_detected\",B),\n      (\"bdj_supported\",B),(\"jvm\",B),(\"bdj_handled\",B)]\ndef main():\n    names=[str(p) for p in sorted(Path(sys.argv[2]).glob(\"libbluray.so*\")) if p.is_file()]\n    names.append(ctypes.util.find_library(\"bluray\"))\n    lib=None\n    for name in names:\n        if not name: continue\n        try:\n            candidate=C.CDLL(name)\n            if all(hasattr(candidate,k) for k in (\"bd_open\",\"bd_close\",\"bd_get_version\",\"bd_get_disc_info\")):\n                lib=candidate\n                break\n        except OSError: pass\n    if lib is None: return None\n    def bind(n,r,*args):\n        f=getattr(lib,n);f.restype=r;f.argtypes=args;return f\n    version=bind(\"bd_get_version\",None,C.POINTER(C.c_int),C.POINTER(C.c_int),C.POINTER(C.c_int))\n    a,b,c=C.c_int(),C.c_int(),C.c_int()\n    version(C.byref(a),C.byref(b),C.byref(c))\n    # This public struct prefix matches the modern libbluray 1.x ABI.\n    if a.value!=1 or b.value<1: return None\n    op=bind(\"bd_open\",P,C.c_char_p,C.c_char_p)\n    close=bind(\"bd_close\",None,P)\n    get=bind(\"bd_get_disc_info\",C.POINTER(Disc),P)\n    disc=op(os.fsencode(sys.argv[1]),None)\n    if not disc: return None\n    try:\n        ptr=get(disc)\n        if not ptr: return None\n        d=ptr.contents\n        if d.detected!=1 or any(v>100000 for v in (d.titles,d.hdmv,d.bdj,d.unsupported)): return None\n        return {\"version\":f\"{a.value}.{b.value}.{c.value}\",\"firstPlay\":bool(d.first_play),\"topMenu\":bool(d.top_menu),\n                \"noMenu\":bool(d.no_menu),\"hdmv\":d.hdmv,\"bdj\":d.bdj,\"unsupported\":d.unsupported,\n                \"javaDetected\":bool(d.jvm),\"javaHandled\":bool(d.bdj_handled)}\n    finally: close(disc)\ntry: print(json.dumps(main(),separators=(\",\",\":\")))\nexcept Exception: print(\"null\")\n";
let blurayCapabilitiesBusy=false;
const opticalDiscChecks=new Set();
async function systemBlurayCapabilities(event,id){
 if(!onlyWindow(event)||!opticalX11Ready(process.platform,process.env))return null;
 const source=await resolvePlaybackSource({kind:"dvd",id});
 if(!source.bluray||!onlyWindow(event)||opticalDiscChecks.size)return null;
 opticalDiscChecks.add(source);
 try{
  verifyDVD(source);
  // Empty search directory forces the shared capability probe to use the system library, never the private decoder bundle.
  const raw=await processOutput(binary("python3"),["-I","-c",blurayCapabilitiesPython,source.path,"/dev/null"],15000,8192,opticalRuntimeEnv());
  if(!onlyWindow(event))return null;
  verifyDVD(source);return normalizeBlurayCapabilities(JSON.parse(raw));
 }catch(_){return null;}finally{opticalDiscChecks.delete(source);}
}
async function blurayCapabilities(id){
 if(blurayCapabilitiesBusy)throw Error("Blu-ray capability check is busy");
 const source=await resolvePlaybackSource({kind:"dvd",id});
 if(!source.bluray||process.platform!=="linux")return null;
 if(blurayCapabilitiesBusy)throw Error("Blu-ray capability check is busy");
 blurayCapabilitiesBusy=true;
 try{
  verifyDVD(source);
  const result=JSON.parse(await processOutput(binary("python3"),["-I","-c",blurayCapabilitiesPython,source.path,path.join(app.getAppPath(),"lib")],15000,8192));
  verifyDVD(source);return normalizeBlurayCapabilities(result);
 }finally{blurayCapabilitiesBusy=false;}
}

function teletextPage(value="subtitle"){
 if(value==="subtitle"||value===undefined)return "subtitle";
 if(typeof value!=="string"||!/^[1-8][0-9]{2}$/.test(value))throw Error("Enter a teletext page from 100 to 899");
 return value;
}

async function subtitleVtt(localPath,index,page="subtitle") {
  const info=await probe(localPath);
  const ordinal=Number(index);
  if(!Number.isInteger(ordinal)||ordinal<0 ||
     ordinal>=info.subtitleTracks.length)
    throw new Error("Subtitle track is not available");
  const codec=info.subtitleTracks[ordinal].codec.toLowerCase();
  const teletext=codec==="dvb_teletext";
  const selectedPage=teletext?teletextPage(page):"subtitle";
  if(teletext){
    const decoders=await processOutput(binary("ffmpeg"),["-hide_banner","-decoders"],8000);
    if(!/\blibzvbi_teletextdec\b/.test(decoders))throw Error("Bundled teletext decoder unavailable");
  }
  // FFmpeg's WebVTT encoder converts text captions. Bitmap subtitles such
  // as PGS or DVD VobSub require the separate graphics path.
  if(!teletext&&!/^(subrip|ass|ssa|webvtt|mov_text|text|ttml|microdvd|sami|realtext|subviewer|subviewer1|mpl2|jacosub|pjs|vplayer|stl|eia_608)$/.test(codec))
    throw new Error("This subtitle track is graphical or unsupported");
  const data=await processOutput(binary("ffmpeg"),[
    "-hide_banner","-v","error","-nostdin",
    ...(teletext?["-c:s:"+ordinal,"libzvbi_teletextdec","-txt_format","text","-txt_page",selectedPage]:[]),
    "-i",selectedFile(localPath),"-map","0:s:"+ordinal,
    "-c:s","webvtt","-f","webvtt","pipe:1"
  ],90000,4*1024*1024);
  if(!/^WEBVTT\s/m.test(data)||data.length>4*1024*1024)
    throw new Error("This subtitle track cannot be converted to text captions");
  if(!/^\s*(?:\d+:)?[0-5]\d:[0-5]\d\.\d{3}\s*-->\s*(?:\d+:)?[0-5]\d:[0-5]\d\.\d{3}/m.test(data))
    throw new Error(teletext?"No captions found on the selected teletext page":"No timed text captions found in this track");
  return data;
}
function clearConversionProgress() {
  if(windowRef&&!windowRef.isDestroyed())windowRef.setProgressBar(-1);
}
function cancelStream() {
  clearConversionProgress();
  if(!session)return;
  const old=session;session=null;
  try {old.process?.kill("SIGTERM");} catch(_){}
  try {old.response?.end();} catch(_){}
}
// Bounded live WebVTT update cache, tied to one native decoder session.
function feedLiveTeletext(cache,chunk){
 if(typeof chunk!=="string"||!chunk)return;
 cache.pending=(cache.pending+chunk).replace(/\r\n/g,"\n");
 if(cache.pending.length>65536){cache.pending="";return;}
 const blocks=cache.pending.split(/\n[ \t]*\n/);cache.pending=blocks.pop()||"";
 for(const block of blocks){
  const lines=block.split("\n"),i=lines.findIndex(l=>/^\s*(?:\d+:)?[0-5]\d:[0-5]\d\.\d{3}\s+-->/.test(l));
  if(i<0)continue;
  const timing=lines[i].trim().slice(0,128),body=lines.slice(i+1).join("\n").replace(/<[^>\n]*>/g,"").replace(/&(?:amp|lt|gt|nbsp|lrm|rlm);/g,e=>({"&amp;":"&","&lt;":"<","&gt;":">","&nbsp;":" ","&lrm;":"","&rlm;":""}[e])).trim().slice(0,4096);
  if(!body)continue;
  const prior=cache.rows[cache.rows.length-1];
  if(prior?.body===body&&prior.timing===timing)continue;
  cache.rows.push({id:++cache.sequence,timing,body});
  if(cache.rows.length>64)cache.rows.shift();
 }
}

// DVB EN 300 472 base-level plain-text page cache, from the dedicated
// subtitle-only MPEG-TS output PID 256. No extra upstream connection.
const TT_HAM=[0x15,0x02,0x49,0x5e,0x64,0x73,0x38,0x2f,0xd0,0xc7,0x8c,0x9b,0xa1,0xb6,0xfd,0xea];
function ttReverse(v){v=((v&0x55)<<1)|((v>>>1)&0x55);v=((v&0x33)<<2)|((v>>>2)&0x33);return ((v&15)<<4)|(v>>>4);}
function ttBits(v){let n=0;for(;v;v&=v-1)n++;return n;}
function ttHam(v){v=ttReverse(v);for(let i=0;i<16;i++)if(ttBits(v^TT_HAM[i])<=1)return i;return -1;}
// ETSI EN 300 706 clauses 8.3 and 12.3. Original bounded X/26 decoder.
function ttHam24(bytes){
 if(bytes.length!==3)return -1;
 let word=ttReverse(bytes[0])|(ttReverse(bytes[1])<<8)|(ttReverse(bytes[2])<<16);
 let syndrome=0;
 for(let bit=1;bit<=16;bit<<=1){
  let parity=0;
  for(let p=1;p<=23;p++)if(p&bit)parity^=(word>>>(p-1))&1;
  if(parity!==1)syndrome|=bit;
 }
 const odd=ttBits(word)%2===1;
 if(syndrome){if(odd||syndrome>23)return -1;word^=1<<(syndrome-1);}
 else if(!odd)word^=1<<23;
 let data=0,index=0;
 for(let p=1;p<=23;p++)if(p&(p-1)){data|=((word>>>(p-1))&1)<<index;index++;}
 return data;
}
const TT_ACCENTS=["","\u0300","\u0301","\u0302","\u0303","\u0304","\u0306","\u0307","\u0308",null,"\u030a","\u0327",null,"\u030b","\u0328","\u030c"];
// Default Latin G2 printable subset, ETSI EN 300 706 table 37. Unassigned and standalone diacritic cells are not substituted.
const TT_LATIN_G2=Object.freeze({"32":" ","33":"¡","34":"¢","35":"£","36":"$","37":"¥","38":"#","39":"§","40":"¤","41":"‘","42":"“","43":"«","44":"←","45":"↑","46":"→","47":"↓","48":"°","49":"±","50":"²","51":"³","52":"×","53":"µ","54":"¶","55":"·","56":"÷","57":"’","58":"”","59":"»","60":"¼","61":"½","62":"¾","63":"¿","80":"—","81":"¹","82":"®","83":"©","84":"™","85":"♪","86":"€","87":"‰","88":"α","92":"⅛","93":"⅜","94":"⅝","95":"⅞","96":"Ω","97":"Æ","98":"Đ","99":"ª","100":"Ħ","102":"Ĳ","103":"Ŀ","104":"Ł","105":"Ø","106":"Œ","107":"º","108":"Þ","109":"Ŧ","110":"Ŋ","111":"ŉ","112":"ĸ","113":"æ","114":"đ","115":"ð","116":"ħ","117":"ı","118":"ĳ","119":"ŀ","120":"ł","121":"ø","122":"œ","123":"ß","124":"þ","125":"ŧ","126":"ŋ","127":"■"});
function ttEnhancementCells(packets,charset=null){
 const out={};let row=0,active=charset;
 for(let dc=0;dc<16;dc++){
  const packet=packets?.[dc];if(!packet)break;
  for(const triplet of packet){
   // A corrupt or unsupported object/charset command invalidates the remaining
   // position context. Do not guess a new character location.
   if(triplet<0)return out;
   const address=triplet&63,mode=(triplet>>>6)&31,data=triplet>>>11;
   if(address>=40){
    if(mode===31)return out;
    if(mode===1||mode===4){const next=address===40?24:address-40;if(next!==row)active=charset;row=next;}
    else if(mode===7&&address===63){if(row!==0)active=charset;row=0;}
    else if(mode>=16)return out;
    continue;
   }
   if(mode===8){active=ttCharset(data);if(!active)return out;continue;} // modified character-set designation
   if(data<32||row===0&&address<8)continue;
   if(mode===9){out[row*40+address]=active?.glyphs?.[data]||(data===127?"■":String.fromCharCode(data));continue;}
   if(mode===15){const glyph=(active?.g2||TT_LATIN_G2)[data];if(glyph!==undefined)out[row*40+address]=glyph;continue;}
   if(mode<16)continue;
   const mark=TT_ACCENTS[mode&15];
   if(mark===null)continue;
   if(mark&&!((data>=65&&data<=90)||(data>=97&&data<=122)))continue;
   const glyph=mode===16&&data===42?"@":((active?.glyphs?.[data]||String.fromCharCode(data))+(mark||"")).normalize("NFC");
   out[row*40+address]=glyph;
  }
 }
 return out;
}
// Keep parity-checked spacing attributes for base-level graphical pages.
function ttDisplayRow(bytes,prefix=0){
 const cells=Array(prefix).fill(32);
 for(const raw of bytes){const b=ttReverse(raw);cells.push(ttBits(b)%2===1?b&127:32);}
 return cells.slice(0,40);
}
// National G0 subsets adapted from VLC 3.0.21 modules/codec/telx.c
// Copyright (C) 2007 Vincent Penne; ProjectX decoder (c) 2001-2005 dvb.matt.
// LGPL-2.1-or-later; see THIRD_PARTY_NOTICES.md.
const TT_NATIONAL=[{"35":"£","36":"$","64":"@","91":"«","92":"½","93":"»","94":"^","95":"#","96":"-","123":"¼","124":"¦","125":"¾","126":"÷"},{"35":"é","36":"ï","64":"à","91":"ë","92":"ê","93":"ù","94":"î","95":"#","96":"è","123":"â","124":"ô","125":"û","126":"ç"},{"35":"#","36":"¤","64":"É","91":"Ä","92":"Ö","93":"Å","94":"Ü","95":"_","96":"é","123":"ä","124":"ö","125":"å","126":"ü"},{"35":"#","36":"ů","64":"č","91":"ť","92":"ž","93":"ý","94":"í","95":"ř","96":"é","123":"á","124":"ě","125":"ú","126":"š"},{"35":"#","36":"$","64":"§","91":"Ä","92":"Ö","93":"Ü","94":"^","95":"_","96":"°","123":"ä","124":"ö","125":"ü","126":"ß"},{"35":"ç","36":"$","64":"¡","91":"á","92":"é","93":"í","94":"ó","95":"ú","96":"¿","123":"ü","124":"ñ","125":"è","126":"à"},{"35":"£","36":"$","64":"é","91":"°","92":"ç","93":"»","94":"^","95":"#","96":"ù","123":"à","124":"ò","125":"è","126":"ì"},{"35":"#","36":"¤","64":"Ţ","91":"Â","92":"Ş","93":"Ă","94":"Î","95":"ı","96":"ţ","123":"â","124":"ş","125":"ă","126":"î"}];
// ETSI EN 300 706 V1.2.1 tables 32, 33, 36, 38–43.
// Character codes are mapped to Unicode; bitmap glyph shapes are not reproduced.
const TT_OPTION_CODES=[35,36,64,91,92,93,94,95,96,123,124,125,126];
const ttOption=s=>Object.fromEntries(TT_OPTION_CODES.map((code,i)=>[code,Array.from(s)[i]]));
const TT_EXTRA_NATIONAL={
 polish:ttOption("#ńąŻŚŁćóężśłź"),
 turkish:ttOption("₺ğİŞÖÇÜĞışöçü"),
 estonian:ttOption("#õŠÄÖŽÜÕšäöžü"),
 baltic:ttOption("#$ŠėęŽčūšąųžį"),
 southSlavic:ttOption("#ËČĆŽĐŠëčćžđš"),
 romanian:ttOption("#¤ŢÂŞĂÎıţâşăî"),
 english:ttOption("£$@←½→↑#—¼‖¾÷"),
 italian:ttOption("£$é°ç→↑#ùàòèì"),
};
const TT_LATIN_OPTIONS={0:TT_EXTRA_NATIONAL.english,1:TT_NATIONAL[4],2:TT_NATIONAL[2],3:TT_EXTRA_NATIONAL.italian,4:TT_NATIONAL[1],5:TT_NATIONAL[5],6:TT_NATIONAL[3],8:TT_EXTRA_NATIONAL.polish,9:TT_NATIONAL[4],10:TT_NATIONAL[2],11:TT_EXTRA_NATIONAL.italian,12:TT_NATIONAL[1],14:TT_NATIONAL[3],16:TT_EXTRA_NATIONAL.english,17:TT_NATIONAL[4],18:TT_NATIONAL[2],19:TT_EXTRA_NATIONAL.italian,20:TT_NATIONAL[1],21:TT_NATIONAL[5],22:TT_EXTRA_NATIONAL.turkish,29:TT_EXTRA_NATIONAL.southSlavic,31:TT_EXTRA_NATIONAL.romanian,33:TT_NATIONAL[4],34:TT_EXTRA_NATIONAL.estonian,35:TT_EXTRA_NATIONAL.baltic,38:TT_NATIONAL[3],54:TT_EXTRA_NATIONAL.turkish};
const ttAlphabet=(s,extra={})=>({...Object.fromEntries(Array.from(s,(v,i)=>[64+i,v])),...extra});
const TT_CYRILLIC_1=ttAlphabet("ЧАБЦДЕФГХИЈКЛМНОПЌРСТУВЃЉЊЗЋЖЂШЏчабцдефгхијклмнопќрстувѓљњзћжђш■");
const TT_CYRILLIC_2=ttAlphabet("ЮАБЦДЕФГХИЙКЛМНОПЯРСТУЖВЬЪЗШЭЩЧЫюабцдефгхийклмнопярстужвьъзшэщч■",{38:"ы"});
const TT_CYRILLIC_3=ttAlphabet("ЮАБЦДЕФГХИЙКЛМНОПЯРСТУЖВЬІЗШЄЩЧЇюабцдефгхийклмнопярстужвьізшєщч■",{38:"ї"});
const TT_GREEK=ttAlphabet("ΪΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡ΄ΣΤΥΦΧΨΩΊΫάέήίϋαβγδεζηθικλμνξοπρςστυφχψωϊύόώ■",{60:"«",62:"»"});
const TT_CYRILLIC_G2={...TT_LATIN_G2,89:"Ł",90:"ł",91:"ß",92:"⅛",93:"⅜",94:"⅝",95:"⅞",...Object.fromEntries(Array.from("DEFGIJKLNQRSUVWZdefgijklnqrsuvwz",(v,i)=>[96+i,v]))};
delete TT_CYRILLIC_G2[38];delete TT_CYRILLIC_G2[40];
const TT_GREEK_G2={...TT_LATIN_G2,33:"a",34:"b",36:"e",37:"h",38:"i",40:":",43:"k",53:"m",54:"n",55:"p",59:"t",63:"×",80:"?",89:"Ι",90:"Ύ",91:"Ω"};
for(const [i,c] of Array.from("CDFGJLQRSUVWYZΆΉcdfgjlqrsuvwyzΈ■").entries())TT_GREEK_G2[96+i]=c;
function ttCharset(code){
 if(Object.hasOwn(TT_LATIN_OPTIONS,code))return {glyphs:TT_LATIN_OPTIONS[code],g2:TT_LATIN_G2};
 if(code===32)return {glyphs:TT_CYRILLIC_1,g2:TT_CYRILLIC_G2};
 if(code===36)return {glyphs:TT_CYRILLIC_2,g2:TT_CYRILLIC_G2};
 if(code===37)return {glyphs:TT_CYRILLIC_3,g2:TT_CYRILLIC_G2};
 if(code===55)return {glyphs:TT_GREEK,g2:TT_GREEK_G2};
 return null;
}
function ttDesignation(unit,magazine){
 const dc=ttHam(unit[4]);if(dc!==0&&dc!==4)return null;
 const a=ttHam24(unit.subarray(5,8)),b=ttHam24(unit.subarray(8,11));
 // Only basic text-page format 1 / magazine-wide text designations.
 if(a<0||b<0||(a&127)!==0)return null;
 return {dc,primary:(a>>>7)&127,secondary:((a>>>14)&15)|((b&7)<<4)};
}
function ttPageCharset(cache,entry){
 const mag=Number(entry.page[0])&7;
 const d=entry.designation?.[0]||entry.designation?.[4]||cache.designations?.[mag]?.[0]||cache.designations?.[mag]?.[4];
 const primary=d?ttCharset(d.primary):null;
 return {primary:primary||{glyphs:TT_NATIONAL[entry.subset]||TT_NATIONAL[0],g2:d?{}:TT_LATIN_G2},secondary:d?ttCharset(d.secondary):null};
}
function ttSecondaryCells(display,secondary){
 const out={};if(!secondary)return out;
 for(let y=0;y<display.length;y++){
  let alternate=false,graphics=false;
  for(let x=0;x<display[y].length;x++){
   const c=display[y][x];
   if(c===27){alternate=!alternate;continue;}
   if(c<=7)graphics=false;
   else if(c>=16&&c<=23)graphics=true;
   if(!alternate||c<32||graphics&&(c<=63||c>=96))continue;
   out[y*40+x]=secondary.glyphs[c]||(c===127?"■":String.fromCharCode(c));
  }
 }
 return out;
}
function ttText(cells,subset,overlays=null,row=0,glyphOverride=null){
 let text="",graphics=false,conceal=false;
 const glyphs=glyphOverride||TT_NATIONAL[subset]||TT_NATIONAL[0];
 for(let x=0;x<cells.length;x++){
  const c=cells[x],overlay=overlays?.[row*40+x];
  if(c<32){if(c<=7){graphics=false;conceal=false;}else if(c>=16&&c<=23){graphics=true;conceal=false;}else if(c===24)conceal=true;text+=conceal?" ":overlay||" ";continue;}
  text+=conceal?" ":overlay||(graphics&&(c>=32&&c<=63||c>=96&&c<=127)?" ":c===127?"■":glyphs[c]||String.fromCharCode(c));
 }
 return text.trimEnd();
}
// X/27/0 editorial page links, Hamming 8/4 protected.
function ttEditorialLinks(unit,mag){
 if(unit.length!==44||ttHam(unit[4])!==0)return null;
 const control=ttHam(unit[41]);if(control<0)return null;
 if(!(control&8))return [];
 const links=[];
 for(const slot of [0,1,2,3,5]){
  const n=Array.from(unit.subarray(5+6*slot,11+6*slot),ttHam);
  if(n.some(v=>v<0)||n[0]>9||n[1]>9)continue;
  const relative=(n[3]>>>3)|((n[5]&12)>>>1);
  const targetMag=(mag^relative)||8;
  const sub=n[2]|((n[3]&7)<<4)|(n[4]<<8)|((n[5]&3)<<12);
  links.push({slot,page:String(targetMag*100+n[1]*10+n[0]),sub:sub===0x3f7f?"":sub.toString(16).padStart(4,"0")});
 }
 return links;
}
function ttBroadcastCache(){return {tail:Buffer.alloc(0),pes:Buffer.alloc(0),cc:null,mag:Array(8).fill(null),designations:Array.from({length:8},()=>({})),pages:new Map(),serial:false,revision:0,ended:false};}
function ttLine(cache,unit){
 if(unit.length!==44||unit[1]!==0xe4)return;
 const a=ttHam(unit[2]),b=ttHam(unit[3]);if(a<0||b<0)return;
 const mag=a&7,row=(a>>>3)|(b<<1);
 if(row===0){
  const n=Array.from(unit.subarray(4,12),ttHam);
  if(n.some(v=>v<0)){cache.mag.fill(null);return;}
  if(cache.serial||n[7]&1)cache.mag.fill(null);cache.serial=!!(n[7]&1);
  if(n[0]>9||n[1]>9){cache.mag[mag]=null;return;}
  const page=String((mag||8)*100+n[1]*10+n[0]),sub=((n[2]|((n[3]&7)<<4)|(n[4]<<8)|((n[5]&3)<<12))).toString(16).padStart(4,"0");
  const key=page+"."+sub;
  let entry=cache.pages.get(key);
  if(!entry)entry={page,sub,rows:Array(25).fill(""),display:Array.from({length:25},()=>Array(40).fill(32)),revision:0};
  if(n[3]&8){entry.rows.fill("");entry.display=Array.from({length:25},()=>Array(40).fill(32));entry.enhancements=[];entry.links=[];entry.designation={};}
  entry.subset=(n[7]>>>1)&7;entry.display[0]=ttDisplayRow(unit.subarray(12),8);entry.rows[0]=ttText(entry.display[0],entry.subset);entry.revision=++cache.revision;
  cache.pages.delete(key);cache.pages.set(key,entry);
  while(cache.pages.size>256){const oldest=cache.pages.keys().next().value;cache.pages.delete(oldest);for(let i=0;i<8;i++)if(cache.mag[i]===oldest)cache.mag[i]=null;}
  cache.mag[mag]=key;
 }else if(row===28||row===29){
  const d=ttDesignation(unit,row===29);if(!d)return;
  if(row===29){cache.designations||=Array.from({length:8},()=>({}));const previous=cache.designations[mag][d.dc];if(JSON.stringify(previous)===JSON.stringify(d))return;cache.designations[mag][d.dc]=d;for(const e of cache.pages.values())if((Number(e.page[0])&7)===mag)e.revision=++cache.revision;}
  else {const e=cache.pages.get(cache.mag[mag]);if(!e)return;e.designation||={};if(JSON.stringify(e.designation[d.dc])!==JSON.stringify(d)){e.designation[d.dc]=d;e.revision=++cache.revision;}}
 }else if(row===27){
  const entry=cache.pages.get(cache.mag[mag]);if(!entry)return;
  const links=ttEditorialLinks(unit,mag);if(links===null)return;
  if(JSON.stringify(entry.links||[])!==JSON.stringify(links)){entry.links=links;entry.revision=++cache.revision;}
 }else if(row===26){
  const entry=cache.pages.get(cache.mag[mag]),dc=ttHam(unit[4]);if(!entry||dc<0)return;
  const packet=Array.from({length:13},(_,i)=>ttHam24(unit.subarray(5+i*3,8+i*3)));
  if(packet.some(v=>v<0))return;
  entry.enhancements||=[];
  if(JSON.stringify(entry.enhancements[dc])!==JSON.stringify(packet)){entry.enhancements[dc]=packet;entry.revision=++cache.revision;}
 }else if(row>=1&&row<=24){
  const key=cache.mag[mag],entry=cache.pages.get(key);if(!entry)return;
  const display=ttDisplayRow(unit.subarray(4)),body=ttText(display,entry.subset);if(entry.rows[row]!==body||display.some((v,i)=>v!==entry.display[row][i])){entry.rows[row]=body;entry.display[row]=display;entry.revision=++cache.revision;}
 }
}
function ttPES(cache,pes){
 // Validate every unit boundary before mutating the page cache. A truncated
 // unit after a valid header must not establish a new page association.
 const reject=()=>{ttTransportReset(cache);return false;};
 if(pes.length<10||pes[0]!==0||pes[1]!==0||pes[2]!==1||pes[3]!==0xbd||(pes[6]&0xc0)!==0x80)return reject();
 const length=pes.readUInt16BE(4),end=length?6+length:pes.length;
 if(end>pes.length)return reject();
 let i=9+pes[8];if(i>=end||pes[i]<0x10||pes[i]>0x1f)return reject();i++;
 const lines=[];
 while(i<end){if(i+2>end)return reject();const kind=pes[i++],size=pes[i++];if(i+size>end)return reject();if(kind===2||kind===3){if(size!==44)return reject();lines.push(pes.subarray(i,i+size));}i+=size;}
 for(const unit of lines)ttLine(cache,unit);
 return true;
}
function ttTransportReset(cache){
 cache.pes=Buffer.alloc(0);cache.cc=null;cache.lastPayload=null;cache.lastStart=false;cache.mag.fill(null);cache.serial=false;
}
function feedBroadcastTeletext(cache,chunk){
 if(!Buffer.isBuffer(chunk)||!chunk.length)return;
 const data=Buffer.concat([cache.tail,chunk]);let i=0;
 for(;i+188<=data.length;){
  if(data[i]!==0x47||(i+376<=data.length&&data[i+188]!==0x47)){i++;ttTransportReset(cache);continue;}
  const p=data.subarray(i,i+188);i+=188;
  if(((p[1]&31)<<8|p[2])!==256)continue;
  if(p[1]&128||p[3]&192){ttTransportReset(cache);continue;}
  const flags=(p[3]>>>4)&3;if(!flags){ttTransportReset(cache);continue;}
  let offset=4;
  if(flags&2){
   const length=p[4];offset=5+length;
   if(offset>188||((flags&1)&&offset>=188)||(!(flags&1)&&offset!==188)){ttTransportReset(cache);continue;}
   if(length>0&&(p[5]&128))ttTransportReset(cache);
  }
  if(!(flags&1))continue;
  const cc=p[3]&15,start=!!(p[1]&64);
  if(cache.cc!==null&&cc===cache.cc){
   // Only an identical retransmission is harmless; conflicting payload at
   // the same counter is a discontinuity, not a new page row.
   if(cache.lastStart!==start||!cache.lastPayload?.equals(p.subarray(offset)))ttTransportReset(cache);
   continue;
  }
  if(cache.cc!==null&&cc!==((cache.cc+1)&15))ttTransportReset(cache);
  cache.cc=cc;cache.lastPayload=Buffer.from(p.subarray(offset));cache.lastStart=start;
  if(start){
   // A new PES cannot complete a truncated predecessor. Forget its page association.
   if(cache.pes.length){cache.mag.fill(null);cache.serial=false;}
   cache.pes=Buffer.alloc(0);
  }else if(!cache.pes.length)continue;
  cache.pes=Buffer.concat([cache.pes,p.subarray(offset)]);
  if(cache.pes.length>65542){ttTransportReset(cache);continue;}
  if(cache.pes.length>=6){const n=cache.pes.readUInt16BE(4);if(n&&cache.pes.length>=6+n){ttPES(cache,cache.pes.subarray(0,6+n));cache.pes=Buffer.alloc(0);}}
 }
 cache.tail=Buffer.from(data.subarray(i));
}
function broadcastTeletextSnapshot(cache,page,sub){
 if(!cache)return null;
 const list=Array.from(cache.pages.values(),e=>({page:e.page,sub:e.sub})).sort((a,b)=>a.page.localeCompare(b.page)||a.sub.localeCompare(b.sub));
 const entry=cache.pages.get(page+"."+sub)||(sub?null:Array.from(cache.pages.values()).reverse().find(e=>e.page===page));
 const charset=entry?ttPageCharset(cache,entry):null;
 const overlays=entry?{...ttSecondaryCells(entry.display,charset.secondary),...ttEnhancementCells(entry.enhancements,charset.primary)}:{};
 return {list,ended:cache.ended,entry:entry?{page:entry.page,sub:entry.sub,revision:entry.revision,body:entry.display.map((row,y)=>ttText(row,entry.subset,overlays,y,charset.primary.glyphs)).join("\n"),links:entry.links||[],overlays,glyphs:charset.primary.glyphs,display:entry.display.map(row=>row.slice(0,40))}:null};
}

function serve(req,res) {
  const active=session;
  const requestPath=(req.url||"").split("?")[0];
  if(req.method!=="GET"||!active||requestPath!=="/media/"+active.token){
    res.writeHead(404,{"Cache-Control":"no-store"});
    res.end();return;
  }
  if(active.process||active.response) {
    res.writeHead(409);res.end();return;
  }
  function launch(hardware){
  if(session!==active||res.destroyed||res.writableEnded)return;
  const args=["-hide_banner","-loglevel","error","-nostdin",
    "-progress","pipe:2","-nostats",
    ...(hardware?["-hwaccel","vaapi","-hwaccel_device",hardware.device,"-hwaccel_output_format","vaapi"]:[]),
    ...(active.modernDecoder?["-c:"+active.videoStreamIndex,active.modernDecoder]:[]),
    ...(active.liveTeletext?["-c:s:"+active.liveTeletext.ordinal,"libzvbi_teletextdec","-txt_format",active.liveTeletext.text?"text":"bitmap","-txt_page",active.liveTeletext.page]:[]),
    ...(active.network?[...(active.transport==="rtsp"?rtspInputArgs(active.rtspOptions):active.transport==="rtmp"?rtmpInputArgs:active.transport==="rtmps"?rtmpsInputArgs:active.transport==="dash"?dashInputArgs:active.transport==="mms"?mmsInputArgs:["ftp","sftp","smb"].includes(active.transport)?transferInputArgs(active.transport):[...networkInputArgs,...(["udp","rtp","srt","rist","virtual"].includes(active.transport)?["-f","mpegts"]:[])]),...(active.position>0?["-ss",String(active.position)]:[]),"-i",active.path]:active.dvd?.audioCD?[...dvdArgs(active.dvd),...(active.position>0?["-ss",String(active.position)]:[]),"-i",active.path]:active.dvd?[...dvdArgs({...active.dvd,drive:true}),"-i",active.path,"-ss",String(active.position)]:active.sequence?["-protocol_whitelist","file,pipe",...sequenceInput(active.sequence,active.position).args,"-t",String(sequenceInput(active.sequence,active.position).remaining)]:["-ss",String(active.position),"-i",active.path]),
    ...(active.audioAdvance?["-ss",String(active.position+active.audioAdvance),"-i",active.path]:[]),
    ...(active.hasVideo?["-map",active.bitmapSubtitle!==null?"[dkvideo]":"0:"+active.videoStreamIndex]:[]),
    ...(active.hasAudio?["-map",(active.audioAdvance?"1":"0")+":a:"+active.audioOrdinal]:[]),"-sn","-dn"];
  const hardwareEncode=!!hardware?.encode;
  const filters=hardwareEncode?["scale_vaapi=format=nv12"]:hardware?["hwdownload","format="+hardware.downloadFormat,"format=yuv420p"]:[];
  if(!active.network&&!active.dvd&&!active.sequence&&!active.copyVideo&&!hardwareEncode&&os.totalmem()<10*1024**3)args.push("-filter_threads","2","-filter_complex_threads","2");
  if(active.deinterlaceFilter)filters.push(active.deinterlaceFilter);
  // Motion-compensated interpolation generates intermediate frames; no
  // fps-only duplication. Deinterlace before interpolation when enabled.
  if(active.hdrPlan)filters.push(active.hdrPlan.expression);
  if(active.colourPlan)filters.push(active.colourPlan.expression);
  if(active.restoration)filters.push(...active.restoration.filters);
  if(active.spatial)filters.push(active.spatial.expression);
  if(active.smoothing)filters.push("minterpolate=fps="+(active.smoothingFilterRate||active.smoothing)+":mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1");
  if(active.cadenceFps)filters.push("fps=fps="+(active.cadenceFilterRate||active.cadenceFps)+":round=near");
  let styledWork=null;
  const removeStyledWork=()=>{if(styledWork){try{fs.rmSync(styledWork,{recursive:true,force:true});}catch(_){}styledWork=null;}};
  if(active.styledSubtitle){
    try{
      const sub=active.styledSubtitle;
      styledWork=fs.mkdtempSync(path.join(os.tmpdir(),"dk-styled-sub-"));
      const suffix=path.extname(sub.source).toLowerCase();
      const alias="source"+(/^[.][a-z0-9]{1,10}$/.test(suffix)?suffix:".mkv");
      fs.symlinkSync(sub.source,path.join(styledWork,alias));
      // Rebase decoded segment timestamps to original subtitle time, then
      // restore the video timeline. libass reads the original authored track
      // and embedded fonts directly; no text conversion or source mutation.
      const shift=(active.position-sub.delay).toFixed(6),rate=sub.rate.toFixed(9);
      filters.push("setpts=(PTS+("+shift+")/TB)*"+rate,"subtitles=filename="+alias+":si="+sub.ordinal,"setpts=PTS/"+rate+"-("+shift+")/TB");
    }catch(_){removeStyledWork();if(!res.headersSent)res.writeHead(502);res.end();return;}
  }
  if(active.bitmapSubtitle!==null){
    // FFmpeg's bitmap subtitle input is converted to video by sub2video.
    // Composite before the normal picture filters, using validated indices.
    const graph="[0:"+active.videoStreamIndex+"][0:"+active.bitmapSubtitle+"]overlay=eof_action=pass"+(filters.length?","+filters.join(","):"")+"[dkvideo]";
    args.push("-filter_complex",graph);
    if(filters.length)args.push("-fps_mode","passthrough");
  }else if(filters.length)args.push("-vf",filters.join(","),"-fps_mode","passthrough");
  if(active.hdrPlan||active.colourPlan)args.push("-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709","-color_range",active.colourPlan?.range||active.hdrPlan?.range||"tv");
  if(active.format==="webm") {
    if(active.hasVideo)args.push("-c:v","libvpx-vp9","-deadline","realtime","-cpu-used","7","-b:v","0","-crf","33","-pix_fmt","yuv420p",...(!active.network&&!active.dvd?["-lag-in-frames","0"]:[]));
    if(active.hasAudio)args.push(...active.audioOutput.args);
    args.push("-f","webm","pipe:1");
  }else{
    // Prefer an LGPL-compatible OpenH264 build when supplied. libx264
    // carries GPL obligations and must never be silently mandatory.
    if(active.hasVideo){
    if(active.copyVideo)
      args.push("-c:v","copy");
    else if(hardwareEncode)
      args.push("-c:v","h264_vaapi","-qp","23","-g","48");
    else if(active.encoder==="libopenh264")
      args.push("-c:v","libopenh264","-b:v","2400k",...(!active.network&&!active.dvd?["-complexity","low"]:[]));
    else
      args.push("-c:v","libx264","-preset",!active.network&&!active.dvd?"ultrafast":"veryfast","-crf","23",...(!active.network&&!active.dvd?["-tune","zerolatency"]:[]));
    if(!active.copyVideo&&!hardwareEncode){args.push("-pix_fmt","yuv420p","-g","48");if(!active.network&&!active.dvd&&!active.sequence&&os.totalmem()<10*1024**3)args.push("-threads:v","2");}
    }
    if(active.hasAudio){if(active.copyAudio)args.push("-c:a","copy");else args.push(...active.audioOutput.args);}
    args.push(
      "-movflags","+frag_keyframe+empty_moov+default_base_moof",
      "-frag_duration",!active.network&&!active.dvd&&!active.copyVideo?"500000":"1000000","-f","mp4","pipe:1");
  }
  if(active.liveTeletext?.text)args.push("-map","0:s:"+active.liveTeletext.ordinal,"-vn","-an","-dn","-c:s","webvtt","-flush_packets","1","-f","webvtt","pipe:3");
  if(active.broadcastTeletext)args.push("-map","0:s:"+active.liveTeletext.ordinal,"-vn","-an","-dn","-c:s","copy","-mpegts_start_pid","256","-muxdelay","0","-flush_packets","1","-f","mpegts","pipe:4");
  let child;
  try {child=spawn(binary("ffmpeg"),args,{stdio:active.broadcastTeletext?["ignore","pipe","pipe","pipe","pipe"]:active.liveTeletext?.text?["ignore","pipe","pipe","pipe"]:["ignore","pipe","pipe"],windowsHide:true,env:codecEnvironment(),...(styledWork?{cwd:styledWork}:{})});}
  catch(_){removeStyledWork();if(hardware){failedHardware.add(hardware.key);active.hardwareFallback=true;launch(null);return;}if(!res.headersSent)res.writeHead(500);res.end();return;}
  if(active.liveTeletext?.text){
    const cache=active.teletextCache;
    child.stdio[3].setEncoding("utf8");
    child.stdio[3].on("data",chunk=>{if(session===active&&active.process===child)feedLiveTeletext(cache,chunk);});
    child.stdio[3].on("error",()=>{});
    child.stdio[3].on("end",()=>{if(session===active&&active.process===child){feedLiveTeletext(cache,"\n\n");cache.ended=true;}});
  }
  if(active.broadcastTeletext){
    const cache=active.broadcastTeletext;
    child.stdio[4].on("data",chunk=>{if(session===active&&active.process===child)feedBroadcastTeletext(cache,chunk);});
    child.stdio[4].on("error",()=>{cache.ended=true;});
    child.stdio[4].on("end",()=>{cache.ended=true;});
  }
  active.process=child;active.response=res;active.hardwareMode=hardware?"vaapi-pending":active.copyVideo?"copy":"software";active.encodeMode=active.copyVideo?"copy":hardwareEncode?"h264_vaapi":active.format==="webm"?"libvpx-vp9":active.encoder||"libx264";active.decodeSpeed=null;
  let pending="",stderrTail="",sent=0,lastOutput=Date.now(),finished=false,watchdog=false;
  const remaining=active.duration===null?null:active.duration-active.position;
  if(windowRef&&!windowRef.isDestroyed()&&!active.network)windowRef.setProgressBar(remaining>0?0:2);
  const timer=active.network?setInterval(()=>{
   if(session!==active||res.destroyed||res.writableEnded){clearInterval(timer);return;}
   // Pipe backpressure is normal during a user's pause or prebuffer gate.
   if(res.writableNeedDrain||child.stdout.isPaused()){lastOutput=Date.now();return;}
   if(Date.now()-lastOutput>35000){watchdog=true;active.decoderStalled=true;child.kill("SIGKILL");}
  },5000):null;
  child.stdout.on("data",chunk=>{
   sent+=chunk.length;lastOutput=Date.now();
   if(!res.headersSent)res.writeHead(200,{"Content-Type":(active.hasVideo?"video/":"audio/")+(active.format==="webm"?"webm":"mp4"),"Cache-Control":"no-store","Access-Control-Allow-Origin":"null","X-Content-Type-Options":"nosniff"});
  });
  child.stdout.pipe(res,{end:false});
  child.stderr.setEncoding("utf8");
  child.stderr.on("data",chunk=>{
   if(session!==active)return;
   stderrTail=(stderrTail+chunk).slice(-4096);pending+=chunk;
   const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-4096);
   for(const line of lines){
    const match=/^out_time_us=(\d+)$/.exec(line);
    if(match&&remaining>0&&!active.network&&windowRef&&!windowRef.isDestroyed())windowRef.setProgressBar(Math.min(.99,Number(match[1])/1e6/remaining));
    const frame=/^frame=\s*(\d+)$/.exec(line);
    if(hardware&&frame&&+frame[1]>0&&sent>0)active.hardwareMode="vaapi";
    const speed=/^speed=\s*([0-9.]+)x$/.exec(line);if(speed)active.decodeSpeed=Number(speed[1]);
   }
  });
  const finish=code=>{
   if(finished)return;finished=true;if(timer)clearInterval(timer);removeStyledWork();
   if(session!==active||res.destroyed||res.writableEnded)return;
   const hwError=hardware&&/vaapi|hwaccel|hardware device|hwdownload|surface|device setup|failed to transfer/i.test(stderrTail);
   if(hardware&&(hwError||code!==0&&!sent&&!watchdog)){
    failedHardware.add(hardware.key);active.hardwareFallback=true;
    if(!sent){active.process=null;launch(null);return;}
    // Bytes already delivered cannot be replaced within the same container.
    // The next player reconnect will select software.
    active.hardwareMode="failed";
   }
   clearConversionProgress();
   if(!res.headersSent)res.writeHead(code===0?200:502,{"Cache-Control":"no-store","Access-Control-Allow-Origin":"null"});
   res.end();
  };
  child.once("error",()=>finish(-1));child.once("close",finish);
  }
  res.on("close",()=>{try{active.process?.kill("SIGTERM");}catch(_){}});
  active.response=res;launch(active.hardware);
}
async function loopback() {
  if(server)return server.address().port;
  server=http.createServer(serve);
  try {
    await new Promise((resolve,reject)=>{
      server.once("error",reject);
      server.listen(0,BIND_ADDRESS,()=>{
        server.removeListener("error",reject);
        resolve();
      });
    });
  }catch(error){server.close();server=null;throw error;}
  return server.address().port;
}
// Decoded surround, not IEC 61937/HDMI compressed bitstream passthrough.
// Keep the established stereo stream path for network and disc sessions.
// Restrict preservation to standard speaker layouts supported by the output
// encoders; unfamiliar layouts keep the existing stereo compatibility path.
function audioOutputPlan(track,format,network=false,dvd=false){
  const count=Number(track?.channels),layout=String(track?.layout||"");
  let channels=2;
  if(!network&&!dvd){
    if(count===6&&["5.1","5.1(side)"].includes(layout))channels=6;
    else if(count===8&&layout==="7.1")channels=format==="webm"?8:6;
  }
  const bitrate=channels===8?384:channels===6?384:160;
  const args=format==="webm"?["-c:a","libopus","-b:a",bitrate+"k","-ac",String(channels),...(channels>2?["-mapping_family","1"]:[])]:
    ["-c:a","aac","-ac",String(channels),"-b:a",bitrate+"k"];
  return {channels,args};
}

const deinterlaceModes=["off","auto","on","auto-bob","on-bob","on-yadif","on-yadif-bob","on-bob-tff","on-bob-bff"];
function deinterlacePlan(mode,info,frameStep=false){
  if(!info.hasVideo||!deinterlaceModes.includes(mode)||mode==="off")return null;
  const auto=mode.startsWith("auto");
  if(auto&&!["tt","bb","tb","bt"].includes(info.fieldOrder))return null;
  const algorithm=mode.includes("yadif")?"yadif":"bwdif";
  const doubleRate=mode.includes("bob")&&!frameStep;
  const parity=mode.endsWith("-tff")?"tff":mode.endsWith("-bff")?"bff":"auto";
  return {algorithm,doubleRate,expression:algorithm+":mode="+(doubleRate?"send_field":"send_frame")+":parity="+parity+":deint="+(auto?"interlaced":"all")};
}

const hdrModes=["off","auto","hable","mobius","reinhard","gamma","linear","clip","hdr-full","sdr709-limited","sdr709-full"];
let hdrCapability=null;
function sdrColourPlan(info,mode){
 if(!info.hasVideo||info.hdr||!["sdr709-limited","sdr709-full"].includes(mode))return null;
 const primaries=["bt709","bt470bg","smpte170m","smpte240m","bt2020","smpte432"];
 const transfers=["bt709","smpte170m","smpte240m","iec61966-2-1","bt2020-10","bt2020-12"];
 const matrices=["bt709","bt470bg","smpte170m","smpte240m","bt2020nc"];
 if(!primaries.includes(info.colorPrimaries)||!transfers.includes(info.colorTransfer)||!matrices.includes(info.colorSpace)||!["tv","pc"].includes(info.colorRange))return null;
 const range=mode==="sdr709-full"?"pc":"tv";
 return {mode,range,expression:"zscale=pin="+info.colorPrimaries+":tin="+info.colorTransfer+":min="+info.colorSpace+":rin="+info.colorRange+":p=bt709:t=bt709:m=bt709:r="+range+",format=yuv420p"};
}
let colourCapability=null;
async function colourFilterAvailable(){
 if(!colourCapability)colourCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000).then(list=>/\bzscale\s+V->V\b/.test(list)).catch(()=>false);
 return colourCapability;
}
function hdrFilterPlan(info,mode){
 if(!info.hasVideo||!["PQ","HLG"].includes(info.hdr)||!["auto","hable","mobius","reinhard","gamma","linear","clip","hdr-full"].includes(mode))return null;
 // Only infer missing matrix/primaries for tagged BT.2020 HDR, never for SDR.
 if(info.colorPrimaries!=="bt2020"||!["bt2020nc","bt2020c"].includes(info.colorSpace))return null;
 const curve=mode==="auto"||mode==="hdr-full"?"mobius":mode,range=mode==="hdr-full"?"pc":"tv";
 const transfer=info.hdr==="PQ"?"smpte2084":"arib-std-b67";
 if(info.colorTransfer&&info.colorTransfer!==transfer)return null;
 const inputRange=["tv","pc"].includes(info.colorRange)?":rin="+info.colorRange:"";
 return {curve,range,expression:"zscale=pin=bt2020:tin="+transfer+":min="+info.colorSpace+inputRange+":t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap="+curve+",zscale=t=bt709:m=bt709:r="+range+",format=yuv420p"};
}
async function hdrFiltersAvailable(){
 if(!hdrCapability)hdrCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000).then(list=>/\bzscale\s+V->V\b/.test(list)&&/\btonemap\s+V->V\b/.test(list)).catch(()=>false);
 return hdrCapability;
}
const restorationModes=["off","denoise-light","denoise-strong","deband","archive","deflicker","gaussian-blur","native-sharpen","motion-blend","gradient-smooth","native-monochrome","extract-red","extract-green","extract-blue","hold-red","hold-green","hold-blue","vintage-film","analog-vhs","canvas-169","psychedelic-hue","motion-difference","edge-map","negative-image","pixel-blocks","light-trails","vibrance","soft-focus","deblock-native","auto-postprocess","temporal-postprocess","scroll-effect","barrel-correction","pincushion-correction","histogram-equalize","vignette","strong-contrast","warm-tone","cool-tone","punchy-colour","auto-levels","alignment-grid","puzzle-blocks","ripple-wave","logo-top-left","logo-top-right","motion-vectors","blue-key-matte","green-key-matte","clone-grid","clone-side","wall-top-left","wall-top-right","wall-bottom-left","wall-bottom-right","motion-mask","video-waveform","video-vectorscope","video-histogram","alpha-channel","alpha-threshold","chroma-denoise","median-denoise","temporal-median","despill-green","despill-blue","edge-preserving","frame-sample","mirror-horizontal","mirror-vertical","rotate-half","video-emboss","video-bilateral","video-nlmeans","video-atadenoise","video-deinterlace","video-erosion","video-dilation","video-chroma-shift","video-rgb-shift"];
const restorationFilters={
 "mirror-horizontal":[["hflip","hflip"]],
 "mirror-vertical":[["vflip","vflip"]],
 "rotate-half":[["hflip","hflip"],["vflip","vflip"]],
 "video-emboss":[["convolution","convolution=-2 -1 0 -1 1 1 0 1 2:0 0 0 0 1 0 0 0 0:0 0 0 0 1 0 0 0 0:0 0 0 0 1 0 0 0 0:0rdiv=1:0bias=128"]],
 "video-bilateral":[["bilateral","bilateral=sigmaS=3:sigmaR=0.1"]],
 "video-nlmeans":[["nlmeans","nlmeans=s=2:p=5:r=9"]],
 "video-atadenoise":[["atadenoise","atadenoise"]],
 "video-deinterlace":[["bwdif","bwdif=mode=send_frame:parity=auto:deint=all"]],
 "video-erosion":[["erosion","erosion"]],
 "video-dilation":[["dilation","dilation"]],
 "video-chroma-shift":[["chromashift","chromashift=cbh=3:crh=-3"]],
 "video-rgb-shift":[["format","format=gbrp"],["rgbashift","rgbashift=rh=3:bh=-3"],["format","format=yuv420p"]],
 "alpha-channel":[["format","format=yuva444p"],["alphaextract","alphaextract"],["format","format=yuv420p"]],
 "alpha-threshold":[["format","format=yuva444p"],["alphaextract","alphaextract"],["lut","lut=y='if(gte(val,128),255,0)'"],["format","format=yuv420p"]],
 "chroma-denoise":[["chromanr","chromanr"]],
 "median-denoise":[["median","median=radius=2"]],
 "temporal-median":[["tmedian","tmedian=radius=2"]],
 "despill-green":[["despill","despill=type=green"],["format","format=yuv420p"]],
 "despill-blue":[["despill","despill=type=blue"],["format","format=yuv420p"]],
 "edge-preserving":[["smartblur","smartblur=lr=1.5:ls=0.8:lt=4"]],
 "frame-sample":[["fps","fps=2"]],
 "wall-top-left":[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=0:y=0"]],
 "wall-top-right":[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=iw-ow:y=0"]],
 "wall-bottom-left":[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=0:y=ih-oh"]],
 "wall-bottom-right":[["crop","crop=w=trunc(iw/4)*2:h=trunc(ih/4)*2:x=iw-ow:y=ih-oh"]],
 "motion-mask":[["tblend","tblend=all_mode=difference"],["lutyuv","lutyuv=y='if(gte(val,24),235,16)':u=128:v=128"]],
 "video-waveform":[["waveform","waveform=mode=column:display=overlay:components=1"],["format","format=yuv420p"]],
 "video-vectorscope":[["vectorscope","vectorscope=mode=color2"],["format","format=yuv420p"]],
 "video-histogram":[["histogram","histogram=display_mode=overlay:levels_mode=linear"],["format","format=yuv420p"]],
 "denoise-light":[["hqdn3d","hqdn3d=1.5:1.2:3:2.4"]],
 "denoise-strong":[["hqdn3d","hqdn3d=3:2.25:6:4.5"]],
 "deband":[["deband","deband=1thr=0.015:2thr=0.015:3thr=0.015:range=12"]],
 "archive":[["hqdn3d","hqdn3d=2:1.5:4:3"],["deband","deband=1thr=0.012:2thr=0.012:3thr=0.012:range=12"]],
 "deflicker":[["deflicker","deflicker=size=5:mode=am"]],
 "gaussian-blur":[["gblur","gblur=sigma=1.5:steps=2"]],
 "native-sharpen":[["unsharp","unsharp=5:5:0.8:5:5:0"]],
 "motion-blend":[["tmix","tmix=frames=3:weights=1 2 3"]],
 "gradient-smooth":[["gradfun","gradfun=strength=1.2:radius=16"]],
 "native-monochrome":[["hue","hue=s=0"]],
 "extract-red":[["format","format=gbrp"],["extractplanes","extractplanes=r"],["format","format=yuv420p"]],
 "extract-green":[["format","format=gbrp"],["extractplanes","extractplanes=g"],["format","format=yuv420p"]],
 "extract-blue":[["format","format=gbrp"],["extractplanes","extractplanes=b"],["format","format=yuv420p"]],
 "hold-red":[["colorhold","colorhold=color=red:similarity=0.18:blend=0.1"],["format","format=yuv420p"]],
 "hold-green":[["colorhold","colorhold=color=green:similarity=0.18:blend=0.1"],["format","format=yuv420p"]],
 "hold-blue":[["colorhold","colorhold=color=blue:similarity=0.18:blend=0.1"],["format","format=yuv420p"]],
 "vintage-film":[["hue","hue=s=0"],["noise","noise=alls=8:allf=t+u"]],
 "analog-vhs":[["chromashift","chromashift=cbh=2:crh=-2"],["noise","noise=alls=6:allf=t+u"]],
 "canvas-169":[["pad","pad=aspect=16/9:x=-1:y=-1:color=black"]],
 "psychedelic-hue":[["hue","hue=H=2*PI*t/8:s=1.5"]],
 "motion-difference":[["tblend","tblend=all_mode=difference"]],
 "edge-map":[["edgedetect","edgedetect=low=0.05:high=0.15"]],
 "negative-image":[["negate","negate"]],
 "pixel-blocks":[["pixelize","pixelize=w=12:h=12"]],
 "light-trails":[["lagfun","lagfun=decay=0.95"]],
 "vibrance":[["vibrance","vibrance=intensity=0.5"]],
 "soft-focus":[["unsharp","unsharp=5:5:-1:5:5:0"]],
 "deblock-native":[["pp","pp=de"]],
 "auto-postprocess":[["pp","pp=ac"]],
 "temporal-postprocess":[["pp","pp=tn"]],
 "scroll-effect":[["scroll","scroll=horizontal=0.015:vertical=0.01"]],
 "barrel-correction":[["lenscorrection","lenscorrection=k1=-0.22:k2=0.05"]],
 "pincushion-correction":[["lenscorrection","lenscorrection=k1=0.2:k2=0.02"]],
 "histogram-equalize":[["histeq","histeq=strength=0.4:intensity=0.2"]],
 "vignette":[["vignette","vignette=PI/5"]],
 "strong-contrast":[["curves","curves=preset=strong_contrast"]],
 "warm-tone":[["colorbalance","colorbalance=rs=.12:bs=-.12"]],
 "cool-tone":[["colorbalance","colorbalance=rs=-.12:bs=.12"]],
 "punchy-colour":[["eq","eq=contrast=1.25:brightness=0.03:saturation=1.15"]],
 "auto-levels":[["normalize","normalize=blackpt=black:whitept=white:smoothing=20"]],
 "alignment-grid":[["drawgrid","drawgrid=w=iw/8:h=ih/8:t=1:c=white@0.4"]],
 "puzzle-blocks":[["shufflepixels","shufflepixels=mode=block:width=32:height=32:seed=42"]],
 "ripple-wave":[["geq","geq=lum='lum(X+W/100*sin(2*PI*(Y/H*4-T)),Y)':cb='cb(X+W/100*sin(2*PI*(Y/H*4-T)),Y)':cr='cr(X+W/100*sin(2*PI*(Y/H*4-T)),Y)'"]],
 "logo-top-left":[["delogo",""]],
 "logo-top-right":[["delogo",""]],
 "motion-vectors":[["mestimate","mestimate=method=epzs:mb_size=16:search_param=7"],["codecview","codecview=mv=pf+bf+bb"]],
 "blue-key-matte":[["format","format=yuva444p"],["chromakey","chromakey=0x0000ff:0.15:0.08"],["alphaextract","alphaextract"],["format","format=yuv420p"]],"green-key-matte":[["format","format=yuva444p"],["chromakey","chromakey=0x00ff00:0.15:0.08"],["alphaextract","alphaextract"],["format","format=yuv420p"]],"clone-grid":[["geq","geq=lum='lum(mod(X*2,W),mod(Y*2,H))':cb='cb(mod(X*2,W),mod(Y*2,H))':cr='cr(mod(X*2,W),mod(Y*2,H))'"]],"clone-side":[["geq","geq=lum='lum(mod(X*2,W),Y)':cb='cb(mod(X*2,W),Y)':cr='cr(mod(X*2,W),Y)'"]]
};
let restorationCapability=null;
function restorationPlan(info,mode,available){
 if(!info.hasVideo||!Object.hasOwn(restorationFilters,mode))return null;
 const plan=restorationFilters[mode];
 if(mode.startsWith("wall-")&&(!Number.isInteger(info.width)||!Number.isInteger(info.height)||info.width<8||info.height<8))return null;
 if(!plan.every(([name])=>available.includes(name)))return null;
 if(mode==="logo-top-left"||mode==="logo-top-right"){
  const w=info.width,h=info.height;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<64||h<48||w>32768||h>32768)return null;
  const even=n=>Math.max(4,Math.floor(n/2)*2);
  const margin=even(w*.02),y=even(h*.02),rw=even(w*.22),rh=even(h*.10),x=mode==="logo-top-left"?margin:Math.floor((w-margin-rw)/2)*2;
  if(x<2||y<2||x+rw>w-2||y+rh>h-2)return null;
  return {mode,filters:[`delogo=x=${x}:y=${y}:w=${rw}:h=${rh}`]};
 }
 if(mode==="puzzle-blocks"&&(!Number.isInteger(info.width)||!Number.isInteger(info.height)||info.width<32||info.height<32))return null;
 return {mode,filters:plan.map(([,expression])=>expression)};
}
async function restorationAvailable(){
 if(!restorationCapability)restorationCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000).then(list=>[...new Set(Object.values(restorationFilters).flatMap(plan=>plan.map(([name])=>name)))].filter(name=>new RegExp("(?:^|\\n)\\s*[A-Z.]{3}\\s+"+name+"\\s+V->V\\b").test(list))).catch(()=>[]);
 return restorationCapability;
}
const spatialModes=["off","360","sbs-left","sbs-right","sbs-anaglyph","tb-left","tb-right","tb-anaglyph"];
let spatialCapability=null;
function spatialPlan(info,options,available){
 if(!info.hasVideo||!options||!spatialModes.includes(options.mode)||options.mode==="off")return null;
 const mode=options.mode;
 if(mode==="360"){
  if(!available.includes("v360"))return null;
  const bounded=(n,min,max,fallback)=>typeof n==="number"&&Number.isFinite(n)?Math.round(Math.min(max,Math.max(min,n))):fallback;
  const yaw=bounded(options.yaw,-180,180,0),pitch=bounded(options.pitch,-85,85,0),fov=bounded(options.fov,40,120,90);
  return {mode,expression:"v360=input=equirect:output=flat:w=1280:h=720:yaw="+yaw+":pitch="+pitch+":h_fov="+fov+",setsar=1"};
 }
 if(!available.includes("stereo3d"))return null;
 const input=mode.startsWith("sbs-")?"sbsl":"abl",output=mode.endsWith("-left")?"ml":mode.endsWith("-right")?"mr":"arcd";
 return {mode,expression:"stereo3d="+input+":"+output};
}
async function spatialAvailable(){
 if(!spatialCapability)spatialCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000).then(list=>["v360","stereo3d"].filter(name=>new RegExp("\\b"+name+"\\s+V->V\\b").test(list))).catch(()=>[]);
 return spatialCapability;
}
async function start(localPath,offset=0,format="auto",audioIndex=0,frameStep=false,deinterlace="off",smoothing="off",subtitleIndex=-1,hardwareEnabled=true,hdrMode="off",restorationMode="off",spatialOptions=null,audioAdvanceMs=0,styledOptions=null,videoIndex=0) {
  const original=await probe(localPath);
  const ordinal=Number(videoIndex);
  if(!Number.isInteger(ordinal)||ordinal<0||ordinal>=Math.max(1,original.videoTracks?.length||0))throw Error("Invalid video track selection");
  const selectedVideo=original.videoTracks?.[ordinal];
  const info=ordinal===0||!selectedVideo?original:{
    ...original,videoStreamIndex:selectedVideo.streamIndex,videoCodec:selectedVideo.codec,
    videoPixelFormat:selectedVideo.pixelFormat,width:selectedVideo.width,height:selectedVideo.height,
    colorTransfer:selectedVideo.colorTransfer,colorPrimaries:selectedVideo.colorPrimaries,
    colorSpace:selectedVideo.colorSpace,colorRange:selectedVideo.colorRange,
    fieldOrder:selectedVideo.fieldOrder,sourceFps:selectedVideo.sourceFps,
    hdr:selectedVideo.hdr,hdrMetadata:selectedVideo.hdrMetadata
  };
  const available=await status();
  const dvd=isDVD(localPath)?localPath:null;
  const network=isNetwork(localPath);
  const transport=network?require("./library-host.cjs").networkTransport(localPath.token):null;
  const target=network?await require("./library-host.cjs").resolveNetworkMedia(localPath.token):dvd?(verifyDVD(dvd),discInput(dvd)):selectedFile(localPath);
  const sequence=!network&&!dvd?sequencePlan(target):null;
  if(ordinal!==0&&(network||dvd||sequence))throw Error("Alternate video tracks require a local regular video");
  const audioAdvance=!network&&!dvd&&!sequence&&info.hasAudio&&info.hasVideo?Math.max(0,Math.min(5000,Math.round(Number(audioAdvanceMs)||0)))/1000:0;
  let bitmapSubtitle=null,styledSubtitle=null,liveTeletext=null;
  const styledTrack=info.subtitleTracks[subtitleIndex];
  if(subtitleIndex===-2||(!network&&!dvd&&/^(ass|ssa)$/i.test(styledTrack?.codec||""))){
    if(network||dvd||sequence||!info.hasVideo)throw Error("Authored subtitles require a local video file");
    const external=subtitleIndex===-2;
    const source=external?selectedFile(styledOptions?.external):target;
    if(external&&!/\.(ass|ssa)$/i.test(source))throw Error("Select an ASS or SSA subtitle file");
    const filters=await processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000);
    if(!/\bsubtitles\s+V->V\b/.test(filters))throw Error("Included decoder does not have the libass subtitle filter");
    const d=Number(styledOptions?.delay),r=Number(styledOptions?.rate);
    styledSubtitle={source,ordinal:external?0:subtitleIndex,delay:Number.isFinite(d)?Math.max(-30,Math.min(30,d)):0,rate:Number.isFinite(r)&&r>=.5&&r<=2?r:1};
  }else if(subtitleIndex!==-1){
    const track=info.subtitleTracks[subtitleIndex];
    const decoder=nativeBitmapDecoder(track?.codec,network,!network&&!dvd&&!sequence);
    if(!info.hasVideo||!Number.isInteger(subtitleIndex)||!decoder||!Number.isInteger(track.streamIndex)||track.streamIndex<0)throw Error("Unsupported bitmap subtitle selection");
    const decoders=await processOutput(binary("ffmpeg"),["-hide_banner","-decoders"],8000);
    if(!decoders.split("\n").some(line=>line.trim().split(/\s+/)[1]===decoder))throw Error("Bundled "+decoder+" subtitle decoder unavailable");
    if(track.codec==="dvb_teletext")liveTeletext={ordinal:subtitleIndex,page:teletextPage(styledOptions?.teletextPage),text:network&&styledOptions?.teletextText===true};
    if(liveTeletext?.text){
      const encoders=await processOutput(binary("ffmpeg"),["-hide_banner","-encoders"],8000);
      if(!/\bwebvtt\b/.test(encoders))throw Error("Bundled WebVTT encoder unavailable");
    }else bitmapSubtitle=track.streamIndex;
  }
  const chosen=Number(audioIndex);
  const audioOrdinal=Number.isInteger(chosen)&&chosen>=0 &&
    chosen<info.audioTracks.length ? chosen:0;
  let position=Math.max(0,Math.min(
    Number.isFinite(Number(offset))?Number(offset):0,
    info.duration===null?24*60*60:Math.max(0,info.duration-(sequence?1/sequence.fps:frameStep===true?0.001:0.5))));
  if(sequence)position=sequenceInput(sequence,position).position;
  const fieldPlan=deinterlacePlan(deinterlace,info,frameStep);
  const filterMode=fieldPlan?deinterlace:null;
  if(fieldPlan){
    if(!deinterlaceCapability)deinterlaceCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000)
      .then(filters=>({bwdif:/\bbwdif\s+V->V\b/.test(filters),yadif:/\byadif\s+V->V\b/.test(filters)})).catch(error=>{deinterlaceCapability=null;throw error;});
    const supported=await deinterlaceCapability;
    if(!supported[fieldPlan.algorithm]){
      const alternate=fieldPlan.algorithm==="bwdif"?"yadif":"bwdif";
      if(!supported[alternate])throw Error("Bundled decoder does not include a supported deinterlacing filter");
      fieldPlan.expression=alternate+fieldPlan.expression.slice(fieldPlan.algorithm.length);
      fieldPlan.algorithm=alternate;
    }
  }
  // NTSC-derived fractional frame rates require rational FFmpeg expressions,
  // not decimal shorthand that slowly drifts on long programmes.
  const fractionalTargets={"23.976":{fps:24000/1001,rate:"24000/1001"},
    "29.97":{fps:30000/1001,rate:"30000/1001"},
    "59.94":{fps:60000/1001,rate:"60000/1001"}};
  const fractional=fractionalTargets[smoothing]||null;
  const targetFps=fractional?fractional.fps:
    smoothing==="auto"?(!network&&info.autoSmoothing?60:0):
    [24,25,30,50,60,120].includes(Number(smoothing))?Number(smoothing):0;
  const targetFilterRate=fractional?.rate||String(targetFps);
  const fpsTolerance=fractional?0.002:0.5;
  const effectiveFps=info.sourceFps*(fieldPlan?.doubleRate?2:1);
  const smoothFps=info.hasVideo&&!frameStep&&targetFps&&effectiveFps&&effectiveFps<targetFps-fpsTolerance?targetFps:0;
  // Lower output frame rates use timestamp-aware decimation, never interpolation.
  // This preserves programme duration and audio sync (not slow-motion playback).
  const cadenceFps=info.hasVideo&&!frameStep&&targetFps&&effectiveFps&&effectiveFps>targetFps+fpsTolerance?targetFps:0;
  if(smoothFps){
    if(!smoothingCapability)smoothingCapability=processOutput(binary("ffmpeg"),["-hide_banner","-filters"],8000)
      .then(filters=>/\bminterpolate\s+V->V\b/.test(filters)).catch(error=>{smoothingCapability=null;throw error;});
    if(!await smoothingCapability)throw Error("Bundled decoder does not include the motion interpolation filter");
  }
  const hdrRequested=hdrFilterPlan(info,hdrMode);
  const hdrPlan=hdrRequested&&await hdrFiltersAvailable()?hdrRequested:null;
  const hdrUnavailable=!!info.hdr&&["auto","hable","mobius","reinhard","gamma","linear","clip","hdr-full"].includes(hdrMode)&&!hdrPlan;
  const colourRequested=sdrColourPlan(info,hdrMode);
  const colourPlan=colourRequested&&await colourFilterAvailable()?colourRequested:null;
  const colourUnavailable=info.hasVideo&&hdrMode.startsWith("sdr709-")&&!colourPlan;
  const restoration=info.hasVideo&&restorationMode!=="off"?restorationPlan(info,restorationMode,await restorationAvailable()):null;
  const restorationUnavailable=info.hasVideo&&restorationMode!=="off"&&!restoration;
  const spatialRequested=info.hasVideo&&spatialOptions&&spatialModes.includes(spatialOptions.mode)&&spatialOptions.mode!=="off";
  const spatial=spatialRequested?spatialPlan(info,spatialOptions,await spatialAvailable()):null;
  const spatialUnavailable=!!spatialRequested&&!spatial;
  const copyVideo=!dvd&&bitmapSubtitle===null&&!styledSubtitle&&!filterMode&&!smoothFps&&!cadenceFps&&!hdrPlan&&!colourPlan&&!restoration&&!spatial&&info.videoCodec==="h264"&&/^(yuv420p|yuvj420p)$/.test(info.videoPixelFormat)&&position===0;
  const selectedFormat=chooseOutput(available,format,copyVideo,!info.hasVideo);
  let selectedModern=info.hasVideo&&info.videoCodec!=="av1"?await selectModernDecoder(info.videoCodec):null;
  const cleanLocalMP4=!network&&!dvd&&!sequence&&!audioAdvance&&!filterMode&&!smoothFps&&!cadenceFps&&selectedFormat==="mp4";
  const hardware=await hardwarePlan(info,!dvd&&!sequence&&!selectedModern&&hardwareEnabled&&bitmapSubtitle===null&&!styledSubtitle&&!hdrPlan&&!colourPlan&&!restoration&&!spatial,selectedFormat==="mp4"&&copyVideo,network,frameStep,cleanLocalMP4);
  if(info.hasVideo&&info.videoCodec==="av1"&&!hardware)selectedModern=await selectModernDecoder("av1");
  const audioTrack=info.audioTracks[audioOrdinal];
  const audioOutput=audioOutputPlan(audioTrack,selectedFormat,network,Boolean(dvd));
  const copyAudio=network&&selectedFormat==="mp4"&&audioTrack?.codec==="aac"&&audioTrack.profile==="LC"&&audioTrack.channels===2&&[44100,48000].includes(audioTrack.sampleRate);
  const port=await loopback();
  cancelStream();
  const token=crypto.randomBytes(24).toString("hex");
  session={token,path:target,sequence,dvd,network,transport,rtspOptions:transport==="rtsp"?require("./library-host.cjs").rtspOptions(localPath.token):null,networkToken:network?localPath.token:null,position,duration:info.duration,format:selectedFormat,hardware,hardwareMode:hardware?"vaapi-pending":selectedFormat==="mp4"&&copyVideo?"copy":"software",hardwareFallback:false,decoderStalled:false,decodeSpeed:null,
    encoder:available.h264Encoder,modernDecoder:selectedModern,audioOrdinal,audioAdvance,hasVideo:info.hasVideo,hasAudio:info.hasAudio,videoStreamIndex:info.videoStreamIndex,videoOrdinal:ordinal,
    copyVideo:selectedFormat==="mp4"&&copyVideo,copyAudio,audioOutput,deinterlace:filterMode,deinterlaceFilter:fieldPlan?.expression||null,smoothing:smoothFps,smoothingFilterRate:smoothFps?targetFilterRate:null,cadenceFps,cadenceFilterRate:cadenceFps?targetFilterRate:null,bitmapSubtitle,styledSubtitle,liveTeletext,teletextCache:liveTeletext?.text?{pending:"",rows:[],sequence:0,ended:false}:null,broadcastTeletext:liveTeletext?.text&&styledOptions?.teletextBrowse===true?ttBroadcastCache():null,hdrPlan,colourPlan,restoration,spatial,
    process:null,response:null};
  return {...info,position,format:selectedFormat,deinterlace:filterMode||"off",smoothing:smoothFps||cadenceFps,frameRateProcessing:smoothFps?"interpolation":cadenceFps?"cadence":"off",hdrToneMapping:hdrPlan?.curve||"off",hdrUnavailable,colourMode:colourPlan?.mode||"off",colourUnavailable,restorationMode:restoration?.mode||"off",restorationUnavailable,spatialMode:spatial?.mode||"off",spatialUnavailable,
    selectedVideoTrack:ordinal,copyVideo:session.copyVideo,copyAudio:session.copyAudio,outputAudioChannels:info.hasAudio?audioOutput.channels:0,
    url:"http://"+BIND_ADDRESS+":"+port+"/media/"+token};
}
// Independent outbound media transmission. Local playback and Jellyfin are unchanged.
let broadcast=null;
const broadcastChannels=new Map();
const activeBroadcast=job=>!!job&&(["scheduled","starting","waiting","sending","stopping"].includes(job.phase)||Boolean(job.repeatDays&&job.scheduleTimer));
const ownsBroadcast=job=>job.id?broadcastChannels.get(job.id)===job:broadcast===job;
const allBroadcasts=()=>[broadcast,...broadcastChannels.values()].filter(Boolean);
const httpBroadcast=p=>p==="http"||p==="mjpeg"||p==="hls";
const singleBroadcast=p=>p==="mjpeg"||p==="hls";
const sameDestination=(a,b)=>a.host===b.host&&a.port===b.port&&(httpBroadcast(a.protocol)&&httpBroadcast(b.protocol)||a.protocol===b.protocol&&(a.protocol!=="rtsp"||a.route===b.route));
function reserveBroadcast(destination,except=null){
 const active=allBroadcasts().filter(j=>j!==except&&activeBroadcast(j));
 if(active.length>=4)throw Error("Four broadcast channels maximum");
 if(active.some(j=>sameDestination(j.destination,destination)))throw Error("Destination already in use");
}
function newBroadcast(destination,extra={}){return {destination,phase:"starting",seconds:0,duration:null,speed:null,error:null,child:null,...extra};}
function broadcastDestination(options){
 const protocol=options?.protocol,host=String(options?.host||"").trim(),port=Number(options?.port);
 if(!["udp","rtp","http","mjpeg","hls","rtsp","srt","rist"].includes(protocol)||!Number.isInteger(port)||port<1||port>65535)throw Error("Enter a valid IPv4 destination and port");
 if(httpBroadcast(protocol)){
  const interfaces=Object.values(os.networkInterfaces()).flat().filter(x=>x&&(x.family==="IPv4"||x.family===4)&&!x.internal);
  const bind=host&&host!=="auto"?host:interfaces.find(x=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))?.address||interfaces[0]?.address;
  if(!bind||require("node:net").isIP(bind)!==4||!interfaces.some(x=>x.address===bind))throw Error("Choose a local IPv4 interface");
  const route="/stream/"+crypto.randomBytes(16).toString("hex")+(protocol==="hls"?"/index.m3u8":protocol==="mjpeg"?".mjpg":".ts");
  return {protocol,host:bind,port,route,url:"pipe:1",receiver:"http://"+bind+":"+port+route,muxer:protocol==="hls"?"hls":protocol==="mjpeg"?"mpjpeg":"mpegts"};
 }
 if(require("node:net").isIP(host)!==4)throw Error("Enter a valid IPv4 destination and port");
 if(protocol==="srt"){
  const first=Number(host.split(".")[0]);if(first===0||first>=224)throw Error("Choose a unicast SRT receiver");
  const url="srt://"+host+":"+port+"?mode=caller&transtype=live&latency=200000&connect_timeout=3000&timeout=10000000";
  return {protocol,host,port,url,receiver:"srt://0.0.0.0:"+port+"?mode=listener&transtype=live&latency=200000",muxer:"mpegts"};
 }
 if(protocol==="rist"){
  const first=Number(host.split(".")[0]);if(first===0||first>=224)throw Error("Choose a unicast RIST receiver");
  // Existing FFmpeg/librist main-profile defaults; no secret or encryption.
  const url="rist://"+host+":"+port;
  return {protocol,host,port,url,receiver:"rist://@0.0.0.0:"+port,muxer:"mpegts"};
 }
 if(protocol==="rtsp"){
  const route=String(options?.route||"/kinehall").trim();
  if(!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(route)||route.length>128)throw Error("Invalid RTSP publishing path");
  const first=Number(host.split(".")[0]);if(first===0||first>=224)throw Error("Invalid RTSP server");
  const url="rtsp://"+host+":"+port+route;return {protocol,host,port,url,receiver:url,muxer:"rtsp",route};
 }
 const first=Number(host.split(".")[0]);
 if(first===0||first>=240)throw Error("Invalid destination");
 if(protocol==="rtp"&&port%2)throw Error("RTP requires an even port");
 return {protocol,host,port,url:protocol+"://"+host+":"+port+(protocol==="udp"?"?pkt_size=1316":""),
  receiver:protocol+"://@"+(first>=224?host:"")+":"+port,muxer:protocol==="udp"?"mpegts":"rtp_mpegts"};
}
function broadcastOutputAvailable(destination,muxers,protocols){
 const names=new Set();
 for(const line of String(muxers).split(/\r?\n/)){
  const match=/^\s*E\s+([a-z0-9_,]+)\s/i.exec(line);
  if(match)for(const name of match[1].split(","))names.add(name);
 }
 if(!names.has(destination.muxer))return false;
 if(httpBroadcast(destination.protocol))return true;
 // FFmpeg has separate Input and Output inventories. Never accept an
 // input-only protocol as evidence that the sender is available.
 const output=String(protocols).split(/\r?\n/);
 const start=output.findIndex(line=>line.trim()==="Output:");
 if(start<0)return false;
 const required=destination.protocol==="rtsp"?"tcp":destination.protocol;
 return output.slice(start+1).some(line=>line.trim()===required);
}
async function broadcastOutputPreflight(destination){
 const [muxers,protocols]=await Promise.all(["-muxers","-protocols"].map(option=>processOutput(binary("ffmpeg"),["-hide_banner",option],8000)));
 if(!broadcastOutputAvailable(destination,muxers,protocols))throw Error("Bundled stream output is unavailable");
 if(destination.protocol==="mjpeg"){
  const encoders=await processOutput(binary("ffmpeg"),["-hide_banner","-encoders"],8000);
  if(!/^\s*V[A-Z.]{5}\s+mjpeg\s/m.test(encoders))throw Error("Bundled Motion JPEG encoder unavailable");
 }
}
function broadcastSnapshot(job=broadcast){
 if(!job)return {phase:"idle"};
 const {phase,destination,seconds,duration,speed,error}=job;
 return {phase,protocol:destination.protocol,host:destination.host,port:destination.port,receiver:destination.receiver,seconds,duration,speed,error,connections:job.httpClients?.size||0,totalConnections:job.totalConnections||0,bytes:job.bytes||0,failures:job.failures||0,id:job.id||"",name:job.name||"",source:job.sourceLabel||"",startAt:job.startAt||0,stopAt:job.stopAt||0,repeatDays:job.repeatDays||0,playlistCount:job.playlist?.length||1,playlistIndex:(job.playlistIndex||0)+1};
}
function stopBroadcast(job=broadcast,keepSchedule=false){
 if(!activeBroadcast(job)||job.phase==="stopping")return broadcastSnapshot(job);
 if(!keepSchedule){clearInterval(job.scheduleTimer);job.scheduleTimer=null;job.repeatDays=0;}
 job.phase="stopping";
 closeBroadcastHTTP(job);
 job.pipelineCancel?.();
 if(job.child){
  const stoppingChild=job.child;
  try{stoppingChild.kill("SIGTERM");}catch(_){}
  const timer=setTimeout(()=>{if(job.child===stoppingChild&&stoppingChild.exitCode===null)try{stoppingChild.kill("SIGKILL");}catch(_){}},2500);timer.unref();
 }else job.phase="stopped";
 return broadcastSnapshot(job);
}
function stopAllBroadcasts(){for(const job of allBroadcasts())stopBroadcast(job);broadcastChannels.clear();}
function listBroadcasts(){return [...broadcastChannels.values()].map(job=>broadcastSnapshot(job));}
// Durable future windows for explicitly scheduled channels only.
const broadcastSchedulePath=()=>path.join(app.getPath("userData"),"broadcast-schedules-v1.json");
const broadcastIdentity=stat=>({dev:stat.dev,ino:stat.ino,size:stat.size,mtimeMs:stat.mtimeMs});
const sameBroadcastIdentity=(a,b)=>a&&b&&["dev","ino","size","mtimeMs"].every(k=>Number.isFinite(a[k])&&a[k]===b[k]);
// Metadata budgets replace fixed file-count limits.
const MAX_BROADCAST_PLAYLIST_BYTES=2*1024*1024;
const MAX_BROADCAST_SCHEDULE_BYTES=48*1024*1024;
function broadcastEntryBytes(entry){
 return Buffer.byteLength(JSON.stringify({source:entry.source,identity:broadcastIdentity(entry.identity)}),"utf8")+1;
}
function checkBroadcastPlaylistBudget(bytes){
 if(bytes>MAX_BROADCAST_PLAYLIST_BYTES)throw Error("Broadcast playlist metadata exceeds available budget");
}
function validBroadcastPath(file){
 return typeof file==="string"&&file.length>0&&file.length<=4096&&path.isAbsolute(file)&&!file.includes("\0");
}
async function inspectBroadcastPlaylist(files,stillOpen=()=>true){
 if(!Array.isArray(files)||!files.length)throw Error("Select local media files");
 const playlist=[];let bytes=2;
 for(const file of files){
  if(!stillOpen())throw Error("Player closed");
  if(!validBroadcastPath(file))throw Error("Invalid local media selection");
  const source=await fs.promises.realpath(file),identity=await fs.promises.stat(source);
  if(!validBroadcastPath(source)||!identity.isFile())throw Error("Local media unavailable");
  const entry={source,identity};bytes+=broadcastEntryBytes(entry);checkBroadcastPlaylistBudget(bytes);
  playlist.push(entry);
 }
 if(!stillOpen())throw Error("Player closed");
 return playlist;
}
function recoverBroadcastPlaylist(row){
 const entries=row.playlist===undefined?[{source:row.source,identity:row.identity}]:row.playlist;
 if(!Array.isArray(entries)||!entries.length)throw Error("Invalid saved playlist");
 let bytes=2;
 const playlist=entries.map(entry=>{
  if(!entry||!validBroadcastPath(entry.source)||!sameBroadcastIdentity(entry.identity,entry.identity))throw Error("Invalid saved playlist entry");
  bytes+=broadcastEntryBytes(entry);checkBroadcastPlaylistBudget(bytes);
  return {source:entry.source,identity:broadcastIdentity(entry.identity)};
 });
 // Later files are checked before playback, avoiding a startup disk scan.
 const first=playlist[0],source=fs.realpathSync(first.source),identity=fs.statSync(source);
 if(source!==first.source||!identity.isFile()||!sameBroadcastIdentity(first.identity,broadcastIdentity(identity)))throw Error("Selected media changed");
 first.identity=identity;
 return playlist;
}
function resetBroadcastPlaylist(job){
 job.playlistIndex=0;job.sourceLabel=path.basename(job.playlist[0].source);
 job.seconds=0;job.duration=null;job.speed=null;job.error=null;
}
function advanceBroadcastPlaylist(job,now){
 if(!job.playlist||job.playlistIndex+1>=job.playlist.length||job.stopAt&&now>=job.stopAt)return false;
 job.playlistIndex++;job.sourceLabel=path.basename(job.playlist[job.playlistIndex].source);
 job.seconds=0;job.duration=null;job.speed=null;job.error=null;job.phase="scheduled";
 return true;
}
function recoveryWindow(row,now){
 const {startAt,stopAt,repeatDays}=row;
 if(!Number.isSafeInteger(startAt)||startAt<=0||!Number.isSafeInteger(stopAt)||stopAt<0||![0,1,7].includes(repeatDays))throw Error("Invalid saved broadcast window");
 if(stopAt&&stopAt<=startAt)throw Error("Invalid saved stop date");
 if(repeatDays&&(!stopAt||stopAt>=shiftBroadcastDate(startAt,repeatDays)))throw Error("Invalid saved recurrence");
 if(startAt>now)return {startAt,stopAt};
 // Restore still-open explicit windows from the beginning of their playlist.
 // Unbounded past one-shot jobs are not automatically restarted.
 if(stopAt>now)return {startAt,stopAt};
 if(!repeatDays)return null;
 let start=startAt,stop=stopAt,attempts=0;
 while(stop<=now&&attempts++<4000){start=shiftBroadcastDate(start,repeatDays);stop=shiftBroadcastDate(stop,repeatDays);}
 if(!Number.isFinite(start)||!Number.isFinite(stop)||stop<=now||stop<=start)throw Error("Invalid recurring schedule");
 return {startAt:start,stopAt:stop};
}
function saveBroadcastSchedules(exclude=null){
 const file=broadcastSchedulePath(),temp=file+"."+crypto.randomBytes(8).toString("hex")+".tmp";
 const records=[...broadcastChannels.values()].filter(job=>job!==exclude&&job.savedSchedule).map(job=>({...job.savedSchedule,startAt:job.startAt,stopAt:job.stopAt,repeatDays:job.repeatDays}));
 fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
 try{
  const data=JSON.stringify({version:1,records});
  if(Buffer.byteLength(data,"utf8")>MAX_BROADCAST_SCHEDULE_BYTES)throw Error("Saved broadcast schedule metadata exceeds available budget");
  fs.writeFileSync(temp,data,{mode:0o600,flag:"wx"});
  fs.renameSync(temp,file);
 }finally{try{fs.unlinkSync(temp);}catch(_){}}
}
function restoreBroadcastSchedules(){
 let rows;
 try{
  const file=broadcastSchedulePath();
  if(fs.statSync(file).size>MAX_BROADCAST_SCHEDULE_BYTES)throw Error("Oversized broadcast schedule file");
  const data=JSON.parse(fs.readFileSync(file,"utf8"));
  if(data.version!==1||!Array.isArray(data.records)||data.records.length>20)throw Error("Invalid broadcast schedule file");
  rows=data.records;
 }catch(error){if(error.code!=="ENOENT")console.warn("DK Kinehall: unable to read broadcast schedules",error.message);return;}
 for(const row of rows){
  try{
   if(!row||typeof row.id!=="string"||!/^[a-f0-9]{32}$/.test(row.id)||broadcastChannels.has(row.id)||typeof row.name!=="string"||!row.name.trim()||row.name.length>64)throw Error("Invalid saved broadcast");
   const window=recoveryWindow(row,Date.now());if(!window)continue;
   const options=row.options;
   if(!options||typeof options!=="object")throw Error("Invalid saved broadcast options");
   const playlist=recoverBroadcastPlaylist(row),{source,identity}=playlist[0];
   const destination=broadcastDestination(options);
   if(singleBroadcast(destination.protocol)&&playlist.length!==1)throw Error("This stream requires a single media source");
   if(httpBroadcast(destination.protocol)&&typeof row.httpRoute==="string"&&new RegExp("^/stream/[a-f0-9]{32}"+(destination.protocol==="hls"?"/index[.]m3u8":destination.protocol==="mjpeg"?"[.]mjpg":"[.]ts")+"$").test(row.httpRoute)){
    destination.route=row.httpRoute;destination.receiver="http://"+destination.host+":"+destination.port+destination.route;
   }
   reserveBroadcast(destination);
   const job=newBroadcast(destination,{id:row.id,name:row.name,sourceLabel:path.basename(source),...window,repeatDays:row.repeatDays,phase:"scheduled",savedSchedule:row,playlist,playlistIndex:0});
   broadcastChannels.set(job.id,job);
   armBroadcastChannel(job,source,options,identity);
  }catch(error){console.warn("DK Kinehall: skipped saved broadcast",error.message);}
 }
}
function manageBroadcast(id,action){
 const job=broadcastChannels.get(String(id));
 if(!job)throw Error("Unknown broadcast channel");
 if(action==="stop"){
  if(job.savedSchedule){saveBroadcastSchedules(job);job.savedSchedule=null;}
  job.repeatDays=0;clearInterval(job.scheduleTimer);job.scheduleTimer=null;stopBroadcast(job);
 }
 else if(action==="remove"){if(activeBroadcast(job))throw Error("Stop the channel first");if(job.savedSchedule)saveBroadcastSchedules(job);clearInterval(job.scheduleTimer);broadcastChannels.delete(job.id);}
 else throw Error("Invalid broadcast command");
 return listBroadcasts();
}
function shiftBroadcastDate(at,days){
 const date=new Date(at);date.setDate(date.getDate()+days);return date.getTime();
}
function advanceBroadcastWindow(startAt,stopAt,days,now){
 // Skip completed/missed windows rather than replaying their streams.
 let attempts=0;
 while(startAt<=now&&attempts++<4000){
  startAt=shiftBroadcastDate(startAt,days);stopAt=shiftBroadcastDate(stopAt,days);
 }
 if(startAt<=now||!Number.isFinite(startAt)||!Number.isFinite(stopAt)||stopAt<=startAt)throw Error("Invalid recurring schedule");
 return {startAt,stopAt};
}
function armBroadcastChannel(job,source,options,identity){
 const tick=()=>{
  if(!ownsBroadcast(job)){clearInterval(job.scheduleTimer);job.scheduleTimer=null;return;}
  const time=Date.now();
  if(["finished","error","stopped"].includes(job.phase)){
   if(!job.repeatDays){clearInterval(job.scheduleTimer);job.scheduleTimer=null;return;}
   try{Object.assign(job,advanceBroadcastWindow(job.startAt,job.stopAt,job.repeatDays,time));}
   catch(_){clearInterval(job.scheduleTimer);job.scheduleTimer=null;job.phase="error";return;}
   job.phase="scheduled";resetBroadcastPlaylist(job);
   if(job.savedSchedule)try{saveBroadcastSchedules();}catch(error){console.warn("DK broadcast schedule update:",error.message);}
   return;
  }
  if(job.phase==="stopping")return;
  if(job.stopAt&&time>=job.stopAt){
   stopBroadcast(job,Boolean(job.repeatDays));return;
  }
  if(job.phase!=="scheduled"||job.startAt>time)return;
  job.phase="starting";
  const entry=job.playlist[job.playlistIndex];
  const itemOptions=job.playlistIndex===0?options:{...options,offset:0,audioIndex:-1};
  if(job.playlist.length>1)void startContinuousBroadcast(job,options).catch(()=>{});
  else void runBroadcast(job,entry.source,itemOptions,entry.identity).catch(()=>{});
 };
 job.scheduleTimer=setInterval(tick,500);job.scheduleTimer.unref();tick();
}
async function createBroadcastChannel(localPath,options,extraFiles=[],stillOpen=()=>true){
 if(broadcastChannels.size>=20)throw Error("Remove an old channel first");
 const name=String(options?.name||"").trim().slice(0,64);
 if(!name)throw Error("Enter a channel name");
 const now=Date.now(),startAt=Number(options?.startAt)||0,stopAt=Number(options?.stopAt)||0,repeatDays=Number(options?.repeatDays)||0;
 if(![0,1,7].includes(repeatDays))throw Error("Invalid recurrence");
 if(startAt&&(!Number.isSafeInteger(startAt)||startAt<now-60000||startAt>now+30*86400000))throw Error("Invalid start date");
 if(stopAt&&(!Number.isSafeInteger(stopAt)||stopAt<=Math.max(now,startAt)||stopAt>now+30*86400000))throw Error("Invalid stop date");
 if(repeatDays&&(!startAt||!stopAt||stopAt>=shiftBroadcastDate(startAt,repeatDays)))throw Error("Recurring channels need a start and a stop before the next occurrence");
 const destination=broadcastDestination(options);
 reserveBroadcast(destination);
 if(singleBroadcast(destination.protocol)&&extraFiles.length)throw Error("This stream currently requires a single media source");
 const playlist=await inspectBroadcastPlaylist([localPath,...extraFiles],stillOpen),{source,identity}=playlist[0];
 if(!stillOpen())throw Error("Player closed");
 if(broadcastChannels.size>=20)throw Error("Remove an old channel first");
 reserveBroadcast(destination);
 if(stopAt&&stopAt<=Date.now())throw Error("Broadcast window expired during preparation");
 const job=newBroadcast(destination,{id:crypto.randomBytes(16).toString("hex"),name,sourceLabel:path.basename(source),startAt,stopAt,repeatDays,phase:"scheduled",playlist,playlistIndex:0});
 broadcastChannels.set(job.id,job);
 if(startAt){
  job.savedSchedule={id:job.id,name,source,identity:broadcastIdentity(identity),playlist:playlist.map(entry=>({source:entry.source,identity:broadcastIdentity(entry.identity)})),options:{protocol:destination.protocol,host:options.host,port:destination.port,route:destination.route,offset:Number.isFinite(options.offset)?options.offset:0,audioIndex:Number.isInteger(options.audioIndex)?options.audioIndex:-1},httpRoute:httpBroadcast(destination.protocol)?destination.route:null};
  try{saveBroadcastSchedules();}catch(error){broadcastChannels.delete(job.id);throw Error("Unable to save broadcast schedule: "+error.message);}
 }
 armBroadcastChannel(job,source,options,identity);
 return listBroadcasts();
}
function closeBroadcastHTTP(job){
 const listener=job.httpServer;job.httpServer=null;
 job.hlsCleanup?.();
 for(const client of job.httpClients||[]){client.cancelled=true;client.cancel?.();client.res.destroy();if(client.child)try{client.child.kill("SIGKILL");}catch(_){}}
 job.httpClients?.clear();
 if(listener)try{listener.close();listener.closeAllConnections?.();}catch(_){}
}
// Multi-file streams keep a single destination muxer alive. Individual source
// decoders produce uniform H.264/AAC transport segments with cumulative clocks.
function playlistSegmentArgs(info,options,caps,offset){
 if(!info.hasVideo&&!info.hasAudio)throw Error("No playable media");
 if(!caps.h264Encoder||!caps.audioMp4)throw Error("Bundled playlist encoders unavailable");
 if(!Number.isFinite(info.duration)||info.duration<=0)throw Error("Playlist media duration unavailable");
 const at=Math.max(0,Math.min(Number.isFinite(options.offset)?options.offset:0,Math.max(0,info.duration-.05)));
 const duration=info.duration-at;
 const audioIndex=Number.isInteger(options.audioIndex)&&options.audioIndex>=0&&options.audioIndex<info.audioTracks.length?options.audioIndex:Math.max(0,info.audioTracks.findIndex(track=>track.default));
 const args=["-hide_banner","-nostdin","-loglevel","error","-progress","pipe:2","-nostats","-re",...(at?["-ss",String(at)]:[]),"-protocol_whitelist","file,pipe","-i","/proc/self/fd/3"];
 let nextInput=1;
 const video=info.hasVideo?"0:"+info.videoStreamIndex:String(nextInput++)+":v:0";
 if(!info.hasVideo)args.push("-f","lavfi","-i","color=c=black:s=1280x720:r=25");
 const audio=info.hasAudio?"0:a:"+audioIndex:String(nextInput++)+":a:0";
 if(!info.hasAudio)args.push("-f","lavfi","-i","anullsrc=r=48000:cl=stereo");
 args.push("-map",video,"-map",audio,"-sn","-dn","-t",String(duration),"-vf","scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=25","-af","aresample=48000:async=1:first_pts=0,apad","-pix_fmt","yuv420p","-c:v",caps.h264Encoder);
 if(caps.h264Encoder==="libopenh264")args.push("-complexity","low","-b:v","2400k");
 else args.push("-preset","ultrafast","-tune","zerolatency","-crf","23");
 args.push("-g","25","-bf","0","-threads","2","-c:a","aac","-ar","48000","-ac","2","-b:a","160k","-muxdelay","0","-muxpreload","0","-output_ts_offset",String(offset),"-mpegts_flags","+resend_headers+initial_discontinuity","-f","mpegts","pipe:1");
 return {args,duration};
}
function playlistMuxArgs(destination){
 const args=["-hide_banner","-nostdin","-loglevel","error","-fflags","+genpts","-dts_delta_threshold","0.5","-probesize","128000","-analyzeduration","1000000","-f","mpegts","-i","pipe:0","-map","0:v:0","-map","0:a:0","-c","copy"];
 if(destination.protocol==="rtsp")args.push("-rtsp_transport","tcp");
 else args.push("-muxdelay","0","-muxpreload","0");
 args.push("-f",destination.muxer,destination.protocol==="http"?"pipe:1":destination.url);
 return args;
}
function nextPlaylistClock(offset,duration,observed){
 return offset+Math.ceil(Math.max(duration,observed)*25)/25+.04;
}
function continuousPlaylist(job,options,caps,onData,onItem,onDone){
 let mux=null,producer=null,cancelled=false,settled=false,allFed=false;
 const live=()=>!cancelled&&!settled&&ownsBroadcast(job)&&["starting","waiting","sending"].includes(job.phase);
 const kill=child=>{if(child&&child.exitCode===null)try{child.kill("SIGKILL");}catch(_){}};
 const finish=(ok,reason)=>{
  if(settled)return;settled=true;kill(producer);kill(mux);onDone(ok,reason);
 };
 const cancel=()=>{cancelled=true;finish(false,"cancelled");};
 const launch=async()=>{
  try{
   if(!live())return cancel();
   mux=spawn(binary("ffmpeg"),playlistMuxArgs(job.destination),{env:codecEnvironment(),stdio:["pipe","pipe","pipe"],windowsHide:true});
   mux.stderr.resume();mux.stdin.on("error",()=>finish(false,"Output pipe closed"));
   mux.once("error",()=>finish(false,"Output could not start"));
   mux.once("close",code=>finish(code===0&&allFed,code===0&&allFed?null:"Output failed"));
   if(onData)onData(mux.stdout);else mux.stdout.resume();
   let offset=0;
   for(let i=0;i<job.playlist.length;i++){
    if(!live())return cancel();
    const entry=job.playlist[i],before=await fs.promises.stat(entry.source);
    if(!before.isFile()||!sameBroadcastIdentity(broadcastIdentity(entry.identity),broadcastIdentity(before)))throw Error("Selected media changed");
    if(!live())return cancel();
    const info=await probe(entry.source);
    if(!live())return cancel();
    const plan=playlistSegmentArgs(info,i===0?options:{offset:0,audioIndex:-1},caps,offset);
    const handle=await fs.promises.open(entry.source,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    let child;
    try{
     const stat=await handle.stat();
     if(!live()){await handle.close().catch(()=>{});return cancel();}
     if(!stat.isFile()||!sameBroadcastIdentity(broadcastIdentity(entry.identity),broadcastIdentity(stat)))throw Error("Selected media changed");
     child=spawn(binary("ffmpeg"),plan.args,{env:codecEnvironment(),stdio:["ignore","pipe","pipe",handle.fd],windowsHide:true});
     producer=child;
    }catch(error){await handle.close().catch(()=>{});throw error;}
    let observed=0,pending="";
    onItem(i,0,plan.duration,offset);
    const completed=new Promise(resolve=>{
     child.once("error",()=>resolve(-1));child.once("close",resolve);
     child.stdout.on("error",()=>finish(false,"Source pipe failed"));
     child.stderr.setEncoding("utf8");child.stderr.on("data",chunk=>{
      pending+=chunk;const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-1024);
      for(const line of lines){const m=/^out_time_us=(\d+)$/.exec(line);if(m){observed=Number(m[1])/1e6;onItem(i,observed,plan.duration,offset);}}
     });
     if(!live()){kill(child);return;}
     child.stdout.pipe(mux.stdin,{end:false});
    });
    await handle.close().catch(()=>{});
    const code=await completed;
    producer=null;
    if(!live())return cancel();
    if(code!==0)throw Error("Playlist source failed");
    offset=nextPlaylistClock(offset,plan.duration,observed);
   }
   allFed=true;mux.stdin.end();
  }catch(error){finish(false,error.message);}
 };
 // Defer startup until the caller has installed cancellation handlers.
 queueMicrotask(()=>void launch());
 return {cancel};
}
async function startContinuousBroadcast(job,options){
 try{
  const [caps]=await Promise.all([status(),broadcastOutputPreflight(job.destination)]);
  if(!ownsBroadcast(job)||job.phase!=="starting")return;
  if(!caps.h264Encoder||!caps.audioMp4)throw Error("Bundled playlist encoders unavailable");
  if(job.destination.protocol==="http"){
   await serveContinuousHTTP(job,options,caps);return;
  }
  const pipeline=continuousPlaylist(job,options,caps,null,(i,seconds,duration)=>{
   if(!ownsBroadcast(job)||!["starting","sending"].includes(job.phase))return;
   job.playlistIndex=i;job.sourceLabel=path.basename(job.playlist[i].source);job.seconds=seconds;job.duration=duration;job.phase="sending";
  },(ok,reason)=>{
   job.pipelineCancel=null;
   if(!ownsBroadcast(job))return;
   if(job.phase==="stopping"||reason==="cancelled")job.phase="stopped";
   else if(ok)job.phase="finished";
   else{job.phase="error";job.error="Playlist transmission failed";}
  });
  job.pipelineCancel=pipeline.cancel;
 }catch(error){if(ownsBroadcast(job)&&job.phase==="starting"){closeBroadcastHTTP(job);job.phase="error";job.error="Playlist could not start";}}
}
async function serveContinuousHTTP(job,options,caps){
 job.httpClients=new Set();job.totalConnections=0;job.bytes=0;job.failures=0;
 const listener=http.createServer((req,res)=>{
  if(req.url!==job.destination.route||!["GET","HEAD"].includes(req.method)){res.writeHead(404);res.end();return;}
  if(!ownsBroadcast(job)||!["waiting","sending"].includes(job.phase)){res.writeHead(503);res.end();return;}
  const headers={"Content-Type":job.destination.protocol==="mjpeg"?"multipart/x-mixed-replace; boundary=dkframe":"video/mp2t","Cache-Control":"no-store","Accept-Ranges":"none","X-Content-Type-Options":"nosniff"};
  if(req.method==="HEAD"){res.writeHead(200,headers);res.end();return;}
  if(req.headers.range&&!/^bytes=0-$/.test(req.headers.range)){res.writeHead(416);res.end();return;}
  if(allBroadcasts().reduce((sum,j)=>sum+(j.httpClients?.size||0),0)>=4){res.writeHead(503,{"Retry-After":"3"});res.end();return;}
  const client={res,cancelled:false};job.httpClients.add(client);job.totalConnections++;job.phase="sending";
  let started=false,done=false,timer=null,output=null;
  const cleanup=(ok,reason)=>{
   if(done)return;done=true;clearTimeout(timer);job.httpClients.delete(client);
   if(!ok&&reason!=="cancelled"){job.failures++;job.error="Receiver playlist failed";}
   if(!res.destroyed){if(!started)res.writeHead(503);if(ok||!started)res.end();else res.destroy();}
   if(job.httpServer===listener&&job.phase==="sending"&&!job.httpClients.size)job.phase="waiting";
  };
  const pipeline=continuousPlaylist(job,options,caps,stream=>{
   output=stream;
   stream.on("data",data=>{
    if(done)return;
    if(!started){started=true;clearTimeout(timer);res.writeHead(200,headers);}
    job.bytes+=data.length;if(!res.write(data))stream.pause();
   });
  },(i,seconds,duration)=>{
   if(i>job.playlistIndex||i===job.playlistIndex&&seconds>=job.seconds){job.playlistIndex=i;job.sourceLabel=path.basename(job.playlist[i].source);job.seconds=seconds;job.duration=duration;}
  },cleanup);
  client.cancel=pipeline.cancel;
  res.on("drain",()=>{if(!done)output?.resume();});
  res.once("close",()=>pipeline.cancel());res.setTimeout(30000,()=>pipeline.cancel());
  timer=setTimeout(()=>pipeline.cancel(),30000);
 });
 listener.requestTimeout=10000;listener.headersTimeout=10000;listener.maxConnections=16;
 job.httpServer=listener;
 try{await new Promise((resolve,reject)=>{listener.once("error",reject);listener.listen(job.destination.port,job.destination.host,resolve);});}
 catch(error){closeBroadcastHTTP(job);throw error;}
 listener.on("error",()=>{if(job.httpServer===listener){job.phase="error";job.error="HTTP listener failed";closeBroadcastHTTP(job);}});
 if(!ownsBroadcast(job)||job.phase!=="starting"||job.httpServer!==listener){try{listener.close();}catch(_){}return;}
 job.phase="waiting";
}
async function serveBroadcastHTTP(job,source,args,identity){
 if(!identity.isFile())throw Error("Local media unavailable");
 if(!ownsBroadcast(job)||job.phase!=="starting")return;
 job.httpClients=new Set();job.totalConnections=0;job.bytes=0;job.failures=0;
 const listener=http.createServer(async(req,res)=>{
  if(req.url!==job.destination.route||!["GET","HEAD"].includes(req.method)){res.writeHead(404);res.end();return;}
  if(!["waiting","sending"].includes(job.phase)||!ownsBroadcast(job)){res.writeHead(503);res.end();return;}
  const headers={"Content-Type":job.destination.protocol==="mjpeg"?"multipart/x-mixed-replace; boundary=dkframe":"video/mp2t","Cache-Control":"no-store","Accept-Ranges":"none","X-Content-Type-Options":"nosniff"};
  if(req.method==="HEAD"){res.writeHead(200,headers);res.end();return;}
  if(req.headers.range&&!/^bytes=0-$/.test(req.headers.range)){res.writeHead(416);res.end();return;}
  if(job.httpClients.size>=4||allBroadcasts().reduce((sum,j)=>sum+(j.httpClients?.size||0),0)>=4){res.writeHead(503,{"Retry-After":"3"});res.end();return;}
  const client={res,child:null,cancelled:false,seconds:0};job.httpClients.add(client);job.totalConnections++;job.phase="sending";
  let handle,child,done=false,started=false,timer=null;
  const finish=(code,disconnected=false)=>{
   if(done)return;done=true;clearTimeout(timer);job.httpClients.delete(client);
   if(child&&child.exitCode===null)try{child.kill("SIGKILL");}catch(_){}
   if(!disconnected&&code!==0&&!client.cancelled){job.failures++;job.error="Receiver stream failed; reconnect to retry";}
   if(!res.destroyed){if(!res.headersSent)res.writeHead(503);if(code===0||!started)res.end();else res.destroy();}
   if(job.httpServer===listener&&job.phase==="sending"&&!job.httpClients.size)job.phase="waiting";
  };
  res.once("close",()=>finish(-1,true));
  res.setTimeout(30000,()=>finish(-1,true));
  try{
   handle=await fs.promises.open(source,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
   const st=await handle.stat();
   if(done||client.cancelled||job.httpServer!==listener||!ownsBroadcast(job)||!st.isFile()||st.dev!==identity.dev||st.ino!==identity.ino||st.size!==identity.size||st.mtimeMs!==identity.mtimeMs)throw Error("Media changed");
   const ffargs=args.slice();ffargs[ffargs.indexOf("pipe:1")]="pipe:4";ffargs[ffargs.indexOf("-i")+1]="/proc/self/fd/3";
   child=spawn(binary("ffmpeg"),ffargs,{stdio:["ignore","pipe","pipe",handle.fd,"pipe"],windowsHide:true,env:codecEnvironment()});client.child=child;
   child.stderr.resume();let pending="";
   child.stdio[4].setEncoding("utf8");child.stdio[4].on("data",chunk=>{
    pending+=chunk;const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-1024);
    for(const line of lines){const clock=/^out_time_us=(\d+)$/.exec(line);if(clock){client.seconds=Number(clock[1])/1e6;job.seconds=Math.max(job.seconds,client.seconds);}const speed=/^speed=\s*([0-9.]+)x$/.exec(line);if(speed)job.speed=Number(speed[1]);}
   });
   child.stdout.on("data",data=>{
    if(done)return;
    if(!started){started=true;clearTimeout(timer);res.writeHead(200,headers);}
    job.bytes+=data.length;if(!res.write(data))child.stdout.pause();
   });
   res.on("drain",()=>{if(!done)child.stdout.resume();});
   child.once("error",()=>finish(-1));child.once("close",code=>finish(code));
   timer=setTimeout(()=>finish(-1),30000);
  }catch(_){finish(-1);}finally{if(handle)await handle.close().catch(()=>{});}
 });
 listener.requestTimeout=10000;listener.headersTimeout=10000;listener.maxConnections=16;
 job.httpServer=listener;
 try{await new Promise((resolve,reject)=>{listener.once("error",reject);listener.listen(job.destination.port,job.destination.host,resolve);});}
 catch(error){closeBroadcastHTTP(job);throw error;}
 listener.on("error",()=>{if(job.httpServer===listener){job.phase="error";job.error="HTTP listener failed";closeBroadcastHTTP(job);}});
 if(!ownsBroadcast(job)||job.phase!=="starting"||job.httpServer!==listener){try{listener.close();}catch(_){}return;}
 job.phase="waiting";
}
// Shared rolling HLS stream. Only generated segment names are served.
async function serveBroadcastHLS(job,source,identity,info,caps,at,options){
 if(info.hasVideo&&!caps.h264Encoder||info.hasAudio&&!caps.audioMp4)throw Error("Bundled HLS encoders unavailable");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-hls-")),prefix=job.destination.route.slice(0,-"index.m3u8".length);
 const manifest=path.join(dir,"index.m3u8");
 let child=null,handle=null,closed=false,exited=false,expiry=null,listener=null;
 job.httpClients=new Set();job.totalConnections=0;job.bytes=0;job.failures=0;
 const remove=()=>{try{fs.rmSync(dir,{recursive:true,force:true});}catch(_){}};
 const cleanup=()=>{
  if(closed)return;closed=true;clearTimeout(expiry);
  if(child&&!exited){try{child.kill("SIGKILL");}catch(_){}}
  else remove();
  if(job.hlsCleanup===cleanup)job.hlsCleanup=null;
 };
 job.hlsCleanup=cleanup;
 listener=http.createServer((req,res)=>{
  if(!ownsBroadcast(job)||closed||!["waiting","sending"].includes(job.phase)){res.writeHead(503);res.end();return;}
  if(!["GET","HEAD"].includes(req.method)||!req.url?.startsWith(prefix)){res.writeHead(404);res.end();return;}
  const name=req.url.slice(prefix.length);
  if(name!=="index.m3u8"&&!/^seg[0-9]{9,12}\.ts$/.test(name)){res.writeHead(404);res.end();return;}
  if(job.httpClients.size>=8){res.writeHead(503,{"Retry-After":"1"});res.end();return;}
  const file=path.join(dir,name),client={res,cancelled:false};
  job.httpClients.add(client);job.totalConnections++;
  res.once("close",()=>job.httpClients.delete(client));
  res.setTimeout(15000,()=>res.destroy());
  // FFmpeg temp_file publishes each completed segment and manifest by rename.
  fs.open(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW,(err,fd)=>{
   if(err){if(!res.destroyed){res.writeHead(name==="index.m3u8"?503:404,{"Retry-After":"1"});res.end();}return;}
   fs.fstat(fd,(err,st)=>{
    if(err||!st.isFile()||st.size>16*1024*1024||closed||res.destroyed){
     fs.close(fd,()=>{});if(!res.destroyed){res.writeHead(503);res.end();}return;
    }
    res.writeHead(200,{"Content-Type":name==="index.m3u8"?"application/vnd.apple.mpegurl":"video/mp2t","Content-Length":st.size,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    if(req.method==="HEAD"){fs.close(fd,()=>{});res.end();return;}
    const stream=fs.createReadStream(file,{fd,autoClose:true});
    stream.on("data",chunk=>{job.bytes+=chunk.length;});
    stream.on("error",()=>{job.failures++;res.destroy();});
    res.once("close",()=>stream.destroy());stream.pipe(res);
   });
  });
 });
 listener.requestTimeout=10000;listener.headersTimeout=10000;listener.maxConnections=16;
 job.httpServer=listener;
 try{
  await new Promise((resolve,reject)=>{listener.once("error",reject);listener.listen(job.destination.port,job.destination.host,resolve);});
  listener.on("error",()=>{if(job.httpServer===listener){job.phase="error";job.error="HLS listener failed";closeBroadcastHTTP(job);}});
  if(closed||!ownsBroadcast(job)||job.phase!=="starting"){cleanup();return;}
  handle=await fs.promises.open(source,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  const st=await handle.stat();
  if(closed||!ownsBroadcast(job)||job.phase!=="starting"||!st.isFile()||st.dev!==identity.dev||st.ino!==identity.ino||st.size!==identity.size||st.mtimeMs!==identity.mtimeMs)throw Error("Media changed");
  const audioIndex=Number.isInteger(options?.audioIndex)&&options.audioIndex>=0&&options.audioIndex<info.audioTracks.length?options.audioIndex:Math.max(0,info.audioTracks.findIndex(t=>t.default));
  const args=["-hide_banner","-nostdin","-loglevel","error","-progress","pipe:1","-nostats","-re",...(at>0?["-ss",String(at)]:[]),"-protocol_whitelist","file,pipe","-i","/proc/self/fd/3","-sn","-dn"];
  if(info.hasVideo){
   args.push("-map","0:"+info.videoStreamIndex,"-vf","scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=25","-c:v",caps.h264Encoder,"-pix_fmt","yuv420p","-g","100","-bf","0","-force_key_frames","expr:gte(t,n_forced*4)","-b:v","2000k","-maxrate","2500k","-bufsize","5000k","-threads","2");
   if(caps.h264Encoder==="libx264")args.push("-preset","ultrafast","-tune","zerolatency");
  }
  if(info.hasAudio)args.push("-map","0:a:"+audioIndex,"-c:a","aac","-ac","2","-ar","48000","-b:a","128k");
  args.push("-f","hls","-hls_time","4","-hls_list_size","6","-hls_delete_threshold","2","-hls_flags","delete_segments+temp_file+independent_segments","-hls_segment_filename",path.join(dir,"seg%09d.ts"),manifest);
  child=spawn(binary("ffmpeg"),args,{stdio:["ignore","pipe","pipe",handle.fd],windowsHide:true,env:codecEnvironment()});job.child=child;
  job.phase="waiting";
  let pending="";
  child.stderr.resume();child.stdout.setEncoding("utf8");
  child.stdout.on("data",chunk=>{
   pending+=chunk;const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-1024);
   for(const line of lines){const m=/^out_time_us=(\d+)$/.exec(line);if(m){job.seconds=Number(m[1])/1e6;if(job.phase==="waiting"&&fs.existsSync(manifest))job.phase="sending";}}
  });
  child.once("error",()=>{if(!closed){job.error="HLS encoder failed";job.phase="error";closeBroadcastHTTP(job);}});
  child.once("close",code=>{
   exited=true;if(job.child===child)job.child=null;
   if(closed){remove();if(job.phase==="stopping")job.phase="stopped";return;}
   if(code!==0){job.phase="error";job.error="HLS encoding failed";closeBroadcastHTTP(job);return;}
   job.phase="sending";
   // Allow clients to fetch the final rolling window before releasing resources.
   expiry=setTimeout(()=>{if(!closed){job.phase="finished";closeBroadcastHTTP(job);}},30000);expiry.unref();
  });
 }catch(error){closeBroadcastHTTP(job);throw error;}
 finally{if(handle)await handle.close().catch(()=>{});}
}
async function startBroadcast(localPath,options){
 if(activeBroadcast(broadcast))throw Error("A stream is already running");
 const destination=broadcastDestination(options);reserveBroadcast(destination);
 const source=fs.realpathSync(selectedFile(localPath)),identity=fs.statSync(source);
 const job=newBroadcast(destination);broadcast=job;
 return runBroadcast(job,source,options,identity);
}
async function runBroadcast(job,source,options,identity){
 const destination=job.destination;
 let handle=null;
 try{
  const before=fs.statSync(source);if(!before.isFile()||before.dev!==identity.dev||before.ino!==identity.ino||before.size!==identity.size||before.mtimeMs!==identity.mtimeMs)throw Error("Selected media changed");
  const info=await probe(source);
  const [caps]=await Promise.all([status(),broadcastOutputPreflight(destination)]);
  if(!ownsBroadcast(job)||job.phase!=="starting")return broadcastSnapshot(job);
  if(!info.hasVideo&&!info.hasAudio)throw Error("No playable media");
  const at=Number.isFinite(options?.offset)?Math.max(0,Math.min(options.offset,info.duration?Math.max(0,info.duration-.5):0)):0;
  if(destination.protocol==="hls"){
   job.duration=info.duration===null?null:Math.max(0,info.duration-at);
   await serveBroadcastHLS(job,source,identity,info,caps,at,options);return broadcastSnapshot(job);
  }
  if(destination.protocol==="mjpeg"){
   if(!info.hasVideo)throw Error("MJPEG requires a video track");
   // Bound CPU and bandwidth per receiver; no audio, no arbitrary filters or
   // external references. The existing HTTP server owns the inherited file fd.
   const args=["-hide_banner","-nostdin","-loglevel","error","-progress","pipe:1","-nostats","-re",...(at>0?["-ss",String(at)]:[]),"-protocol_whitelist","file,pipe","-i",source,"-map","0:"+info.videoStreamIndex,"-an","-sn","-dn","-vf","scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=10","-c:v","mjpeg","-pix_fmt","yuvj420p","-q:v","5","-threads","2","-f","mpjpeg","-boundary_tag","dkframe","-flush_packets","1","pipe:1"];
   job.duration=info.duration===null?null:Math.max(0,info.duration-at);
   await serveBroadcastHTTP(job,source,args,identity);return broadcastSnapshot(job);
  }
  const index=Number.isInteger(options?.audioIndex)&&options.audioIndex>=0&&options.audioIndex<info.audioTracks.length?options.audioIndex:Math.max(0,info.audioTracks.findIndex(track=>track.default));
  const track=info.audioTracks[index];
  const copyVideo=info.videoCodec==="h264"&&/^(yuv420p|yuvj420p)$/.test(info.videoPixelFormat)&&at===0;
  const copyAudio=track?.codec==="aac"&&track.profile==="LC"&&track.channels<=2;
  if(info.hasVideo&&!copyVideo&&!caps.h264Encoder)throw Error("Bundled H.264 encoder unavailable");
  if(info.hasAudio&&!copyAudio&&!caps.audioMp4)throw Error("Bundled AAC encoder unavailable");
  const args=["-hide_banner","-nostdin","-loglevel","error","-progress","pipe:1","-nostats","-re",
   ...(at>0?["-ss",String(at)]:[]),"-i",source,
   ...(info.hasVideo?["-map","0:"+info.videoStreamIndex]:[]),...(info.hasAudio?["-map","0:a:"+index]:[]),"-sn","-dn"];
  if(info.hasVideo){
   if(copyVideo)args.push("-c:v","copy");
   else if(caps.h264Encoder==="libopenh264")args.push("-c:v","libopenh264","-complexity","low","-b:v","2400k","-pix_fmt","yuv420p","-g","48");
   else args.push("-c:v","libx264","-preset","ultrafast","-tune","zerolatency","-crf","23","-pix_fmt","yuv420p","-g","48");
  }
  if(info.hasAudio)args.push(...(copyAudio?["-c:a","copy"]:["-c:a","aac","-ac","2","-b:a","160k"]));
  if(destination.protocol==="rtsp")args.push("-rtsp_transport","tcp");
  args.push("-f",destination.muxer,destination.url);
  job.duration=info.duration===null?null:Math.max(0,info.duration-at);
  if(destination.protocol==="http"){await serveBroadcastHTTP(job,source,args,identity);return broadcastSnapshot(job);}
  handle=await fs.promises.open(source,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  const opened=await handle.stat();
  if(!ownsBroadcast(job)||job.phase!=="starting")return broadcastSnapshot(job);
  if(!opened.isFile()||opened.dev!==identity.dev||opened.ino!==identity.ino||opened.size!==identity.size||opened.mtimeMs!==identity.mtimeMs)throw Error("Selected media changed");
  args[args.indexOf("-i")+1]="/proc/self/fd/3";
  const child=spawn(binary("ffmpeg"),args,{stdio:["ignore","pipe","pipe",handle.fd],windowsHide:true,env:codecEnvironment()});job.child=child;
  let pending="",finished=false;
  child.stdout.setEncoding("utf8");child.stdout.on("data",chunk=>{
   pending+=chunk;const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-1024);
   for(const line of lines){
    const clock=/^out_time_us=(\d+)$/.exec(line);if(clock){job.seconds=Number(clock[1])/1e6;if(job.seconds>0&&job.phase==="starting")job.phase="sending";}
    const speed=/^speed=\s*([0-9.]+)x$/.exec(line);if(speed)job.speed=Number(speed[1]);
   }
  });
  child.stderr.resume();
  const finish=code=>{if(finished)return;finished=true;job.child=null;if(job.phase==="stopping")job.phase="stopped";else if(code===0){if(!ownsBroadcast(job)||!advanceBroadcastPlaylist(job,Date.now()))job.phase="finished";}else{job.phase="error";job.error="Stream transmission failed";}};
  child.once("error",()=>finish(-1));child.once("close",finish);
  return broadcastSnapshot(job);
 }catch(error){
  if(ownsBroadcast(job)&&job.phase==="starting"){closeBroadcastHTTP(job);job.phase="error";job.error="Stream could not start";throw error;}
  return broadcastSnapshot(job);
 }finally{if(handle)await handle.close().catch(()=>{});}
}
// Independent, bounded external soundtrack adapter. Never replaces the
// primary decoder session or persists a selected source path.
const EXTERNAL_AUDIO_LIMIT=512*1024*1024,EXTERNAL_AUDIO_SECONDS=21600;
let externalAudioJob=null;
// Bounded single-file soundtrack formats. The decoder probes the actual container.
const externalAudioExtensions=new Set(["mp3","mp2","mp1","m4a","m4b","m4r","alac","mp4","3gp","3g2","aac","ac3","eac3","dts","dtshd","thd","truehd","mlp","mka","mkv","webm","wav","wave","flac","ogg","oga","opus","spx","wma","aif","aiff","aifc","ape","wv","tta","tak","au","snd","caf","amr","awb","qcp","mmf","gsm","voc","oma","aa3","at3","at9","shn","dsf","dff","dss","ra","loas","g726","g726le","g729","g723","g723_1","adx","alp","apm","rso","sox","w64","sf","ast","sbc","mod","xm","s3m","it","669","mtm","stm","ult","med","okt","far","nsf","nsfe","spc","gbs","gym","hes","kss","sap","vgm","vgz","ay","mpc","mp+","mpp","asf","flv","acm","ads","aea","afc","aix","bfstm","boa","bonk","brstm","fsb","hca","hcom","iss","kvag","mca","msf","mtaf","musx","nsp","rsd","sds","sdx","svag","vag","vpk","wady","wsd","xmd","xvag","xwma","spdif","g722","aptx","aptx_hd","aptxhd","8svx","svx","iff","sol","xa","epaf"]);
const externalAudioDemuxers="mp3,mov,aac,ac3,eac3,dts,dtshd,truehd,mlp,matroska,wav,flac,ogg,asf,aiff,ape,wv,tta,tak,au,caf,amr,qcp,mmf,gsm,voc,oma,shn,dsf,iff,dss,rm,loas,g726,g726le,g729,g723_1,webm,mp4,m4a,3gp,3g2,mj2,adx,alp,apm,argo_asf,rso,sox,w64,ircam,ast,sbc,flv,libopenmpt,libgme,mpc,mpc8,acm,ads,aea,afc,aix,bfstm,boa,bonk,brstm,fsb,hca,hcom,iss,kvag,mca,msf,mtaf,musx,nsp,rsd,sds,sdx,svag,vag,vpk,wady,wsd,xmd,xvag,xwma,spdif,g722,aptx,aptx_hd,sol,xa,epaf";
function externalAudioAllowed(filename){return typeof filename==="string"&&externalAudioExtensions.has(path.extname(filename).slice(1).toLowerCase());}
function externalAudioInventory(text){
 const names=new Set();
 for(const line of String(text).split("\n")){
  const match=/^\s*D\s+([a-z0-9_,]+)\s/i.exec(line);
  if(match)for(const name of match[1].split(","))names.add(name);
 }
 return names;
}
function externalAudioProbeInfo(text,allowed){
 let data;try{data=JSON.parse(text);}catch(_){throw Error("External audio metadata unavailable");}
 const formats=String(data?.format?.format_name||"").split(",");
 if(!formats.some(name=>allowed.includes(name)))throw Error("Unsupported external audio container");
 const stream=Array.isArray(data.streams)?data.streams.find(s=>s?.codec_type==="audio"):null;
 if(!stream||typeof stream.codec_name!=="string"||!/^[a-z0-9_]+$/i.test(stream.codec_name)||stream.codec_name.length>64||stream.codec_name==="none")throw Error("No recognizable audio stream in selected file");
 const duration=Number(data.format?.duration);
 if(Number.isFinite(duration)&&duration>EXTERNAL_AUDIO_SECONDS)throw Error("External audio exceeds six hours");
 return {codec:stream.codec_name,duration:Number.isFinite(duration)&&duration>0?duration:null};
}
let externalAudioInventoryPromise=null;
async function externalAudioAvailableDemuxers(){
 if(!externalAudioInventoryPromise)externalAudioInventoryPromise=Promise.all(["ffmpeg","ffprobe"].map(name=>processOutput(binary(name),["-hide_banner","-demuxers"],8000).then(externalAudioInventory))).then(rows=>{
  const names=externalAudioDemuxers.split(",").filter(name=>rows.every(row=>row.has(name)));
  if(!names.length)throw Error("External audio decoder inventory unavailable");
  return names;
 }).catch(error=>{externalAudioInventoryPromise=null;throw error;});
 return externalAudioInventoryPromise;
}
function externalAudioRange(header,size){
 if(!Number.isSafeInteger(size)||size<=0)return null;
 if(header===undefined)return {start:0,end:size-1,partial:false};
 const m=typeof header==="string"&&/^bytes=(\d*)-(\d*)$/.exec(header);
 if(!m||!m[1]&&!m[2])return null;
 let start,end;
 if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return null;start=Math.max(0,size-suffix);end=size-1;}
 else{start=Number(m[1]);end=m[2]?Number(m[2]):size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return null;end=Math.min(end,size-1);}
 return {start,end,partial:true};
}
function closeExternalAudio(job=externalAudioJob){
 if(!job)return;
 if(externalAudioJob===job)externalAudioJob=null;
 job.cancelled=true;
 try{job.child?.kill("SIGKILL");}catch(_){}
 try{job.server?.closeAllConnections?.();job.server?.close();}catch(_){}
 try{fs.rmSync(job.dir,{recursive:true,force:true});}catch(_){}
}
function serveExternalAudio(job,req,res){
 if(externalAudioJob!==job||job.cancelled||!job.ready||!["GET","HEAD"].includes(req.method)||req.url!=="/audio/"+job.token){res.writeHead(404);res.end();return;}
 const headers={"Content-Type":"audio/ogg","Accept-Ranges":"bytes","Cache-Control":"no-store","Access-Control-Allow-Origin":"null","X-Content-Type-Options":"nosniff"};
 const range=externalAudioRange(req.headers.range,job.size);
 if(!range){res.writeHead(416,{...headers,"Content-Range":"bytes */"+job.size});res.end();return;}
 headers["Content-Length"]=range.end-range.start+1;
 if(range.partial)headers["Content-Range"]="bytes "+range.start+"-"+range.end+"/"+job.size;
 res.writeHead(range.partial?206:200,headers);
 if(req.method==="HEAD"){res.end();return;}
 const input=fs.createReadStream(job.output,{start:range.start,end:range.end});
 input.once("error",()=>res.destroy());res.once("close",()=>input.destroy());input.pipe(res);
}
async function prepareExternalAudio(event,filename,request){
 if(!onlyWindow(event)||typeof filename!=="string"||!Number.isSafeInteger(request)||request<1)throw Error("Select a local external audio file");
 const source=selectedFile(filename);
 if(!externalAudioAllowed(source))throw Error("Unsupported external audio file type");
 closeExternalAudio();
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dk-external-audio-"));
 const job={owner:event.sender,request,dir,output:path.join(dir,"audio.ogg"),token:crypto.randomBytes(24).toString("hex"),cancelled:false,ready:false};
 externalAudioJob=job;
 const alive=()=>externalAudioJob===job&&!job.cancelled&&onlyWindow(event);
 try{
  const demuxers=await externalAudioAvailableDemuxers();
  if(!alive())throw Error("External audio selection cancelled");
  const allowed=demuxers.join(",");
  const metadata=await processOutput(binary("ffprobe"),["-v","error","-protocol_whitelist","file,pipe","-format_whitelist",allowed,"-show_entries","stream=codec_type,codec_name:format=format_name,duration","-of","json",source],15000,65536).catch(()=>{throw Error("Included decoder cannot recognize this audio file");});
  if(!alive())throw Error("External audio selection cancelled");
  externalAudioProbeInfo(metadata,demuxers);
  await new Promise((resolve,reject)=>{
   const args=["-hide_banner","-loglevel","error","-nostdin","-xerror","-protocol_whitelist","file,pipe","-format_whitelist",allowed,"-i",source,"-map","0:a:0","-vn","-sn","-dn","-t",String(EXTERNAL_AUDIO_SECONDS+1),"-c:a","libopus","-b:a","128k","-ac","2","-ar","48000","-fs",String(EXTERNAL_AUDIO_LIMIT),"-f","ogg","-n",job.output];
   const child=spawn(binary("ffmpeg"),args,{stdio:["ignore","ignore","ignore"],windowsHide:true,env:codecEnvironment()});job.child=child;
   const timer=setTimeout(()=>{try{child.kill("SIGKILL");}catch(_){}},600000);
   child.once("error",()=>{clearTimeout(timer);reject(Error("External audio decoder unavailable"));});
   child.once("close",code=>{clearTimeout(timer);job.child=null;code===0&&alive()?resolve():reject(Error("External audio conversion cancelled or failed"));});
  });
  if(!alive())throw Error("External audio selection cancelled");
  const stat=fs.statSync(job.output);
  if(!stat.isFile()||stat.size<=0||stat.size>=EXTERNAL_AUDIO_LIMIT)throw Error("External audio exceeds conversion limit");
  const seconds=Number((await processOutput(binary("ffprobe"),["-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",job.output],15000,4096)).trim());
  if(!alive()||!Number.isFinite(seconds)||seconds<=0||seconds>EXTERNAL_AUDIO_SECONDS)throw Error("External audio is unavailable or exceeds six hours");
  job.size=stat.size;
  job.server=http.createServer((req,res)=>serveExternalAudio(job,req,res));
  await new Promise((resolve,reject)=>{
   job.server.once("error",reject);job.server.listen(0,BIND_ADDRESS,resolve);
  });
  if(!alive())throw Error("External audio selection cancelled");
  job.ready=true;
  return {url:"http://"+BIND_ADDRESS+":"+job.server.address().port+"/audio/"+job.token};
 }catch(error){closeExternalAudio(job);throw error;}
}

function onlyWindow(event) {
  return windowRef && !windowRef.isDestroyed() &&
    event.sender===playerContents &&
    event.senderFrame?.url?.startsWith("file://");
}

let exportBusy=false;
// Native-only export. Dialog-selected paths never originate from renderer IPC.
async function exportVideo(win,language="en",discId=null){
  const ru=language==="ru";
  const t=(en,rus)=>ru?rus:en;
  if(exportBusy||win.isDestroyed())return;
  exportBusy=true;
  let temp=null,child=null,panel=null,cancelled=false;
  try {
    let source,disc=null;
    if(discId!==null){
      disc=await resolvePlaybackSource({kind:"dvd",id:discId});
      if(disc.audioCD||disc.dvdMenu)throw Error("Select a video title or playlist first");
      source=discInput(disc);
    }else{
      const pick=await dialog.showOpenDialog(win,{title:t("Convert video","Конвертация видео"),properties:["openFile"]});
      if(pick.canceled||!pick.filePaths[0])return;
      source=selectedFile(pick.filePaths[0]);
    }
    const info=await probe(disc||source),caps=await status();
    const copyH264=info.videoCodec==="h264"&&/^(yuv420p|yuvj420p)$/.test(info.videoPixelFormat);
    const formats=["mp4","webm","mkv"].filter(f=>f==="mkv"||caps[f]||(f==="mp4"&&copyH264&&caps.mp4Copy));
    if(!info.hasVideo||!formats.length)throw Error("No supported video export format");
    const choice=await dialog.showMessageBox(win,{type:"question",title:t("Convert video","Конвертация видео"),
      message:t("Choose output format","Выберите формат"),buttons:[...formats.map(f=>f.toUpperCase()),t("Cancel","Отмена")],
      cancelId:formats.length,defaultId:0});
    if(choice.response>=formats.length)return;
    const format=formats[choice.response];
    const discSuffix=disc?(disc.bluray?(disc.playlist>=0?"-playlist-"+String(disc.playlist).padStart(5,"0"):"-main-feature"):disc.legacyVideoCD?"-track-"+disc.title:"-title-"+disc.title+"-chapter-"+disc.chapter+"-angle-"+disc.angle):"";
    const stem=disc?(disc.drive?"DVD":path.basename(disc.path,path.extname(disc.path))||"Disc")+discSuffix:path.basename(source,path.extname(source));
    const save=await dialog.showSaveDialog(win,{title:t("Save converted video","Сохранить видео"),
      defaultPath:path.join(disc?app.getPath("videos"):path.dirname(source),stem+"-converted."+format),
      filters:[{name:format.toUpperCase(),extensions:[format]}]});
    if(save.canceled||!save.filePath)return;
    const target=save.filePath;
    const supportedText=/^(subrip|ass|ssa|webvtt|mov_text|text|ttml|microdvd|sami|realtext)$/i;
    const textTracks=info.subtitleTracks.filter(track=>supportedText.test(track.codec));
    if(format!=="mkv"&&info.subtitleTracks.length){
      const warning=await dialog.showMessageBox(win,{type:"warning",
        message:t("Some subtitle features may not survive conversion.","Некоторые свойства субтитров могут быть потеряны."),
        detail:t("Text subtitles will be converted. Bitmap subtitles are excluded. Choose MKV to retain the original subtitle streams.","Текстовые субтитры будут преобразованы. Графические субтитры исключаются. Выберите MKV для сохранения исходных дорожек."),
        buttons:[t("Continue","Продолжить"),t("Cancel","Отмена")],defaultId:1,cancelId:1});
      if(warning.response!==0)return;
    }
    if(path.extname(target).toLowerCase()!=="."+format)
      throw Error("Output filename must end in ."+format);
    if(fs.existsSync(target))throw Error("Choose a new filename; existing files are never overwritten");
    temp=await fs.promises.mkdtemp(path.join(path.dirname(target),".dk-convert-"));
    const output=path.join(temp,"output."+format);
    if(win.isDestroyed())return;
    panel=new BrowserWindow({parent:win,modal:true,width:390,height:190,resizable:false,
      title:t("Convert video","Конвертация видео"),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
    panel.setMenu(null);
    panel.on("close",()=>{cancelled=true;if(child){const active=child;active.kill("SIGTERM");const timer=setTimeout(()=>{if(active.exitCode===null&&active.signalCode===null)active.kill("SIGKILL");},2000);timer.unref?.();}});
    await panel.loadURL("data:text/html;charset=utf-8,"+encodeURIComponent(
      '<!doctype html><meta charset=utf-8><style>body{background:#202020;color:white;font:16px sans-serif;padding:20px}progress{width:100%;accent-color:#b62525}</style><div id="label">'+t("Preparing conversion…","Подготовка…")+'</div><p><progress id="bar" max="100"></progress></p><button onclick="window.close()">'+t("Cancel","Отмена")+'</button>'));
    if(cancelled||panel.isDestroyed()||win.isDestroyed())return;
    if(disc){verifyDVD(disc);cancelStream();}
    const args=["-hide_banner","-loglevel","error","-nostdin","-n","-progress","pipe:1","-nostats",
      ...(disc?dvdArgs(disc):[]),"-i",source,"-map","0:"+info.videoStreamIndex,"-map","0:a?","-map_metadata","0","-map_chapters","0","-dn"];
    if(format==="mkv")args.push("-map","0:s?","-map","0:t?","-c","copy");
    else {
      for(const track of textTracks)args.push("-map","0:s:"+track.index);
      if(textTracks.length)args.push("-c:s",format==="mp4"?"mov_text":"webvtt");
    }
    if(format==="webm")args.push("-c:v","libvpx-vp9","-deadline","good","-cpu-used","4","-crf","30","-b:v","0","-c:a","libopus");
    else if(format==="mp4") {
      if(copyH264)args.push("-c:v","copy");
      else if(caps.h264Encoder==="libopenh264")args.push("-c:v","libopenh264","-b:v","4000k");
      else args.push("-c:v","libx264","-preset","veryfast","-crf","23");
      if(!copyH264)args.push("-pix_fmt","yuv420p");
      args.push("-c:a","aac","-movflags","+faststart");
    }
    args.push("-f",format==="mkv"?"matroska":format,output);
    await new Promise((resolve,reject)=>{
      child=spawn(binary("ffmpeg"),args,{stdio:["ignore","pipe","pipe"],env:codecEnvironment()});
      let pending="",last=-1;
      child.stdout.setEncoding("utf8");
      child.stdout.on("data",chunk=>{
        pending+=chunk;
        const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-4096);
        for(const line of lines){
          const match=/^out_time_us=(\d+)$/.exec(line);
          if(!match||!info.duration||panel.isDestroyed())continue;
          const percent=Math.min(99,Math.max(0,Math.floor(Number(match[1])/1e4/info.duration)));
          if(percent===last)continue;
          last=percent;
          panel.webContents.executeJavaScript("document.getElementById('bar').value="+percent+
            ";document.getElementById('label').textContent="+JSON.stringify(t("Converting: ","Конвертация: ")+percent+"%")).catch(()=>{});
        }
      });
      child.stderr.resume();
      child.once("error",reject);
      child.once("close",code=>code===0&&!cancelled?resolve():reject(Error("Conversion did not complete")));
    });
    if(cancelled)return;
    if(disc){
      verifyDVD(disc);
      const checked=await probe(output);
      if(!checked.hasVideo||!checked.duration)throw Error("Converted video could not be verified");
      if(cancelled||win.isDestroyed())return;
    }
    // Hard-link publication is atomic and fails if the target appeared meanwhile.
    await fs.promises.link(output,target);
    if(panel&&!panel.isDestroyed())panel.destroy();
    if(!win.isDestroyed())await dialog.showMessageBox(win,{type:"info",message:t("Conversion complete (100%)","Конвертация завершена (100%)"),detail:target});
  }catch(error){
    if(!cancelled&&!win.isDestroyed())await dialog.showMessageBox(win,{type:"error",message:t("Conversion failed","Ошибка конвертации"),detail:ru?"Не удалось создать выходной файл.":String(error.message).slice(0,250)});
  }finally{
    if(panel&&!panel.isDestroyed())panel.destroy();
    if(temp)await fs.promises.rm(temp,{recursive:true,force:true}).catch(()=>{});
    exportBusy=false;
  }
}
// Ripping uses the already granted physical CD only. No renderer path input.
function audioCDRipFormats(){
 return [
  ["flac","flac","flac"],["wav","pcm_s16le","wav"],["mp3","libmp3lame","mp3"],
  ["aac","aac","adts"],["m4a","aac","ipod"],["opus","libopus","ogg"],
  ["ogg","libvorbis","ogg"],["alac.m4a","alac","ipod"],["wv","wavpack","wv"]
 ];
}
function cdRipCodecArgs(ext){
 if(["mp3","aac","m4a"].includes(ext))return ["-b:a","192k"];
 if(ext==="opus")return ["-b:a","128k"];
 if(ext==="ogg")return ["-q:a","5"];
 return [];
}
async function ripAudioCD(win,id,language){
 if(exportBusy||win.isDestroyed())return false;
 exportBusy=true;
 const t=(en,ru)=>language==="ru"?ru:en;
 let panel,child,temp,cancelled=false,finished=0;
 try{
  const source=await resolvePlaybackSource({kind:"dvd",id});if(!source.audioCD)throw Error("Open an audio CD first");
  if(session?.dvd?.id===id)cancelStream();
  const raw=await readCDText(source);
  if(source.cdTocId&&source.cdTocId!==raw.tocId)throw Error("The disc has changed or could not be identified. Reopen the audio CD.");
  let info=mergeCDText(await probe(source),raw);if(source.cdOnlineChoice&&source.cdTocId===raw.tocId)info=mergeOnlineCD(info,source.cdOnlineChoice,raw);const tracks=info.cdTracks||[];
  if(!tracks.length)throw Error("No readable audio CD tracks");
  const select=await dialog.showMessageBox(win,{type:"question",message:t("Choose tracks to rip","Выберите дорожки для извлечения"),buttons:[t("Entire disc","Весь диск"),...tracks.map(track=>cdTrackStem(track)),t("Cancel","Отмена")],cancelId:tracks.length+1,defaultId:0,noLink:true});
  if(select.response>tracks.length)return false;
  const chosen=select.response===0?tracks:[tracks[select.response-1]];
  const formats=audioCDRipFormats();
  const f=await dialog.showMessageBox(win,{type:"question",message:t("Choose audio format","Выберите формат звука"),buttons:[...formats.map(v=>v[0]==="alac.m4a"?"ALAC (M4A)":v[0]==="m4a"?"AAC (M4A)":v[0]==="ogg"?"Vorbis (OGG)":v[0]==="wv"?"WavPack":v[0].toUpperCase()),t("Cancel","Отмена")],cancelId:formats.length,defaultId:0,noLink:true});
  if(f.response>=formats.length)return false;
  const [ext,encoder,container]=formats[f.response];
  const dest=await dialog.showOpenDialog(win,{title:t("Choose output folder","Выберите папку назначения"),properties:["openDirectory","createDirectory"]});
  if(dest.canceled||!dest.filePaths[0])return false;
  const root=dest.filePaths[0];temp=await fs.promises.mkdtemp(path.join(root,".dk-cd-"));
  panel=new BrowserWindow({parent:win,modal:true,width:390,height:190,resizable:false,title:t("Rip audio CD","Извлечение аудиодиска"),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  panel.setMenu(null);
  panel.on("close",()=>{cancelled=true;if(child){const active=child;active.kill("SIGTERM");const timer=setTimeout(()=>{if(active.exitCode===null)active.kill("SIGKILL");},2000);timer.unref?.();}});
  await panel.loadURL("data:text/html;charset=utf-8,"+encodeURIComponent('<!doctype html><meta charset=utf-8><style>body{background:#202020;color:white;font:16px sans-serif;padding:20px}progress{width:100%;accent-color:#b62525}</style><div id="label"></div><p><progress id="bar" max="100"></progress></p><button onclick="window.close()">'+t("Cancel","Отмена")+'</button>'));
  for(const track of chosen){
   if(cancelled||win.isDestroyed())break;
   verifyDVD(source);await verifyAudioCDIdentity(source);
   const duration=track.end-track.start,stem=cdTrackStem(track);
   const suffix=ext==="alac.m4a"?"m4a":ext;
   const output=path.join(temp,stem+"."+suffix),target=path.join(root,stem+"."+suffix);
   if(fs.existsSync(target))throw Error("Output already exists");
   const args=["-hide_banner","-loglevel","error","-nostdin","-n","-progress","pipe:1","-nostats",...dvdArgs(source),"-ss",String(track.start),"-i",source.path,"-t",String(duration),"-map","0:a:0","-vn","-c:a",encoder,...cdRipCodecArgs(ext),"-metadata","track="+track.number+"/"+tracks.length,...(track.title?["-metadata","title="+track.title]:[]),...(track.artist?["-metadata","artist="+track.artist]:[]),...(info.discMetadata?.title?["-metadata","album="+info.discMetadata.title]:[]),...(info.discMetadata?.artist?["-metadata","album_artist="+info.discMetadata.artist]:[]),...(track.genre||info.discMetadata?.genre?["-metadata","genre="+(track.genre||info.discMetadata.genre)]:[]),...(track.composer||info.discMetadata?.composer?["-metadata","composer="+(track.composer||info.discMetadata.composer)]:[]),...(track.songwriter||info.discMetadata?.songwriter?["-metadata","lyricist="+(track.songwriter||info.discMetadata.songwriter)]:[]),...(track.arranger||info.discMetadata?.arranger?["-metadata","arranger="+(track.arranger||info.discMetadata.arranger)]:[]),...(source.cdOnlineChoice?.date?["-metadata","date="+source.cdOnlineChoice.date]:[]),"-f",container,output];
   await new Promise((resolve,reject)=>{
    child=spawn(binary("ffmpeg"),args,{stdio:["ignore","pipe","pipe"],env:codecEnvironment()});
    let pending="";
    child.stdout.setEncoding("utf8");child.stdout.on("data",chunk=>{
     pending+=chunk;const lines=pending.split(/\r?\n/);pending=lines.pop().slice(-4096);
     for(const line of lines){const match=/^out_time_us=(\d+)$/.exec(line);if(!match||panel.isDestroyed())continue;const percent=Math.min(99,Math.floor(100*(finished+Math.min(1,Number(match[1])/1e6/duration))/chosen.length));panel.webContents.executeJavaScript("document.getElementById('bar').value="+percent+";document.getElementById('label').textContent="+JSON.stringify(t("Extracting track ","Извлечение дорожки ")+track.number+" · "+percent+"%")).catch(()=>{});}
    });child.stderr.resume();child.once("error",reject);child.once("close",code=>{child=null;code===0&&!cancelled?resolve():reject(Error("Audio extraction did not complete"));});
   });
   if(cancelled)break;
   await verifyAudioCDIdentity(source);
   if(cancelled)break;
   await fs.promises.link(output,target);finished++;await fs.promises.unlink(output);
  }
  if(!cancelled&&!win.isDestroyed())await dialog.showMessageBox(win,{type:"info",message:t("Audio CD extraction complete","Извлечение аудиодиска завершено"),detail:String(finished)});
  return !cancelled;
 }catch(error){if(!cancelled&&!win.isDestroyed())await dialog.showMessageBox(win,{type:"error",message:t("Audio CD extraction failed","Не удалось извлечь аудиодиск"),detail:t("Completed tracks: ","Готовых дорожек: ")+finished});return false;}
 finally{if(panel&&!panel.isDestroyed())panel.destroy();if(temp)await fs.promises.rm(temp,{recursive:true,force:true}).catch(()=>{});exportBusy=false;}
}
function attachExport(win,contents){
  // Preserve existing menu and icons; Ctrl+Shift+E is desktop-only.
  contents.on("before-input-event",(event,input)=>{
    if(input.type==="keyDown"&&input.control&&input.shift&&!input.alt&&String(input.key).toLowerCase()==="e"){
      event.preventDefault();if(!input.isAutoRepeat)void exportVideo(win);
    }
  });
}

// Black-frame transitions are candidate boundaries, never proof of ads.
let commercialBusy=false,commercialProcess=null;
async function commercialCandidates(source){
 const file=selectedFile(source);if(commercialBusy)throw Error("Commercial analysis already running");
 commercialBusy=true;
 try{
  const info=await probe(file);if(!info.hasVideo||!info.duration||info.duration>8*3600)throw Error("Unsupported recording duration");
  return await new Promise((resolve,reject)=>{
   const child=spawn(binary("ffmpeg"),["-hide_banner","-nostdin","-v","info","-protocol_whitelist","file,pipe","-i",file,"-an","-vf","scale=320:-2,blackdetect=d=0.25:pix_th=0.10:pic_th=0.96","-f","null","-"],{env:codecEnvironment(),stdio:["ignore","ignore","pipe"]});commercialProcess=child;
   let pending="",points=[],finished=false;
   const finish=(error,rows)=>{if(finished)return;finished=true;clearTimeout(timer);if(commercialProcess===child)commercialProcess=null;error?reject(error):resolve(rows);};
   const timer=setTimeout(()=>{child.kill("SIGKILL");finish(Error("Commercial analysis timed out"));},600000);
   child.stderr.on("data",chunk=>{
    pending+=chunk.toString("utf8");const lines=pending.split(/[\r\n]+/);pending=lines.pop().slice(-4096);
    for(const line of lines){const m=/black_start:([0-9.]+)\s+black_end:([0-9.]+)\s+black_duration:([0-9.]+)/.exec(line);if(m&&points.length<3000){const at=(+m[1]+ +m[2])/2;if(at>5&&at<info.duration-5)points.push(at);}}
   });
   child.once("error",e=>finish(e));child.once("close",code=>{
    if(code!==0)return finish(Error("Commercial analysis failed"));
    const rows=[];for(let i=1;i<points.length;i++){const start=points[i-1],end=points[i],length=end-start;if(length>=15&&length<=180&&Math.abs(length-Math.round(length/15)*15)<=2.5)rows.push({start:Math.round(start*10)/10,end:Math.round(end*10)/10});}
    finish(null,rows.slice(0,60));
   });
  });
 }finally{commercialBusy=false;}
}
// Bounded local thumbnails, separate from the active playback process.
let previewProcess=null,previewSequence=0;
const previewCache=new Map();
function cancelPreview(){previewSequence++;if(previewProcess){previewProcess.kill("SIGKILL");previewProcess=null;}}
async function previewFrame(source,seconds){
 const ticket=++previewSequence;
 if(previewProcess){previewProcess.kill("SIGKILL");previewProcess=null;}
 if(!Number.isFinite(seconds)||seconds<0||seconds>7*86400)throw Error("Invalid preview position");
 const file=selectedFile(source),stat=fs.statSync(file),info=await probe(file);
 if(ticket!==previewSequence||!info.hasVideo||!info.duration)return null;
 const sequence=info.imageSequence?sequencePlan(file):null;
 const at=sequence?sequenceInput(sequence,seconds).position:Math.min(Math.max(0,info.duration-.25),Math.floor(seconds/2)*2);
 const key=JSON.stringify([file,stat.size,stat.mtimeMs,at,info.videoStreamIndex]);
 if(!sequence&&previewCache.has(key)){const hit=previewCache.get(key);previewCache.delete(key);previewCache.set(key,hit);return hit;}
 return new Promise((resolve,reject)=>{
  const child=spawn(binary("ffmpeg"),["-hide_banner","-nostdin","-v","error","-protocol_whitelist","file,pipe",...(sequence?sequenceInput(sequence,at).args:["-ss",String(at),"-i",file]),"-map","0:"+info.videoStreamIndex,"-frames:v","1","-an","-sn","-vf","scale=240:144:force_original_aspect_ratio=decrease:force_divisible_by=2","-c:v","mjpeg","-q:v","5","-f","image2pipe","pipe:1"],{env:codecEnvironment(),stdio:["ignore","pipe","ignore"]});
  previewProcess=child;let size=0,done=false;const chunks=[];
  const finish=(err,result)=>{if(done)return;done=true;clearTimeout(timer);if(previewProcess===child)previewProcess=null;err?reject(err):resolve(result);};
  const timer=setTimeout(()=>{child.kill("SIGKILL");finish(null,null);},6000);
  child.stdout.on("data",chunk=>{size+=chunk.length;if(size>160*1024){child.kill("SIGKILL");finish(null,null);}else chunks.push(chunk);});
  child.once("error",e=>finish(e));child.once("close",code=>{
   if(done)return;
   if(code!==0||ticket!==previewSequence||size<4)return finish(null,null);
   const bytes=Buffer.concat(chunks,size);if(bytes[0]!==255||bytes[1]!==216)return finish(null,null);
   const result={at,base64:bytes.toString("base64")};if(!sequence)previewCache.set(key,result);while(previewCache.size>48)previewCache.delete(previewCache.keys().next().value);finish(null,result);
  });
 });
}
// Same-user private control socket, separate from receiver network endpoints.
function broadcastSocketPath(){
 const root=path.join(os.tmpdir(),"dk-kinehall-broadcast-"+process.getuid()+"-"+crypto.createHash("sha256").update(app.getPath("userData")).digest("hex").slice(0,24));
 try{fs.mkdirSync(root,{mode:0o700});}catch(error){if(error.code!=="EEXIST")throw error;}
 const stat=fs.lstatSync(root);
 if(!stat.isDirectory()||stat.uid!==process.getuid()||(stat.mode&0o077))throw Error("Unsafe broadcast control directory");
 return path.join(root,"control.sock");
}
function workerRequest(action,payload={},timeout=120000){
 const body=JSON.stringify({version:1,action,payload});
 if(Buffer.byteLength(body)>8*1024*1024)return Promise.reject(Error("Broadcast request too large"));
 return new Promise((resolve,reject)=>{
  const request=http.request({socketPath:broadcastSocketPath(),path:"/control",method:"POST",headers:{"Content-Type":"application/json","Content-Length":Buffer.byteLength(body)}},response=>{
   let raw="";response.setEncoding("utf8");
   response.on("data",chunk=>{raw+=chunk;if(raw.length>2*1024*1024)request.destroy(Error("Broadcast response too large"));});
   response.once("error",reject);
   response.once("end",()=>{try{const row=JSON.parse(raw);if(response.statusCode!==200||row.version!==1||row.ok!==true)throw Error(row.error||"Broadcast worker request failed");resolve(row.value);}catch(error){reject(error);}});
  });
  request.once("error",reject);request.setTimeout(timeout,()=>request.destroy(Error("Broadcast worker timed out")));request.end(body);
 });
}
let workerStarting=null,workerChild=null;
async function ensureBroadcastWorker(){
 if(workerStarting)return workerStarting;
 workerStarting=(async()=>{
  try{return await workerRequest("ping",{},1500);}catch(error){
   if(!["ENOENT","ECONNREFUSED"].includes(error.code))throw error;
  }
  const socket=broadcastSocketPath();
  if(!workerChild){
   try{const st=fs.lstatSync(socket);if(!st.isSocket()||st.uid!==process.getuid())throw Error("Unsafe broadcast socket");fs.unlinkSync(socket);}catch(error){if(error.code!=="ENOENT")throw error;}
   const child=nativeSpawn(process.execPath,[__filename,"--dk-kinehall-broadcast-worker",app.getPath("userData")],{detached:true,stdio:"ignore",env:{...process.env,ELECTRON_RUN_AS_NODE:"1"}});
   workerChild=child;
   const clear=()=>{if(workerChild===child)workerChild=null;};
   child.once("error",clear);child.once("exit",clear);child.unref();
  }
  for(let i=0;i<50;i++){
   try{return await workerRequest("ping",{},1000);}catch(error){if(!["ENOENT","ECONNREFUSED"].includes(error.code))throw error;}
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error("Background broadcast worker unavailable");
 })();
 try{return await workerStarting;}finally{workerStarting=null;}
}
async function broadcastCommand(action,payload){
 await ensureBroadcastWorker();
 return workerRequest(action,payload);
}
function startScheduledBroadcastWorker(){
 if(fs.existsSync(broadcastSchedulePath()))void ensureBroadcastWorker().catch(error=>console.warn("DK Kinehall broadcast worker:",error.message));
}
let workerPreparing=false,workerClosing=false;
async function dispatchBroadcastWorker(action,payload){
 if(workerClosing)throw Error("Broadcast worker stopping");
 switch(action){
  case "ping":return {running:true,version:1};
  case "status":return broadcastSnapshot();
  case "list":return listBroadcasts();
  case "stop":return stopBroadcast();
  case "manage":return manageBroadcast(payload.id,payload.action);
  case "start":return startBroadcast(payload.source,payload.options);
  case "create":
   if(!Array.isArray(payload.extra))throw Error("Invalid broadcast playlist");
   if(workerPreparing)throw Error("Broadcast preparation already running");
   workerPreparing=true;
   try{return await createBroadcastChannel(payload.source,payload.options,payload.extra,()=>!workerClosing);}
   finally{workerPreparing=false;}
  default:throw Error("Unknown broadcast control command");
 }
}
function runBroadcastWorker(){
 if(process.platform!=="linux"||!path.isAbsolute(app.getPath("userData")||""))throw Error("Invalid worker environment");
 const socket=broadcastSocketPath();
 const control=http.createServer((req,res)=>{
  if(workerClosing||req.method!=="POST"||req.url!=="/control"){res.writeHead(404);res.end();return;}
  const reply=(code,value)=>{if(!res.destroyed){res.writeHead(code,{"Content-Type":"application/json"});res.end(JSON.stringify(value));}};
  let bytes=0;const chunks=[];
  req.on("data",chunk=>{bytes+=chunk.length;if(bytes>8*1024*1024)req.destroy();else chunks.push(chunk);});
  req.once("error",()=>{});
  req.once("end",async()=>{
   try{
    const row=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(row.version!==1||typeof row.action!=="string"||!row.payload||typeof row.payload!=="object")throw Error("Invalid broadcast command");
    const value=await dispatchBroadcastWorker(row.action,row.payload);reply(200,{version:1,ok:true,value});
   }catch(error){reply(400,{version:1,ok:false,error:String(error.message||error).slice(0,300)});}
  });
 });
 control.maxConnections=16;control.requestTimeout=120000;control.headersTimeout=10000;
 let socketIdentity=null;
 const shutdown=()=>{
  if(workerClosing)return;workerClosing=true;
  stopAllBroadcasts();
  for(const child of workerChildren)try{child.kill("SIGTERM");}catch(_){}
  control.close();control.closeAllConnections?.();
  const end=()=>{
   for(const child of workerChildren)try{child.kill("SIGKILL");}catch(_){}
   try{const st=fs.lstatSync(socket);if(socketIdentity&&st.ino===socketIdentity.ino&&st.dev===socketIdentity.dev)fs.unlinkSync(socket);}catch(_){}
   process.exit(0);
  };
  if(!workerChildren.size)return end();
  setTimeout(end,1500);
 };
 process.once("SIGTERM",shutdown);process.once("SIGINT",shutdown);
 control.once("error",error=>{console.error(error.message);process.exitCode=1;});
 control.listen(socket,()=>{
  fs.chmodSync(socket,0o600);socketIdentity=fs.lstatSync(socket);
  restoreBroadcastSchedules();
 });
}
function install(win,contents=win?.webContents) {
  if(!contents)throw new Error("A DK Kinehall player view is required");
  if(playerContents!==contents){closeContinuousDisc();closeNativeQueue();closeDVDVM();closeExternalAudio();}
  playerContents=contents;
  contents.once("destroyed",()=>{if(continuousDisc?.owner===contents)closeContinuousDisc();if(nativeQueue?.owner===contents)closeNativeQueue();if(dvdVM?.owner===contents)closeDVDVM();if(externalAudioJob?.owner===contents)closeExternalAudio();});
  attachExport(win,contents);
  // Re-opened Player windows must reconnect to the same IPC service.
  if(installed){
    if(windowRef&&!windowRef.isDestroyed()&&windowRef!==win)
      throw new Error("A native decoder is already attached to another player");
    windowRef=win;
    try{startScheduledBroadcastWorker();}catch(error){console.warn("DK Kinehall broadcast startup:",error.message);}
    win.once("closed",()=>{closeContinuousDisc();closeNativeQueue();closeExternalAudio();closeDigital();cancelStream();server?.close();server=null;windowRef=null;});
    return;
  }
  installed=true;windowRef=win;
  ipcMain.handle("dk-codec:export",async(event,language)=>{
    if(!onlyWindow(event))throw Error("Rejected export request");
    await exportVideo(windowRef,language==="ru"?"ru":"en");
    return true;
  });
  ipcMain.handle("dk-codec:status",async event=>
    onlyWindow(event)?status():{ready:false});
  ipcMain.handle("dk-codec:broadcast-start",async(event,source,options)=>{
    if(!onlyWindow(event))throw Error("Rejected stream request");
    const resolved=await resolveSource(source,checkVideo);
    if(!onlyWindow(event))throw Error("Player closed");
    return broadcastCommand("start",{source:resolved,options});
  });
  let preparingBroadcast=false;
  ipcMain.handle("dk-codec:broadcast-channel-create",async(event,source,options,extra=[])=>
  {
    if(!onlyWindow(event)||!Array.isArray(extra)||preparingBroadcast)throw Error("Rejected broadcast request");
    let bytes=2;
    for(const entry of extra){
      if(typeof entry!=="string"&&(!entry||typeof entry!=="object"||typeof entry.path!=="string"||typeof entry.id!=="string"))throw Error("Invalid media selection");
      bytes+=Buffer.byteLength(typeof entry==="string"?entry:entry.path,"utf8")+128;
      checkBroadcastPlaylistBudget(bytes);
    }
    preparingBroadcast=true;
    const stillOpen=()=>onlyWindow(event);
    try{
      const resolved=await resolveSource(source,checkVideo),files=[];
      for(const entry of extra){
        if(!stillOpen())throw Error("Player closed");
        files.push(await resolveSource(entry,checkVideo));
        if(files.length%64===0)await new Promise(resolve=>setImmediate(resolve));
      }
      if(!stillOpen())throw Error("Player closed");
      return await broadcastCommand("create",{source:resolved,options,extra:files});
    }finally{preparingBroadcast=false;}
  });
  ipcMain.handle("dk-codec:broadcast-channel-list",event=>onlyWindow(event)?broadcastCommand("list",{}):[]);
  ipcMain.handle("dk-codec:broadcast-channel-action",(event,id,action)=>{if(!onlyWindow(event))throw Error("Rejected broadcast request");return broadcastCommand("manage",{id,action});});
  ipcMain.handle("dk-codec:broadcast-status",event=>onlyWindow(event)?broadcastCommand("status",{}):{phase:"idle"});
  ipcMain.handle("dk-codec:broadcast-stop",event=>onlyWindow(event)?broadcastCommand("stop",{}):{phase:"idle"});
  ipcMain.handle("dk-codec:display-hdr",async event=>{if(!onlyWindow(event))throw Error("Rejected display diagnostics");return displayHDRDiagnostics();});
  ipcMain.handle("dk-codec:native-queue-start",nativeQueueStart);
  ipcMain.handle("dk-codec:native-queue-control",nativeQueueControl);
  ipcMain.handle("dk-codec:native-queue-cancel",event=>{if(onlyWindow(event)&&nativeQueue?.owner===event.sender)closeNativeQueue();return true;});
  ipcMain.handle("dk-codec:digital-devices",async event=>{if(!onlyWindow(event))throw Error("Rejected digital output request");return digitalDevices();});
  ipcMain.handle("dk-codec:digital-route",async(event,device,codec)=>{if(!onlyWindow(event))throw Error("Rejected digital output request");return digitalReceiverRoute(String(device),String(codec));});
  ipcMain.handle("dk-codec:digital-start",async(event,source,device,index,position)=>{if(!onlyWindow(event))throw Error("Rejected digital output request");return digitalStart(source,device,index,position);});
  ipcMain.handle("dk-codec:digital-sync",async(event,id,position,paused,forced)=>{if(!onlyWindow(event))throw Error("Rejected digital output request");return digitalSync(id,position,paused,forced===true);});
  ipcMain.handle("dk-codec:digital-stop",(event,id)=>{if(onlyWindow(event)&&digitalSession?.id===id)closeDigital();return true;});
  ipcMain.handle("dk-codec:digital-audio",async event=>{
    if(!onlyWindow(event))throw Error("Rejected digital audio request");
    return digitalAudioDiagnostics();
  });
  ipcMain.handle("dk-codec:dvd-select",async(event,kind,title,chapter,angle,language)=>{
    if(!onlyWindow(event))throw Error("Rejected DVD request");
    return selectDVD(windowRef,kind,title,chapter,angle,language);
  });
  ipcMain.handle("dk-codec:disc-export",async(event,id,language)=>{
    if(!onlyWindow(event))throw Error("Rejected disc export request");
    return exportVideo(windowRef,language==="ru"?"ru":"en",String(id));
  });
  ipcMain.handle("dk-codec:cd-rip",async(event,id,language)=>{
    if(!onlyWindow(event))throw Error("Rejected CD request");
    return ripAudioCD(windowRef,String(id),language==="ru"?"ru":"en");
  });
  ipcMain.handle("dk-codec:continuous-disc-probe",continuousDiscProbe);
  ipcMain.handle("dk-codec:system-bluray-capabilities",(event,id)=>systemBlurayCapabilities(event,String(id)));
  ipcMain.handle("dk-codec:continuous-disc-start",continuousDiscStart);
  ipcMain.handle("dk-codec:continuous-file-start",continuousFileStart);
  ipcMain.handle("dk-codec:continuous-memory-probe",continuousMemoryProbe);
  ipcMain.handle("dk-codec:continuous-file-information",continuousFileInformation);
  ipcMain.handle("dk-codec:continuous-memory-start",continuousMemoryStart);
  ipcMain.handle("dk-codec:continuous-memory-frame",continuousMemoryFrame);
  ipcMain.handle("dk-codec:continuous-disc-control",continuousDiscControl);
  ipcMain.handle("dk-codec:continuous-disc-cancel",event=>{if(onlyWindow(event)&&(!continuousDisc||continuousDisc.owner===event.sender))closeContinuousDisc();return true;});
  ipcMain.handle("dk-codec:dvd-vm",dvdVMCommand);
  ipcMain.handle("dk-codec:dvd-menu-list",async(event,id)=>{if(!onlyWindow(event))throw Error("Rejected DVD request");return dvdMenuList(String(id));});
  ipcMain.handle("dk-codec:dvd-menu-preview",async(event,id,menu,language)=>{
    if(!onlyWindow(event))throw Error("Rejected DVD request");
    return previewDVDMenu(windowRef,String(id),menu,language==="ru"?"ru":"en");
  });
  ipcMain.handle("dk-codec:bluray-capabilities",async(event,id)=>{if(!onlyWindow(event))throw Error("Rejected Blu-ray request");return blurayCapabilities(String(id));});
  ipcMain.handle("dk-codec:bluray-directory",async(event,id)=>{if(!onlyWindow(event))throw Error("Rejected Blu-ray request");return blurayDirectory(String(id));});
  ipcMain.handle("dk-codec:bluray-change",async(event,id,playlist,chapter=1,angle=1)=>{
    if(!onlyWindow(event))throw Error("Rejected Blu-ray request");
    return changeBluray(windowRef,String(id),playlist,chapter,angle);
  });
  ipcMain.handle("dk-codec:dvd-change",async(event,id,title,chapter,angle)=>{
    if(!onlyWindow(event))throw Error("Rejected DVD request");
    return changeDVD(windowRef,id,title,chapter,angle);
  });
  ipcMain.handle("dk-codec:commercial-candidates",async(event,localPath)=>{
    if(!onlyWindow(event))throw Error("Rejected commercial analysis");return commercialCandidates(await resolveSource(localPath,checkVideo));
  });
  ipcMain.handle("dk-codec:preview-frame",async(event,localPath,seconds)=>{
    if(!onlyWindow(event))throw Error("Rejected preview request");return previewFrame(await resolveSource(localPath,checkVideo),seconds);
  });
  ipcMain.handle("dk-codec:preview-cancel",event=>{if(onlyWindow(event))cancelPreview();return true;});
  ipcMain.handle("dk-codec:probe",async(event,localPath)=>{
    if(!onlyWindow(event))throw new Error("Rejected media request");
    return probe(await resolvePlaybackSource(localPath));
  });
  ipcMain.handle("dk-codec:adjacent-frame",async(event,localPath,position,direction)=>{
    if(!onlyWindow(event))throw Error("Rejected frame request");
    return adjacentFrame(await resolveSource(localPath,checkVideo),position,direction);
  });
  ipcMain.handle("dk-codec:sidecar-subtitle",async(event,localPath)=>{
    if(!onlyWindow(event))throw Error("Rejected adjacent subtitle request");
    const resolved=selectedFile(await resolveSource(localPath,checkVideo));
    return readAdjacentSubtitle(resolved);
  });
  ipcMain.handle("dk-codec:external-audio-prepare",prepareExternalAudio);
  ipcMain.handle("dk-codec:external-audio-release",(event,request)=>{
    if(onlyWindow(event)&&externalAudioJob?.owner===event.sender&&externalAudioJob.request===request)closeExternalAudio();
  });
  ipcMain.handle("dk-codec:subtitle-vtt",async(event,localPath,index,page="subtitle")=>{
    if(!onlyWindow(event))throw new Error("Rejected subtitle request");
    return subtitleVtt(await resolveSource(localPath,checkVideo),index,page);
  });
  ipcMain.handle("dk-codec:teletext-cache",(event,token,page,sub)=>{
    if(!onlyWindow(event)||typeof token!=="string"||session?.token!==token||!session.teletextCache)return null;
    const c=session.teletextCache;
    return {page:session.liveTeletext.page,ended:c.ended,rows:c.rows.slice(-64),broadcast:broadcastTeletextSnapshot(session.broadcastTeletext,typeof page==="string"&&/^[1-8][0-9]{2}$/.test(page)?page:"100",typeof sub==="string"&&/^[0-9a-f]{4}$/.test(sub)?sub:"")};
  });
  ipcMain.handle("dk-codec:stream-status",(event,token)=>{
    if(!onlyWindow(event)||!session||!(session.network?session.networkToken===token:session.token===token))return null;
    return {hardware:session.hardwareMode,hardwareFallback:session.hardwareFallback,decoderStalled:session.decoderStalled,speed:session.decodeSpeed,encoder:session.encodeMode||null,videoCopied:session.copyVideo===true};
  });
  ipcMain.handle("dk-codec:start",async(event,localPath,offset,format,audioIndex,frameStep,deinterlace,smoothing,subtitleIndex=-1,hardwareEnabled=true,hdrMode="off",restorationMode="off",spatialOptions=null,audioAdvanceMs=0,styledOptions=null,videoIndex=0)=>{
    if(!onlyWindow(event))throw new Error("Rejected media request");
    const style=styledOptions&&typeof styledOptions==="object"?{delay:Number(styledOptions.delay),rate:Number(styledOptions.rate),teletextPage:styledOptions.teletextPage,teletextText:styledOptions.teletextText===true,teletextBrowse:styledOptions.teletextBrowse===true,external:subtitleIndex===-2?await resolveSource(styledOptions.external,checkVideo):null}:null;
    return start(await resolvePlaybackSource(localPath),
      offset,format,audioIndex,frameStep===true,deinterlaceModes.includes(deinterlace)?deinterlace:"off",
      ["auto","23.976","24","25","29.97","30","50","59.94","60","120"].includes(smoothing)?smoothing:"off",Number.isInteger(subtitleIndex)?subtitleIndex:-1,hardwareEnabled!==false,hdrModes.includes(hdrMode)?hdrMode:"off",restorationModes.includes(restorationMode)?restorationMode:"off",spatialOptions&&typeof spatialOptions==="object"?{mode:spatialOptions.mode,yaw:spatialOptions.yaw,pitch:spatialOptions.pitch,fov:spatialOptions.fov}:null,audioAdvanceMs,style,Number.isInteger(videoIndex)?videoIndex:0);
  });
  ipcMain.handle("dk-codec:stop",async event=>{
    if(!onlyWindow(event))return;
    cancelStream();return true;
  });
  win.once("closed",()=>{closeContinuousDisc();closeNativeQueue();closeExternalAudio();closeDigital();cancelStream();server?.close();server=null;windowRef=null;});
  app.once("before-quit",()=>{closeContinuousDisc();closeNativeQueue();closeExternalAudio();closeDVDVM();closeDigital();cancelPreview();commercialProcess?.kill("SIGKILL");dvdGrants.clear();cancelStream();server?.close();server=null;});
  // Scheduled broadcasting is optional; do not let startup failure prevent codec IPC registration.
  try{startScheduledBroadcastWorker();}catch(error){console.warn("DK Kinehall broadcast startup:",error.message);}
}
module.exports={install,startScheduledBroadcastWorker,closeContinuousDisc};
if(workerMode)runBroadcastWorker();
