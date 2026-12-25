import {ArrowLeft,Check,BookOpen} from 'lucide-react';
import type {PageInfo} from '../lib/site-meta';
export function InfoPage({page}:{page:PageInfo}){
 if(page.id==='thanks')return <article className="prose-page">
   <div className="flex items-center gap-2 text-primary font-bold mb-5"><Check size={22}/>Practice complete</div><h1>Take a moment to rest.</h1><p>Thank you for taking time to practise. Consistency matters more than pushing your voice. Come back when you're ready.</p><a href="/" className="btn btn-primary mt-6"><BookOpen size={17}/>Return to practice</a>
 </article>;
 if(page.id==='not-found')return <article className="prose-page"><p className="eyebrow mb-3">404 / page not found</p><h1>This path is not part of your riyaz.</h1><p>The page may have moved, or the address may be incorrect.</p><a className="btn btn-primary mt-6" href="/"><ArrowLeft size={17}/>Back to Guru</a></article>;
 return <article className="prose-page"><a className="btn btn-ghost mb-6" href="/"><ArrowLeft size={16}/>Practice home</a><h1>{page.id==='privacy'?'Privacy policy':'Terms of use'}</h1><p>Prototype policy, updated 25 December 2026. Review before public release.</p>
 {page.id==='privacy'?<>
  <h2>Practice data</h2><p>Your microphone is used for local pitch evaluation when you start an exercise. The app does not retain or upload your singing audio. Your browser stores your reference pitch, preferences, progress and pending sync records. Signed-in accounts save goals, measurements, exercise history and settings to the application's database.</p>
  <h2>Account and voice guidance</h2><p>Account details and session cookies keep your data separate from other learners. When you explicitly submit a voice or text question, the service sends it and relevant practice context to Sarvam for transcription, coaching and speech. Sarvam processes that information under its <a className="underline" href="https://www.sarvam.ai/privacy-policy">privacy policy</a>. Avoid including sensitive personal information.</p>
  <h2>Cookies and analytics</h2><p>Sign-in cookies and local settings support the app. Optional Google Analytics is disabled unless configured and you consent. It uses analytics cookies to measure page usage; Google processes device and usage information under its <a className="underline" href="https://policies.google.com/privacy">privacy policy</a>. Advertising personalization is disabled. Change consent through Cookie preferences in the footer to stop collection. We do not send singing audio, practice results, account identifiers or question text to analytics.</p>
 </>:<>
  <h2>Learning aid</h2><p>Swaram Guru is an experimental music-practice companion. It measures selected aspects of pitch and timing and offers automated feedback. It is not a substitute for a qualified music teacher, nor a guarantee of musical or vocal outcomes. Stop if practice feels uncomfortable.</p>
  <h2>Responsible use</h2><p>Use your own voice and material you have permission to use. Do not upload protected recordings or personal information without appropriate consent. AI responses may be inaccurate, and service limits may affect availability.</p>
  <h2>Accounts and access</h2><p>Keep your credentials private. The prototype may change during the hackathon. Usage limits protect shared service credits and can temporarily restrict voice coaching.</p>
 </>}
 </article>;
}
