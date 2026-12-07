(()=>{"use strict";
const designs={
mountain:["Mountain sunset","#273f63",'<circle cx="78" cy="24" r="13" fill="#f5ca78"/><path d="M0 82 28 29 53 67 76 36 100 82V100H0Z" fill="#a6becb"/><path d="M0 87 32 55 64 88 100 60V100H0Z" fill="#355d4c"/>'],
cat:["Cat","#190627",""],
fox:["Fox","#426b63",'<path d="M13 20 40 36H60L87 20 79 68 50 91 21 68Z" fill="#d7793b"/><path d="M19 59 50 79 81 59 50 91Z" fill="#f7dfbe"/><circle cx="35" cy="53" r="4" fill="#2a2929"/><circle cx="65" cy="53" r="4" fill="#2a2929"/><circle cx="50" cy="78" r="4" fill="#2a2929"/>'],
space:["Space explorer","#192647",'<circle cx="16" cy="23" r="2" fill="#fff"/><circle cx="86" cy="17" r="3" fill="#fff"/><circle cx="50" cy="49" r="31" fill="#dce8ee"/><circle cx="50" cy="49" r="24" fill="#53769a"/><path d="M34 47Q48 29 66 38" stroke="#bde3ec" stroke-width="5" fill="none"/><path d="M23 90Q50 66 77 90V100H23Z" fill="#b4c4da"/>'],
ocean:["Ocean","#21577c",'<circle cx="76" cy="21" r="12" fill="#f4d39b"/><path d="M0 53Q20 36 40 53T80 53T120 53V100H0Z" fill="#3293ad"/><path d="M0 70Q20 53 40 70T80 70T120 70V100H0Z" fill="#80cad3"/>'],
retro:["Retro television","#4b3569",'<path d="M34 16 50 30 68 13" stroke="#ffe7b3" stroke-width="4" fill="none"/><rect x="12" y="30" width="76" height="53" rx="9" fill="#edb76d"/><rect x="20" y="38" width="48" height="36" rx="6" fill="#244855"/><path d="M24 58 37 47 47 60 63 44" stroke="#91d5c7" stroke-width="3" fill="none"/><circle cx="78" cy="46" r="4" fill="#45364a"/><circle cx="78" cy="62" r="4" fill="#45364a"/>']};
const presets=Object.entries(designs).map(([id,[name]])=>({id:"preset:"+id,name}));
const catSrc="./assets/local-utility-art/profiles.webp?v=purplecat1";
function src(row){const a=row?.avatar;if(typeof a==="string"&&a.length<=200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(a))return a;const key=typeof a==="string"&&a.startsWith("preset:")?a.slice(7):row?.id==="owner"?"mountain":"cat",d=designs[key]||designs.mountain;if(key==="cat")return catSrc;return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="'+d[1]+'"/>'+d[2]+'</svg>');}
let pending=null;function current(){if(!pending)pending=Promise.resolve().then(()=>window.DKLibraryBridge?.profiles("status")).then(r=>r?.profiles?.find(p=>p.id===r.activeId)||null).catch(()=>null);return pending;}
window.DKProfileAvatars=Object.freeze({presets,src,current,catSrc});
})();