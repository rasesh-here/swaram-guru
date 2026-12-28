import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const roots=['src','server','api','tests','scripts'];
const issues:string[]=[];
function walk(dir:string){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,entry.name);
  if(entry.isDirectory())walk(path);
  else if(/\.(tsx?|css|py|js|json|md)$/.test(path)){
   const content=readFileSync(path,'utf8');
   if(content.split(/\r?\n/).length>1000)issues.push(path+': exceeds 1000 lines');
   if(/\u2014/u.test(content))issues.push(path+': em dash');
   if(/\p{Extended_Pictographic}/u.test(content))issues.push(path+': pictographic symbol');
   if(/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(content)&&!path.endsWith('check-project.ts'))issues.push(path+': browser prompt');
  }
 }
}
roots.forEach(walk);
if(issues.length){console.error(issues.join('\n'));process.exitCode=1}else console.log('Source conventions passed');
