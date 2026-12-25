import {createServer as probePort} from 'node:net';
import type {ViteDevServer} from 'vite';
import {startDevApi} from '../server/dev.ts';

async function ensureFree(port:number){
 await new Promise<void>((resolve,reject)=>{
  const probe=probePort();
  probe.once('error',()=>reject(Error('Port '+port+' is already in use. Stop the existing dev process before running this command.')));
  probe.listen(port,'127.0.0.1',()=>probe.close(error=>error?reject(error):resolve()));
 });
}

let vite:ViteDevServer|undefined, closeApi:(()=>Promise<void>)|undefined;
let stopping=false;
async function shutdown(){
 if(stopping)return;
 stopping=true;
 try{await vite?.close()}finally{await closeApi?.()}
}
for(const signal of ['SIGINT','SIGTERM'] as const){
 process.once(signal,()=>{void shutdown().catch(()=>{process.exitCode=1})});
}
try{
 const apiOnly=process.argv.includes('--api-only');
 await ensureFree(8787);
 if(!apiOnly)await ensureFree(5180);
 closeApi=await startDevApi(process.argv.includes("--local-db"));
 if(!apiOnly){
  const {createServer}=await import('vite');
  vite=await createServer({server:{host:'127.0.0.1'}});
  await vite.listen();
  vite.printUrls();
 }
}catch(error){
 console.error(error instanceof Error?error.message:'Development startup failed.');
 await shutdown();
 process.exitCode=1;
}
