"use strict";
// Independent frame preload: the original packaged DKStandalone preload
// contains an older embedded Library bridge. Never expose arbitrary IPC.
if(process.isMainFrame&&location.protocol==="file:"&&location.pathname.endsWith("/library.html")){
 const {contextBridge,ipcRenderer}=require("electron");
 contextBridge.exposeInMainWorld("DKStudioMusicBridge",Object.freeze({
  studioMusicStatus:project=>ipcRenderer.invoke("dk-studio:music-status",String(project)),
  studioMusicStart:(project,brief)=>ipcRenderer.invoke("dk-studio:music-start",String(project),brief),
  studioMusicCancel:(project,id)=>ipcRenderer.invoke("dk-studio:music-cancel",String(project),String(id)),
  studioMusicSave:(project,id)=>ipcRenderer.invoke("dk-studio:music-save",String(project),String(id)),
  studioMusicRecordings:project=>ipcRenderer.invoke("dk-studio:music-recordings",String(project)),
  studioMusicPreview:(project,id)=>ipcRenderer.invoke("dk-studio:music-preview",String(project),String(id)),
  studioHybridOpen:project=>ipcRenderer.invoke("dk-studio:hybrid-open",String(project)),
  studioHybridAction:(project,scope,action,value,extra)=>ipcRenderer.invoke("dk-studio:hybrid-action",String(project),String(scope),String(action),value,extra),
  studioStemAction:(project,scope,action,value,extra)=>ipcRenderer.invoke("dk-studio:stem-action",String(project),String(scope),String(action),value,extra)
 }));
}
