import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deploymentOrigins,routedRequest,createVercelHandler} from '../server/vercel.ts';

test('Vercel adapter uses only configured HTTPS origins',async()=>{
 assert.deepEqual(deploymentOrigins({APP_ORIGIN:'https://example.test',VERCEL_PROJECT_PRODUCTION_URL:'project.vercel.app',VERCEL_URL:'preview.vercel.app'}),['https://example.test','https://project.vercel.app','https://preview.vercel.app']);
 assert.deepEqual(deploymentOrigins({APP_ORIGIN:'http://evil.test',VERCEL_URL:'abc.test/path'}),[]);
 const handler=createVercelHandler({APP_ORIGIN:'https://example.test'});
 assert.equal((await handler(new Request('https://example.test/api/status'))).status,503);
 assert.equal((await handler(new Request('https://other.test/api/status'))).status,403);
});
test('Vercel rewrite preserves API method, query, body and same origin',async()=>{
 const original=new Request('https://example.test/api/index?__swaram_path=guru%2Fprofile&q=x',{method:'PUT',headers:{'content-type':'application/json'},body:'{"value":1}'});
 const routed=routedRequest(original);
 assert.ok(routed);assert.equal(routed.url,'https://example.test/api/guru/profile?q=x');assert.equal(routed.method,'PUT');
 assert.deepEqual(await routed.json(),{value:1});
 assert.equal(routedRequest(new Request('https://example.test/api/index?__swaram_path=..%2Fprivate')),null);
 assert.equal(routedRequest(new Request('https://example.test/private')),null);
 const direct=routedRequest(new Request('https://example.test/api/auth/get-session'));
 assert.equal(direct?.url,'https://example.test/api/auth/get-session');
});