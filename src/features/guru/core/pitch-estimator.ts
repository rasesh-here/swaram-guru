export type PitchEstimate = {hz:number;confidence:number};
export const MIN_PITCH_RMS=0.00035;
/** Estimate one monophonic fundamental; no sound output or recording retention. */
export function estimatePitch(samples:Float32Array,sampleRate:number):PitchEstimate|null {
  if(!Number.isFinite(sampleRate)||sampleRate<8000||samples.length<1024)return null;
  // Average before decimation to retain the fundamental and reduce high-frequency noise.
  const step=Math.max(1,Math.floor(sampleRate/16000));
  const n=Math.floor(samples.length/step), rate=sampleRate/step;
  const signal=new Float32Array(n);
  let mean=0;
  for(let i=0;i<n;i++){
    let sum=0;for(let j=0;j<step;j++)sum+=samples[i*step+j];
    signal[i]=sum/step;mean+=signal[i];
  }
  mean/=n;
  let energy=0;for(let i=0;i<n;i++){const s=signal[i]-mean;energy+=s*s;}
  const rms=Math.sqrt(energy/n);
  if(!Number.isFinite(rms)||rms<MIN_PITCH_RMS)return null;
  // Weak signals need stronger periodic evidence, not automatic scoring.
  const valley=rms<0.0018?0.17:0.22;
  const lowLag=Math.max(2,Math.floor(rate/1000)), highLag=Math.min(Math.floor(rate/50),Math.floor(n/2));
  if(highLag<=lowLag)return null;
  const d=new Float64Array(highLag+1);const width=n-highLag;
  let cumulative=0;
  for(let lag=1;lag<=highLag;lag++){
    let sum=0;for(let i=0;i<width;i++){const delta=signal[i]-signal[i+lag];sum+=delta*delta;}
    cumulative+=sum;d[lag]=cumulative>0?sum*lag/cumulative:1;
  }
  let best=-1;
  for(let lag=lowLag;lag<highLag;lag++){
    if(d[lag]<valley){while(lag+1<=highLag&&d[lag+1]<d[lag])lag++;best=lag;break;}
  }
  if(best<0){
    // A sustained note may decay substantially between periods. Correlation
    // normalizes their energy, so changing volume alone cannot hide the pitch.
    const correlation=new Float64Array(highLag+1);
    for(let lag=lowLag-1;lag<=highLag;lag++){
      let cross=0,a=0,b=0;
      for(let i=0;i<width;i++){
        const x=signal[i]-mean,y=signal[i+lag]-mean;
        cross+=x*y;a+=x*x;b+=y*y;
      }
      correlation[lag]=a>0&&b>0?cross/Math.sqrt(a*b):0;
    }
    const threshold=rms<0.0018?0.91:0.88;
    for(let lag=lowLag;lag<highLag;lag++){
      const center=correlation[lag],left=correlation[lag-1],right=correlation[lag+1];
      if(center<threshold||center<left||center<=right)continue;
      const denom=left-2*center+right;
      const offset=Math.abs(denom)>1e-9?Math.max(-0.5,Math.min(0.5,0.5*(left-right)/denom)):0;
      const hz=rate/(lag+offset);
      if(hz>=50&&hz<=1000)return {hz,confidence:Math.min(1,center)};
    }
    return null;
  }
  let refined=best;
  if(best>1&&best<highLag){const left=d[best-1],center=d[best],right=d[best+1];const denom=left-2*center+right;if(Math.abs(denom)>1e-9)refined+=Math.max(-0.5,Math.min(0.5,0.5*(left-right)/denom));}
  const hz=rate/refined,confidence=Math.max(0,Math.min(1,1-d[best]));
  return Number.isFinite(hz)&&hz>=50&&hz<=1000&&confidence>=0.75?{hz,confidence}:null;
}


/** Try broadband analysis first, then a voice-band view to reject background hiss.
 * The filtered result still needs real periodic evidence; no target is supplied. */
export function estimateVocalPitch(samples:Float32Array,sampleRate:number):PitchEstimate|null {
  const direct=estimatePitch(samples,sampleRate)??estimatePitch(samples.subarray(Math.floor(samples.length/2)),sampleRate);
  if(direct)return direct;
  if(!Number.isFinite(sampleRate)||sampleRate<8000)return null;
  const filtered=new Float32Array(samples.length);
  const high=Math.exp(-2*Math.PI*38/sampleRate),low=1-Math.exp(-2*Math.PI*1450/sampleRate);
  let previous=0,hp=0,lp=0;
  for(let i=0;i<samples.length;i++){
    const x=samples[i];hp=high*(hp+x-previous);previous=x;lp+=low*(hp-lp);filtered[i]=lp;
  }
  return estimatePitch(filtered,sampleRate)??estimatePitch(filtered.subarray(Math.floor(filtered.length/2)),sampleRate);
}
