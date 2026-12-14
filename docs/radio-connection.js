/* Pure internet radio connection-state and retry helpers. */
(function(root){"use strict";
function internetRadio(item){return !!(item?.kind==="network"&&item.radio===true&&!item.tvReplay&&(item.programme?.internet===true||String(item.radioStationId||"").startsWith("rb:")));}
function radioState({requested,stopped,ended,paused,ready,retrying,buffering,failed}){if(stopped)return "off";if(!requested)return failed?"disconnected":"off";if(retrying||ended)return "reconnecting";if(buffering||paused||ready<2)return "buffering";return "playing";}
function retryDelay(attempt){return Math.min(12000,1000*2**Math.max(0,Math.min(5,attempt-1)));}
const api={internetRadio,radioState,retryDelay};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKRadioConnection=api;
})(typeof globalThis==="object"?globalThis:this);
