(()=>{"use strict";
const designs={
mountain:["Mountain sunset","#273f63",'<circle cx="78" cy="24" r="13" fill="#f5ca78"/><path d="M0 82 28 29 53 67 76 36 100 82V100H0Z" fill="#a6becb"/><path d="M0 87 32 55 64 88 100 60V100H0Z" fill="#355d4c"/>'],
cat:["Cat","#202020",'<g transform="translate(6 6) scale(3.6666667)"><path fill="#fff" fill-rule="evenodd" d="M4 2 9 6 Q12 5 15 6 L20 2 21 11 Q23 14 21 18 Q18 22 12 22 Q6 22 3 18 Q1 14 3 11 Z M6 12 A1.5 1.5 0 1 0 9 12 A1.5 1.5 0 1 0 6 12 Z M15 12 A1.5 1.5 0 1 0 18 12 A1.5 1.5 0 1 0 15 12 Z M10 16 H14 L12 18 Z"/></g>'],
fox:["Fox","#202020",'<g transform="translate(6 6) scale(3.6666667)"><path fill="#fff" fill-rule="evenodd" d="M2 2 L10 7 Q12 6 14 7 L22 2 20 13 Q18 18 12 22 Q6 18 4 13 Z M5.5 11.5 L10 14 L7.5 15 Z M18.5 11.5 L14 14 L16.5 15 Z M10 19 H14 L12 21 Z"/></g>'],
elephant:["Elephant","#202020",'<g transform="translate(6 6) scale(3.6666667)"><path fill="#fff" fill-rule="evenodd" d="M12 4 C8 1 1 2 1 9 C1 15 4 18 7 15 L9 13 V17 C9 22 13 24 17 21 L19 18 16 17 C14 20 12 20 12 17 V12 L15 15 C20 18 23 13 23 9 C23 2 16 1 12 4 Z M6 8 A1.4 1.4 0 1 0 8.8 8 A1.4 1.4 0 1 0 6 8 Z M15.2 8 A1.4 1.4 0 1 0 18 8 A1.4 1.4 0 1 0 15.2 8 Z"/></g>'],
space:["Space explorer","#192647",'<circle cx="16" cy="23" r="2" fill="#fff"/><circle cx="86" cy="17" r="3" fill="#fff"/><circle cx="50" cy="49" r="31" fill="#dce8ee"/><circle cx="50" cy="49" r="24" fill="#53769a"/><path d="M34 47Q48 29 66 38" stroke="#bde3ec" stroke-width="5" fill="none"/><path d="M23 90Q50 66 77 90V100H23Z" fill="#b4c4da"/>'],
ocean:["Ocean","#21577c",'<circle cx="76" cy="21" r="12" fill="#f4d39b"/><path d="M0 53Q20 36 40 53T80 53T120 53V100H0Z" fill="#3293ad"/><path d="M0 70Q20 53 40 70T80 70T120 70V100H0Z" fill="#80cad3"/>'],
retro:["Retro television","#4b3569",'<path d="M34 16 50 30 68 13" stroke="#ffe7b3" stroke-width="4" fill="none"/><rect x="12" y="30" width="76" height="53" rx="9" fill="#edb76d"/><rect x="20" y="38" width="48" height="36" rx="6" fill="#244855"/><path d="M24 58 37 47 47 60 63 44" stroke="#91d5c7" stroke-width="3" fill="none"/><circle cx="78" cy="46" r="4" fill="#45364a"/><circle cx="78" cy="62" r="4" fill="#45364a"/>']};
const presets=Object.entries(designs).map(([id,[name]])=>({id:"preset:"+id,name}));
const animalKeys=new Set(["cat","fox","elephant"]);
const svgSource=d=>"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="'+d[1]+'"/>'+d[2]+'</svg>');
const catSrc=svgSource(designs.cat);
const isAnimal=row=>typeof row?.avatar==="string"&&row.avatar.startsWith("preset:")?animalKeys.has(row.avatar.slice(7)):!row?.avatar&&row?.id!=="owner";
function src(row){const a=row?.avatar;if(typeof a==="string"&&a.length<=200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(a))return a;const key=typeof a==="string"&&a.startsWith("preset:")?a.slice(7):row?.id==="owner"?"mountain":"cat",d=designs[key]||designs.mountain;return key==="cat"?catSrc:svgSource(d);}
let pending=null;function current(){if(!pending)pending=Promise.resolve().then(()=>window.DKLibraryBridge?.profiles("status")).then(r=>r?.profiles?.find(p=>p.id===r.activeId)||null).catch(()=>null);return pending;}
window.DKProfileAvatars=Object.freeze({presets,src,current,catSrc,isAnimal});
})();