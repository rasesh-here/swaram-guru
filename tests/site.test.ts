import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Hono} from 'hono';
import {createSiteApp} from '../server/site.ts';
test('the production site delivers pages, assets, API responses and a true 404',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'swaram-site-'));
 try{
  mkdirSync(join(dir,'privacy'));
  writeFileSync(join(dir,'index.html'),'<title>Riyaz</title>');
  writeFileSync(join(dir,'privacy','index.html'),'<title>Privacy</title>');
  writeFileSync(join(dir,'404.html'),'<title>Not found</title>');
  writeFileSync(join(dir,'robots.txt'),'User-agent: *');
  const api=new Hono().get('/api/status',c=>c.json({signUpEnabled:false}));
  const site=createSiteApp(api,dir);
  assert.match(await (await site.request('/')).text(),/Riyaz/);
  assert.match(await (await site.request('/privacy')).text(),/Privacy/);
  assert.match(await (await site.request('/robots.txt')).text(),/User-agent/);
  assert.deepEqual(await (await site.request('/api/status')).json(),{signUpEnabled:false});
  const missing=await site.request('/api/missing');
  assert.equal(missing.status,404);assert.deepEqual(await missing.json(),{error:'not found'});
  const page=await site.request('/missing');
  assert.equal(page.status,404);assert.match(await page.text(),/Not found/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
