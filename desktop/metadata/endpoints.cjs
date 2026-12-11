'use strict';
// Fixed, typed keyless provider endpoints. No renderer-facing URL input.
module.exports=function createEndpointTransport(request){
 if(typeof request!=="function")throw Error("Metadata request boundary required");
 function endpoint(provider,key){
  if(typeof key!=="string"||key.length>512)return null;
  let m;
  if(provider==="cinemeta"&&(m=/^(movie|series):(tt\d{6,11})$/.exec(key)))return "https://v3-cinemeta.strem.io/meta/"+m[1]+"/"+m[2]+".json";
  if(provider==="tvmaze"&&(m=/^series:([1-9]\d{0,11})$/.exec(key)))return "https://api.tvmaze.com/shows/"+m[1];
  if(provider==="tvmaze"&&(m=/^episode:([1-9]\d{0,11}):(\d{1,4}):([1-9]\d{0,3})$/.exec(key)))return "https://api.tvmaze.com/shows/"+m[1]+"/episodebynumber?season="+m[2]+"&number="+m[3];
  return null;
 }
 async function transport({provider,key,signal}){
  if(signal?.aborted)return {status:499};
  const url=endpoint(provider,key);
  if(!url)return {status:400};
  const response=await request(url,"json",signal);
  if(signal?.aborted)return {status:499};
  if(!response||!Number.isInteger(response.status))return {status:502};
  if(!response.ok)return {status:response.status,retryAfterMs:response.retryAfterMs};
  if(response.status!==200||typeof response.text!=="string"||response.text.length>3*1024*1024)return {status:502};
  try{const data=JSON.parse(response.text);return data&&typeof data==="object"&&!Array.isArray(data)?{status:200,data}:{status:502};}catch(_){return {status:502};}
 }
 return Object.freeze({endpoint,transport});
};
