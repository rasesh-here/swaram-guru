import {Check,Lock,Music2,BookOpen,ChevronDown} from 'lucide-react';
import {learningPath} from './core/learning-path';
import type {Progress} from './hooks/usePracticeProfile';

export function LearningJourney({progress}:{progress:Progress}){
 const path=learningPath(progress);
 return <details className="learning-journey course-disclosure">
  <summary><span className="course-label"><BookOpen size={17} aria-hidden="true"/><strong>Foundation</strong></span><span className="course-progress"><progress className="journey-progress" aria-label="Foundation lessons completed" value={path.count} max={path.total}/><span>{path.count} of {path.total} lessons</span></span><span className="course-expand">View path <ChevronDown size={16}/></span></summary>
  <div className="course-content">
  {path.tracks.map((track,i)=><section key={track.id} className="journey-track" data-active={track.active}>
   <div className="track-heading"><div className="track-icon">{track.complete?<Check size={17}/>:track.active?<Music2 size={17}/>:<Lock size={14}/>}</div><div><small>Track {i+1} of {path.tracks.length}</small><h3>{track.name}</h3><p>{track.subtitle}</p></div></div>
   <ol className="track-lessons">
    {track.lessons.map(lesson=><li key={lesson.id} className="track-lesson" data-state={lesson.state} aria-current={lesson.state==='current'?'step':undefined}>
     <span className="track-number">{lesson.state==='complete'?<Check size={14} aria-label="Complete"/>:lesson.state==='locked'?<Lock size={13} aria-label="Locked"/>:String(lesson.index).padStart(2,'0')}</span>
     <span className="track-lesson-title">{lesson.title}<small>{lesson.state==='complete'?'Completed':lesson.state==='current'?'Current lesson':lesson.duration}</small></span>
    </li>)}
   </ol>
  </section>)}
  <p className="journey-caption">Two measured passes unlock the next exercise. Guru may revisit a lesson when useful.</p></div>
 </details>;
}