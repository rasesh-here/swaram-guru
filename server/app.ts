import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {createGuruHandler} from './guru.ts';
import {createLabsRoutes} from './labs/routes.ts';
import type {LabsRepository} from './labs/repository.ts';
import type {GuruVoiceProvider} from './providers/sarvam.ts';
import {attemptInput,profileInput} from './db/repository.ts';
import type {GuruRepository} from './db/repository.ts';

type AuthLike={handler:(request:Request)=>Promise<Response>;api:{getSession:(input:{headers:Headers})=>Promise<{user:{id:string}}|null>}};
export type AppConfig={auth:AuthLike;repo:GuruRepository;labsRepo?:LabsRepository;provider?:GuruVoiceProvider;origins:string[];perUserTurns:number;globalTurns:number;signUpEnabled?:boolean};
export function createApp(config:AppConfig){
  const app=new Hono();
  app.use('/api/*',async(c,next)=>{
    const origin=c.req.header('origin');
    if(origin&&!config.origins.includes(origin))return c.json({error:'forbidden origin'},403);
    await next();
    c.header('Cache-Control','no-store');
  });
  app.use('/api/*',bodyLimit({maxSize:2_100_000,onError:c=>c.json({error:'body too large'},413)}));
  app.get('/api/status',c=>c.json({authConfigured:true,sarvamConfigured:!!config.provider,signUpEnabled:config.signUpEnabled??false}));
  app.all('/api/auth/*',c=>config.auth.handler(c.req.raw));
  const session=(headers:Headers)=>config.auth.api.getSession({headers});
  if(config.labsRepo)app.route('/api/labs',createLabsRoutes(config.labsRepo,session));
  app.get('/api/guru/profile',async c=>{
    const auth=await session(c.req.raw.headers);if(!auth)return c.json({error:'sign in required'},401);
    return c.json(await config.repo.getProfile(auth.user.id));
  });
  app.put('/api/guru/profile',async c=>{
    if(c.req.header('x-swaram-guru')!=='local-v1')return c.json({error:'forbidden'},403);
    const auth=await session(c.req.raw.headers);if(!auth)return c.json({error:'sign in required'},401);
    const parsed=profileInput.safeParse(await c.req.json().catch(()=>null));if(!parsed.success)return c.json({error:'invalid profile'},400);
    return c.json(await config.repo.saveProfile(auth.user.id,parsed.data));
  });
  app.get('/api/guru/attempts',async c=>{
    const auth=await session(c.req.raw.headers);if(!auth)return c.json({error:'sign in required'},401);
    return c.json(await config.repo.history(auth.user.id));
  });
  app.post('/api/guru/attempts',async c=>{
    if(c.req.header('x-swaram-guru')!=='local-v1')return c.json({error:'forbidden'},403);
    const auth=await session(c.req.raw.headers);if(!auth)return c.json({error:'sign in required'},401);
    const parsed=attemptInput.safeParse(await c.req.json().catch(()=>null));if(!parsed.success)return c.json({error:'invalid attempt'},400);
    return c.json({saved:await config.repo.saveAttempt(auth.user.id,parsed.data)});
  });
  app.post('/api/guru/turn',async c=>{
    const auth=await session(c.req.raw.headers);if(!auth)return c.json({error:'sign in required'},401);
    if(!config.provider)return c.json({error:'Sarvam server key not configured'},503);
    const id=auth.user.id;
    const handler=createGuruHandler(config.provider,{
      maxTurns:config.perUserTurns,
      reserveTurn:()=>config.repo.reserveTurn(id,config.perUserTurns,config.globalTurns),
      trustedContext:async()=>{
        const p=await config.repo.getProfile(id),history=await config.repo.history(id),last=history[0];
        const priorPassPair=history.length>=2&&history.slice(0,2).every(item=>item.exerciseId===last.exerciseId&&item.status==='measured'&&typeof (item.evidence as Record<string,unknown>).withinTolerance==='number'&&Number((item.evidence as Record<string,unknown>).withinTolerance)>=.75&&(last.exerciseId==='tap-pulse'||item.targetSaHz!==null&&item.targetSaHz===p.saHz));
        return {language:p.language,exercise:p.exercise,goal:p.goal,tutorVoice:p.tutorVoice,evidence:{
          calibrated:p.saHz!==null,saHz:p.saHz,foundationCompleted:p.completed,lastPracticed:p.lastPracticed,passingAttempts:p.passingAttempts,priorPassPair,
          ...(p.saHz!==null&&p.lastPracticed!==null&&last?{...(last.evidence as Record<string,unknown>),lastExerciseId:last.exerciseId}:{})
        }};
      }
    });
    return handler(c.req.raw);
  });
  app.onError((_err,c)=>c.json({error:'server unavailable'},500));
  return app;
}
