import { EXERCISES } from './curriculum.ts';
import type { ExerciseId } from './curriculum.ts';
export const PLAN_REASONS=['start','calibrate','signal','accuracy','confirm','advance','review','continue','complete'] as const;
export type PlanReason=typeof PLAN_REASONS[number];
export type Evidence=Readonly<Record<string,number|string|boolean|null>>;
const order=Object.keys(EXERCISES) as ExerciseId[];
export function allowedPlanExercises(current:ExerciseId,evidence:Evidence,hasGoal:boolean):ExerciseId[]{
  if(!hasGoal||evidence.priorPassPair!==true||evidence.calibrated!==true||evidence.foundationCompleted===true||evidence.passingAttempts!==0||evidence.status!=='measured')return [current];
  const previous=order[order.indexOf(current)-1];
  // The sole alternate is the immediately preceding, measured and passed exercise.
  if(previous&&evidence.lastExerciseId===previous&&typeof evidence.withinTolerance==='number'&&evidence.withinTolerance>=.75)return [current,previous];
  return [current];
}
export function evidenceReason(current:ExerciseId,selected:ExerciseId,evidence:Evidence):PlanReason{
  if(evidence.foundationCompleted===true)return 'complete';
  if(evidence.calibrated===false)return 'calibrate';
  if(selected!==current)return 'review';
  if(evidence.status==='retry')return 'signal';
  if(evidence.status==='measured'){
    if(evidence.lastExerciseId!==current)return 'advance';
    if(typeof evidence.withinTolerance==='number'&&evidence.withinTolerance<.75)return 'accuracy';
    if(evidence.passingAttempts===1)return 'confirm';
  }
  return 'continue';
}
type RecordSample={exerciseId:ExerciseId;accuracy:number|null;targetSaHz?:number|null};
export function comparePractice(records:ReadonlyArray<RecordSample>){
  const latest=records[0];
  if(!latest||latest.accuracy===null)return null;
  const previous=records.slice(1).find(item=>item.exerciseId===latest.exerciseId&&item.accuracy!==null&&
    (latest.exerciseId==='tap-pulse'||typeof item.targetSaHz==='number'&&typeof latest.targetSaHz==='number'&&item.targetSaHz===latest.targetSaHz));
  if(!previous||previous.accuracy===null)return null;
  return {exerciseId:latest.exerciseId,previous:previous.accuracy,latest:latest.accuracy,change:Math.round(latest.accuracy*100)-Math.round(previous.accuracy*100)};
}
export const reasonCopy:Record<PlanReason,Record<'en-IN'|'gu-IN'|'hi-IN',string>>={
 start:{'en-IN':'Begin at your own pace.','gu-IN':'તમારી અનુકૂળ ગતિએ શરૂ કરો.','hi-IN':'अपनी गति से शुरुआत करें।'},
 calibrate:{'en-IN':'Find a comfortable Sa before any pitch lesson.','gu-IN':'સ્વર અભ્યાસ પહેલાં અનુકૂળ સા શોધો.','hi-IN':'स्वर अभ्यास से पहले अपना सहज सा खोजें।'},
 signal:{'en-IN':'The last recording did not provide enough clear evidence. Retry gently.','gu-IN':'છેલ્લા પ્રયાસમાં પૂરતો સ્પષ્ટ અવાજ મળ્યો નથી. ફરી પ્રયાસ કરો.','hi-IN':'पिछले प्रयास में स्पष्ट संकेत पर्याप्त नहीं था। धीरे से दोहराएँ।'},
 accuracy:{'en-IN':'Repeat to improve the measured accuracy of this exercise.','gu-IN':'આ અભ્યાસની ચોકસાઈ સુધારવા ફરી પ્રયત્ન કરો.','hi-IN':'इस अभ्यास की मापी गई शुद्धता सुधारने के लिए दोहराएँ।'},
 confirm:{'en-IN':'One steady attempt is recorded. Repeat once to check consistency.','gu-IN':'એક સ્થિર પ્રયાસ નોંધાયો છે. સાતત્ય માટે ફરી કરો.','hi-IN':'एक स्थिर प्रयास दर्ज हुआ है। निरंतरता के लिए एक बार फिर करें।'},
 advance:{'en-IN':'Your practice path is ready for the next foundation exercise.','gu-IN':'તમારો અભ્યાસ હવે આગળના પાયા માટે તૈયાર છે.','hi-IN':'आपका अभ्यास अगले बुनियादी अभ्यास के लिए तैयार है।'},
 review:{'en-IN':'Guru selected the last measured, passed exercise for reinforcement before progressing.','gu-IN':'ગુરુએ આગળ વધતા પહેલાં છેલ્લો સફળ અભ્યાસ ફરી કરવા પસંદ કર્યો છે.','hi-IN':'गुरु ने आगे बढ़ने से पहले पिछला मापा गया सफल अभ्यास चुना है।'},
 continue:{'en-IN':'Continue the saved exercise at your current level.','gu-IN':'તમારા વર્તમાન સ્તરનો સાચવેલો અભ્યાસ ચાલુ રાખો.','hi-IN':'अपने वर्तमान स्तर का सहेजा गया अभ्यास जारी रखें।'},
 complete:{'en-IN':'Foundation complete. Rest or repeat the path when ready.','gu-IN':'પાયાનો અભ્યાસ પૂર્ણ. આરામ કરો અથવા ફરી કરો.','hi-IN':'बुनियादी अभ्यास पूरा। आराम करें या फिर दोहराएँ।'},
};
