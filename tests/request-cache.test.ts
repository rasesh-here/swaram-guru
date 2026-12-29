import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearAccountCache,createRequestCache} from '../src/lib/request-cache.ts';
const deferred=<T>()=>{let resolve!:(value:T)=>void;const promise=new Promise<T>(done=>{resolve=done});return {promise,resolve}};

test('concurrent reads share one request and fresh data is retained',async()=>{
 const cache=createRequestCache<string>();let calls=0;
 const pending=deferred<string>();const fetcher=()=>{calls++;return pending.promise};
 const first=cache.load('owner-a',fetcher),second=cache.load('owner-a',fetcher);
 assert.equal(first,second);pending.resolve('first snapshot');
 assert.equal(await first,'first snapshot');assert.equal(await cache.load('owner-a',fetcher),'first snapshot');assert.equal(calls,1);
 assert.equal(cache.peek('owner-b'),undefined);
 assert.equal(await cache.load('owner-b',async()=> 'second snapshot'),'second snapshot');
 assert.equal(await cache.load('owner-a',async()=> 'new snapshot',true),'new snapshot');
});
test('mutation snapshot wins over an older in-flight read',async()=>{
 const cache=createRequestCache<number>();const pending=deferred<number>();
 const read=cache.load('owner',()=>pending.promise);const values:number[]=[];
 const unsubscribe=cache.subscribe('owner',()=>values.push(cache.peek('owner')!));
 cache.commit('owner')(2);pending.resolve(1);
 assert.equal(await read,2);assert.equal(cache.peek('owner'),2);assert.deepEqual(values,[2]);unsubscribe();
});
test('sign-out clears private snapshots and prevents late requests or queued writes from reviving them',async()=>{
 const cache=createRequestCache<string>();const pending=deferred<string>(),started=deferred<void>();
 const read=cache.load('departing-owner',()=>{started.resolve();return pending.promise});
 await started.promise;
 const commit=cache.commit('departing-owner');
 const active=deferred<void>(),activeStarted=deferred<void>();let writes=0;
 const running=cache.run('departing-owner',async()=>{activeStarted.resolve();await active.promise});await activeStarted.promise;
 const queued=cache.run('departing-owner',async()=>{writes++});
 clearAccountCache('departing-owner');commit('late private data');pending.resolve('old private data');active.resolve();
 await assert.rejects(read,/Account changed/);await running;await assert.rejects(queued,/Account changed/);
 assert.equal(writes,0);assert.equal(cache.peek('departing-owner'),undefined);
 assert.equal(await cache.load('departing-owner',async()=> 'fresh account data'),'fresh account data');
});
test('expired and failed reads retry without retaining errors',async()=>{
 const cache=createRequestCache<number>(0);let calls=0;
 await assert.rejects(cache.load('test',async()=>{calls++;throw Error('offline')}),/offline/);
 assert.equal(await cache.load('test',async()=>++calls),2);
 assert.equal(await cache.load('test',async()=>++calls),3);
});
