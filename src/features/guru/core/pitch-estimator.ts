export type PitchEstimate = {hz:number;confidence:number};
/** Estimate one monophonic fundamental; no sound output or recording retention. */
export function estimatePitch(samples:Float32Array,sampleRate:number):PitchEstimate|null {
  if(!Number.isFinite(sampleRate)||sampleRate<8000||samples.length<1024)return null;
  const step=sampleRate>=32000?2:1;
  const n=Math.floor(samples.length/step), rate=sampleRate/step;
  let mean=0;for(let i=0;i<n;i++)mean+=samples[i*step];mean/=n;
  let energy=0;for(let i=0;i<n;i++){const s=samples[i*step]-mean;energy+=s*s;}
  if(!Number.isFinite(energy)||Math.sqrt(energy/n)<0.0018)return null;
  const lowLag=Math.max(2,Math.floor(rate/1000)), highLag=Math.min(Math.floor(rate/50),Math.floor(n/2));
  if(highLag<=lowLag)return null;
  const d=new Float64Array(highLag+1);const width=n-highLag;
  let cumulative=0;
  for(let lag=1;lag<=highLag;lag++){
    let sum=0;for(let i=0;i<width;i++){const delta=samples[i*step]-samples[(i+lag)*step];sum+=delta*delta;}
    cumulative+=sum;d[lag]=cumulative>0?sum*lag/cumulative:1;
  }
  let best=-1;
  for(let lag=lowLag;lag<highLag;lag++){
    if(d[lag]<0.22){while(lag+1<=highLag&&d[lag+1]<d[lag])lag++;best=lag;break;}
  }
  if(best<0)return null;
  let refined=best;
  if(best>1&&best<highLag){const left=d[best-1],center=d[best],right=d[best+1];const denom=left-2*center+right;if(Math.abs(denom)>1e-9)refined+=Math.max(-0.5,Math.min(0.5,0.5*(left-right)/denom));}
  const hz=rate/refined,confidence=Math.max(0,Math.min(1,1-d[best]));
  return Number.isFinite(hz)&&hz>=50&&hz<=1000&&confidence>=0.75?{hz,confidence}:null;
}
