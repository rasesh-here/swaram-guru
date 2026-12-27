// The measured attempt starts only after the preparation interval.
export const COUNT_IN_MS=3000;
export function countInSeconds(remainingMs:number){
  return Math.max(0,Math.min(COUNT_IN_MS/1000,Math.ceil(remainingMs/1000)));
}
