import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {PAGES} from '../src/lib/site-meta.ts';

const raw=process.env.PUBLIC_SITE_URL;
const site=raw?new URL(raw):null;
if(site&&(site.protocol!=='https:'||site.pathname!=='/'||site.search||site.hash))throw Error('PUBLIC_SITE_URL must be the HTTPS site origin');
const html=readFileSync('dist/index.html','utf8');
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(const page of Object.values(PAGES)){
 let output=html.replace(/<title>.*?<\/title>/s,'<title>'+esc(page.title)+'</title>');
 const values:Record<string,string>={'description':page.description,'og:title':page.title,'og:description':page.description,'og:image':site?new URL('/og.png',site).href:'/og.png','og:url':site?new URL(page.path,site).href:page.path,'robots':site&&page.id!=='not-found'&&page.id!=='thanks'?'index, follow':'noindex, follow'};
 for(const [name,content] of Object.entries(values)){
  const attr=name.startsWith('og:')?'property':'name';
  const tag='<meta '+attr+'="'+name+'" content="'+esc(content)+'">';
  const pattern=new RegExp('<meta '+attr+'="'+name+'"[^>]*>','i');
  output=pattern.test(output)?output.replace(pattern,tag):output.replace('</head>',tag+'</head>');
 }
 if(site&&page.id!=='not-found')output=output.replace('</head>','<link rel="canonical" href="'+esc(new URL(page.path,site).href)+'"></head>');
 const target=page.id==='practice'?'dist/index.html':page.id==='not-found'?'dist/404.html':join('dist',page.path.slice(1),'index.html');
 mkdirSync(join(target,'..'),{recursive:true});writeFileSync(target,output);
}
const urls=site?Object.values(PAGES).filter(p=>p.id==='practice'||p.id==='privacy'||p.id==='terms').map(p=>'<url><loc>'+esc(new URL(p.path,site).href)+'</loc></url>').join(''):'';
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls+'</urlset>');
writeFileSync('dist/robots.txt',site?'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thanks\nSitemap: '+new URL('/sitemap.xml',site).href+'\n':'User-agent: *\nDisallow: /\n');
