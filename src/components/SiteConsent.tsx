import {useEffect,useState} from 'react';
import {Button} from './ui/button';
import {applyAnalyticsConsent} from '../lib/analytics';
const key='swaram-ga4-consent-v1';
type Choice='accepted'|'necessary';
function getChoice():Choice|null{try{const x=localStorage.getItem(key);return x==='accepted'||x==='necessary'?x:null}catch{return null}}
export function SiteConsent({path,show,onClose}:{path:string;show:boolean;onClose:()=>void}){
 const [choice,setChoice]=useState(getChoice);
 useEffect(()=>{if(import.meta.env.PROD)applyAnalyticsConsent(choice==='accepted',import.meta.env.VITE_GA_MEASUREMENT_ID)},[choice,path]);
 function choose(next:Choice){try{localStorage.setItem(key,next)}catch{};setChoice(next);onClose()}
 if(choice&&!show)return null;
 return <section className="consent" aria-label="Cookie and analytics preferences">
  <div><p className="font-bold text-foreground">Your privacy choices</p><p>Necessary sign-in cookies and preferences keep Swaram Labs working. Optional Google Analytics measures page usage only with your permission. It uses analytics cookies; advertising tracking is disabled.</p><a href="/privacy" className="small-note underline">Read privacy policy</a></div>
  <div className="consent-actions"><Button variant="outline" onClick={()=>choose('necessary')}>Necessary only</Button><Button onClick={()=>choose('accepted')}>Allow analytics</Button></div>
 </section>;
}
