import {Hono} from 'hono';
import {serveStatic} from '@hono/node-server/serve-static';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// Static assets and auth API share an origin; unknown APIs never return HTML.
export function createSiteApp(api:Hono,root='dist'){
  const site=new Hono();
  const notFound=readFileSync(join(root,'404.html'),'utf8');
  site.route('/',api);
  site.all('/api/*',c=>c.json({error:'not found'},404,{'Cache-Control':'no-store'}));
  site.use('*',serveStatic({root}));
  site.notFound(c=>c.html(notFound,404));
  return site;
}
