const RATE=16000;
export function speechWave(channels:readonly Float32Array[],sampleRate:number){
 const sourceLength=channels[0]?.length??0;
 if(!channels.length||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000||channels.some(channel=>channel.length!==sourceLength))throw Error('Recording could not be read.');
 const length=Math.round(sourceLength/sampleRate*RATE);
 if(length<2400||length>RATE*20)throw Error('Record a short spoken question or goal, then try again.');
 const buffer=new ArrayBuffer(44+length*2),view=new DataView(buffer);
 function ascii(offset:number,value:string){for(let index=0;index<value.length;index++)view.setUint8(offset+index,value.charCodeAt(index))}
 ascii(0,'RIFF');view.setUint32(4,buffer.byteLength-8,true);ascii(8,'WAVE');ascii(12,'fmt ');
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,RATE,true);view.setUint32(28,RATE*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
 ascii(36,'data');view.setUint32(40,length*2,true);
 let peak=0;
 for(let index=0;index<length;index++){
  const position=index*sampleRate/RATE,start=Math.min(sourceLength-1,Math.floor(position)),end=Math.min(sourceLength-1,start+1),fraction=position-start;
  let sample=0;
  for(const channel of channels)sample+=(channel[start]*(1-fraction)+channel[end]*fraction)/channels.length;
  if(!Number.isFinite(sample))sample=0;
  sample=Math.max(-1,Math.min(1,sample));peak=Math.max(peak,Math.abs(sample));
  view.setInt16(44+index*2,Math.round(sample*(sample<0?32768:32767)),true);
 }
 if(peak<.0001)throw Error('No usable speech heard. Check the microphone or type instead.');
 return {audio:new Blob([buffer],{type:'audio/wav'}),durationMs:length/RATE*1000};
}

export async function normalizeSpeechRecording(recording:Blob){
 // Decode the complete browser container on-device. The provider recommends mono 16 kHz PCM WAV.
 const decoder=new OfflineAudioContext(1,1,RATE);
 let audio:AudioBuffer;
 try{audio=await decoder.decodeAudioData(await recording.arrayBuffer())}
 catch{throw Error('Recording could not be decoded. Try recording again or type instead.')}
 const channels=Array.from({length:audio.numberOfChannels},(_,index)=>audio.getChannelData(index));
 return speechWave(channels,audio.sampleRate);
}