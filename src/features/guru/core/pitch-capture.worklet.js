// Audio-thread snapshots use the device clock instead of the display timer.
// Samples stay inside the browser and are discarded immediately after analysis.
class SwaramPitchCapture extends AudioWorkletProcessor {
  constructor(){
    super();
    this.buffer=new Float32Array(8192);
    this.offset=0;
    this.count=0;
    this.hop=Math.max(128,Math.round(sampleRate*.075));
  }
  process(inputs){
    const input=inputs[0]?.[0];
    if(!input?.length)return true;
    for(let i=0;i<input.length;i++){
      this.buffer[this.offset]=input[i];
      this.offset=(this.offset+1)%this.buffer.length;
      this.count++;
    }
    if(this.count>=this.hop){
      this.count%=this.hop;
      const samples=new Float32Array(this.buffer.length);
      samples.set(this.buffer.subarray(this.offset));
      samples.set(this.buffer.subarray(0,this.offset),this.buffer.length-this.offset);
      this.port.postMessage({samples,time:(currentFrame+input.length)/sampleRate},[samples.buffer]);
    }
    return true;
  }
}
registerProcessor('swaram-pitch-capture',SwaramPitchCapture);
