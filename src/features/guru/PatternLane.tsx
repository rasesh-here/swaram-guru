import {noteName} from './core/assessment';
import type {PatternNote} from './core/assessment';
import type {Language} from './hooks/usePracticeProfile';

const gu:Record<number,string>={0:'સા',2:'રે',4:'ગ',5:'મ',7:'પ',9:'ધ',11:'ની',12:'સા'};
const hi:Record<number,string>={0:'सा',2:'रे',4:'ग',5:'म',7:'प',9:'ध',11:'नि',12:'सा'};
type Props={notes:readonly number[];language:Language;activeIndex:number;active:boolean;listening:boolean;results?:readonly PatternNote[]};
export function PatternLane({notes,language,activeIndex,active,listening,results}:Props){
 return <section className="pattern-lane" aria-label={results?'Note by note assessment':'Swar pattern'}>
  <p className="pattern-caption">{results?'Your swar-by-swar result':listening?'Listen as each swar lights up':active?'Sing the highlighted swar':'One swar every two seconds. Equal-tempered reference.'}</p>
  <div className="pattern-notes">{notes.map((degree,i)=>{
   const result=results?.[i]?.result;
   const state=result?result.status==='retry'?'retry':result.withinTolerance>=.75?'match':'retry':active&&i===activeIndex?'current':'idle';
   const instruction=result?result.status==='retry'?'No signal':result.withinTolerance>=.75?'Matched':result.medianSignedCents<-result.toleranceCents?'Low':result.medianSignedCents>result.toleranceCents?'High':'Unsteady':String(i+1).padStart(2,'0');
   return <div key={i} className="pattern-note" data-state={state} aria-current={active&&i===activeIndex?'step':undefined}>
    <strong lang={language}>{language==='gu-IN'?gu[degree]:language==='hi-IN'?hi[degree]:noteName(degree)}</strong><small>{instruction}</small>
   </div>;
  })}</div>
 </section>;
}
