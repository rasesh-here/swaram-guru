import {useEffect,useState} from 'react';
import type {FormEvent} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Eye,EyeOff,X} from 'lucide-react';
import {Button} from './ui/button';
import {authClient} from '../lib/auth-client';
import {createRequestCache} from '../lib/request-cache';
const statusCache=createRequestCache<{authConfigured?:boolean;signUpEnabled?:boolean}>(30_000,false);

type Connection='checking'|'ready'|'offline';
const unavailable='Account service is temporarily unavailable. Guest practice is still available.';
export function AuthDialog({open,onDone,onReturnFocus}:{open:boolean;onDone:()=>void;onReturnFocus:()=>void}){
 const [signup,setSignup]=useState(false),[email,setEmail]=useState(''),[name,setName]=useState(''),[password,setPassword]=useState('');
 const [visible,setVisible]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[connection,setConnection]=useState<Connection>('checking'),[retry,setRetry]=useState(0),[signUpEnabled,setSignUpEnabled]=useState(false);
 useEffect(()=>{
  if(!open){setPassword('');setVisible(false);setError('');setSignup(false);return}
  let current=true;
  const cached=statusCache.peek('status');
  if(cached){setSignUpEnabled(cached.signUpEnabled===true);setConnection('ready')}else setConnection('checking');
  void statusCache.load('status',async()=>{
   const res=await fetch('/api/status');if(!res.ok)throw Error('unavailable');
   const data=await res.json();if(!data.authConfigured)throw Error('unavailable');return data;
  }).then(data=>{
   if(current){setSignUpEnabled(data.signUpEnabled===true);if(data.signUpEnabled!==true)setSignup(false);setConnection('ready')}
  }).catch(()=>{if(current)setConnection('offline')});
  return()=>{current=false};
 },[open,retry]);
 async function submit(e:FormEvent){
  e.preventDefault();setError('');
  if(busy||connection!=='ready')return;
  if(signup&&!name.trim()){setError('Enter your name.');return}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setError('Enter a valid email address.');return}
  if(!password){setError('Enter your password.');return}
  if(signup&&password.length<10){setError('Use at least 10 characters for your password.');return}
  setBusy(true);
  try{
   const result=signup?await authClient.signUp.email({name:name.trim(),email:email.trim(),password}):await authClient.signIn.email({email:email.trim(),password});
   if(result.error){
    if(result.error.status>=500||result.error.status===0){setConnection('offline');setError(unavailable)}
    else if(result.error.status===429)setError('Too many attempts. Wait a moment and try again.');
    else setError(result.error.message||'Unable to authenticate. Check your details and retry.');
    return;
   }
   setPassword('');setVisible(false);onDone();
  }catch{setConnection('offline');setError(unavailable)}
  finally{setBusy(false)}
 }
 return <Dialog.Portal>
  <Dialog.Overlay className="dialog-overlay"/>
  <Dialog.Content className="dialog-content" onCloseAutoFocus={e=>{e.preventDefault();onReturnFocus()}} onEscapeKeyDown={e=>{if(busy)e.preventDefault()}} onPointerDownOutside={e=>{if(busy)e.preventDefault()}}>
   <Dialog.Title className="dialog-title">{signup?'Create your account':'Welcome back'}</Dialog.Title>
   <Dialog.Description className="dialog-description">Save your private music library and practice history, and get personal voice guidance. Guest practice is always available.</Dialog.Description>
   <Dialog.Close asChild><button type="button" className="icon-btn dialog-close" disabled={busy} aria-label="Close sign-in dialog"><X size={18}/></button></Dialog.Close>
   {connection==='offline'&&<div className="auth-connection" role="status"><p>{unavailable}{import.meta.env.DEV?' Start the API with pnpm dev:api, or run pnpm dev to start both services.':''}</p><Button variant="outline" onClick={()=>{setError('');statusCache.clear('status');setRetry(n=>n+1)}}>Retry connection</Button></div>}
   <form onSubmit={submit} className="mt-5" noValidate>
    {signup&&<label className="field">Name<input className="field-input" required autoComplete="name" maxLength={80} disabled={busy} value={name} onChange={e=>setName(e.target.value)}/></label>}
    <label className="field">Email<input className="field-input" required type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} disabled={busy} value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label className="field" htmlFor="auth-password">Password</label>
    <div className="password-field">
     <input id="auth-password" className="field-input" required type={visible?'text':'password'} autoComplete={signup?'new-password':'current-password'} maxLength={128} disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} aria-describedby={signup?'password-hint':undefined}/>
     <button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} disabled={busy} aria-label={visible?'Hide password':'Show password'} aria-pressed={visible}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
    </div>
    {signup&&<p id="password-hint" className="small-note mt-1">At least 10 characters.</p>}
    {error&&connection!=='offline'&&<p className="alert-text" role="alert">{error}</p>}
    <Button type="submit" className="w-full mt-5" disabled={busy||connection!=='ready'}>{busy?'Please wait':connection==='checking'?'Checking connection':signup?'Create account':'Sign in'}</Button>
    {signUpEnabled?<Button variant="ghost" className="w-full mt-2" disabled={busy||connection!=='ready'} onClick={()=>{setSignup(s=>!s);setError('');setVisible(false)}}>{signup?'Already registered? Sign in':'New here? Create account'}</Button>:connection==='ready'&&<p className="small-note mt-3">New accounts are not open right now. You can still practise as a guest.</p>}
   </form>
  </Dialog.Content>
 </Dialog.Portal>;
}
