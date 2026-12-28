import {Hono} from 'hono';
import {z} from 'zod';
import {forms,sectionInput} from '../../src/features/labs/repertoire/workspace.ts';
import {WorkspaceError} from './repository.ts';
import type {LabsRepository} from './repository.ts';

type Session=(headers:Headers)=>Promise<{user:{id:string}}|null>;
export function createLabsRoutes(repo:LabsRepository,session:Session){
  const app=new Hono();
  app.get('/workspace',async c=>{
    const auth=await session(c.req.raw.headers);
    if(!auth)return c.json({error:'Sign in required'},401);
    return c.json(await repo.get(auth.user.id));
  });
  app.on(['POST','PUT','DELETE'],['/:section','/:section/:id'],async c=>{
    if(c.req.header('x-swaram-guru')!=='local-v1')return c.json({error:'Forbidden'},403);
    const auth=await session(c.req.raw.headers);
    if(!auth)return c.json({error:'Sign in required'},401);
    const section=sectionInput.safeParse(c.req.param('section'));
    if(!section.success)return c.json({error:'Unknown workspace section'},404);
    const rawId=c.req.param('id');
    const method=c.req.method;
    const id=z.uuid().safeParse(rawId);
    if(method==='POST'&&rawId||method!=='POST'&&!id.success)return c.json({error:'Invalid item identifier'},400);
    try{
      if(method==='DELETE'&&id.success)return c.json(await repo.remove(auth.user.id,section.data,id.data));
      const body=forms[section.data].safeParse(await c.req.json().catch(()=>null));
      if(!body.success)return c.json({error:'Check the required fields and try again'},400);
      return c.json(await repo.save(auth.user.id,section.data,id.success?id.data:null,body.data),method==='POST'?201:200);
    }catch(err){
      if(err instanceof WorkspaceError)return c.json({error:err.message},err.status);
      throw err;
    }
  });
  return app;
}
