/* DK Studio: experimental low-latency monophonic pitch monitor.
 * Dry capture is independent; this processor only feeds headphones. */
class DKLiveVocal extends AudioWorkletProcessor {
 constructor(options){
  super();
  const o=options.processorOptions||{};
  this.root=Number.isInteger(o.root)?Math.max(0,Math.min(11,o.root)):0;
  this.scale=["major","minor","chromatic"].includes(o.scale)?o.scale:"chromatic";
  this.strength=Math.max(0,Math.min(1,Number(o.strength)||0));
  this.ring=new Float32Array(Math.ceil(sampleRate*.25));this.write=0;this.count=0;
  this.span=Math.round(sampleRate*.035);this.base=Math.round(sampleRate*.008);
  this.stride=Math.max(1,Math.round(sampleRate/8000));this.window=Math.round(.045*sampleRate/this.stride);
  this.scratch=new Float32Array(this.window+Math.ceil(sampleRate/this.stride/75)+3);
  this.corr=new Float32Array(Math.ceil(sampleRate/this.stride/75)+3);
  this.next=0;this.phase=.25;this.ratio=1;this.goal=1;this.blend=0;
  this.port.onmessage=e=>{const p=e.data;if(!p||p.type!=="settings")return;
   if(Number.isInteger(p.root)&&p.root>=0&&p.root<=11)this.root=p.root;
   if(["major","minor","chromatic"].includes(p.scale))this.scale=p.scale;
   if(Number.isFinite(p.strength))this.strength=Math.max(0,Math.min(1,p.strength));
  };
 }
 read(delay){
  const size=this.ring.length,x=this.write-1-delay,i=Math.floor(x),f=x-i;
  return this.ring[(i%size+size)%size]*(1-f)+this.ring[((i+1)%size+size)%size]*f;
 }
 estimate(){
  const sr=sampleRate/this.stride,lo=Math.floor(sr/600),hi=Math.ceil(sr/75),d=this.scratch,c=this.corr,n=this.window;
  let mean=0;
  for(let i=0;i<n+hi;i++){let v=0;for(let j=0;j<this.stride;j++)v+=this.read((n+hi-1-i)*this.stride+j);d[i]=v/this.stride;mean+=d[i];}
  mean/=n+hi;let energy=0;for(let i=0;i<n+hi;i++){d[i]-=mean;if(i<n)energy+=d[i]*d[i];}
  if(energy/n<.00002)return 0;
  let best=0;
  for(let k=lo;k<=hi;k++){let cross=0,b=0;for(let i=0;i<n;i++){cross+=d[i]*d[i+k];b+=d[i+k]*d[i+k];}c[k]=cross/Math.sqrt(Math.max(1e-12,energy*b));best=Math.max(best,c[k]);}
  if(best<.75)return 0;
  for(let k=lo+1;k<hi;k++)if(c[k]>=c[k-1]&&c[k]>=c[k+1]&&c[k]>=Math.max(.75,best*.9)){
   const denom=c[k-1]-2*c[k]+c[k+1],delta=Math.abs(denom)>1e-8?.5*(c[k-1]-c[k+1])/denom:0;
   return sr/(k+Math.max(-.5,Math.min(.5,delta)));
  }
  return 0;
 }
 target(hz){
  const midi=69+12*Math.log2(hz/440),steps=this.scale==="major"?[0,2,4,5,7,9,11]:this.scale==="minor"?[0,2,3,5,7,8,10]:null;
  let note=Math.round(midi),best=Infinity;
  if(steps)for(let k=Math.floor(midi)-6;k<=Math.ceil(midi)+6;k++){const dist=Math.abs(k-midi);if(steps.includes(((k-this.root)%12+12)%12)&&dist<best){note=k;best=dist;}}
  return Math.pow(2,(note-midi)*this.strength/12);
 }
 process(inputs,outputs){
  const channels=inputs[0],out=outputs[0];if(!out?.length)return true;
  const n=out[0].length;
  for(let i=0;i<n;i++){
   let x=0;for(const c of channels||[])x+=(c[i]||0)/channels.length;
   this.ring[this.write]=x;this.write=(this.write+1)%this.ring.length;this.count++;
   if(this.count>=this.next){
    this.next=this.count+Math.round(sampleRate*.04);
    if(this.count>sampleRate*.075){const hz=this.estimate();this.goal=hz?this.target(hz):1;this.port.postMessage({type:"pitch",hz,target:hz?hz*this.goal:0});}
   }
   this.ratio+=(this.goal-this.ratio)*.003;
   this.blend+=((Math.abs(this.goal-1)>.001?1:0)-this.blend)*.002;
   this.phase=(this.phase+(1-this.ratio)/this.span+1)%1;
   const p=this.phase,q=(p+.5)%1,w=Math.sin(Math.PI*p)**2;
   const shifted=this.read(this.base+p*this.span)*w+this.read(this.base+q*this.span)*(1-w);
   const dry=this.read(this.base+this.span*.5);
   const y=this.count>this.base+this.span?dry*(1-this.blend)+shifted*this.blend:0;
   for(const c of out)c[i]=Math.max(-1,Math.min(1,y));
  }
  return true;
 }
}
registerProcessor("dk-live-vocal",DKLiveVocal);
