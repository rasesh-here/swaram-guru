import type {ExerciseId} from './curriculum';
import type {Language} from '../hooks/usePracticeProfile';
type Cue='calibration'|ExerciseId;
const gu:Record<Cue,string>={
 calibration:'આરામથી શ્વાસ લો. તમને અનુકૂળ હોય એવો એક સ્વર ચાર સેકન્ડ સુધી સ્થિર રાખો. આ તમારો સા બનશે.',
 'hold-sa':'તમારા સાને સાંભળો. હવે એ જ સ્વર આરામથી ચાર સેકન્ડ સુધી પકડો. અવાજ પર જોર ન કરશો.',
 'steady-sa':'એ જ સા છ સેકન્ડ સુધી સમાન રાખવાનો પ્રયત્ન કરો. શ્વાસ સ્વાભાવિક રાખો.',
 'tap-pulse':'સામે દેખાતી તાલની ગતિ સાથે હળવેથી ટેપ કરો. દરેક તાલ વચ્ચેનું અંતર સરખું રાખો.',
 sargam:'પહેલાં સ્વરો સાંભળો. જે સ્વર દેખાય તે સ્વર શાંતિથી બે સેકન્ડ સુધી ગાઓ, પછી આગળ વધો.',
 palta:'ત્રણ સ્વરના નાના સમૂહ સાંભળો. દેખાતા સ્વર પ્રમાણે એક પછી એક ગાઓ, ઉતાવળ ન કરો.',
};
const hi:Record<Cue,string>={
 sargam:'पहले स्वर सुनें। जो स्वर चमके, उसे दो सेकंड आराम से गाएँ, फिर अगले स्वर पर जाएँ।',
 palta:'तीन स्वरों के छोटे समूह सुनें। एक-एक स्वर आराम से गाएँ, जल्दबाज़ी न करें।',
 calibration:'आराम से साँस लें। एक सहज स्वर चार सेकंड तक स्थिर रखें। यही आपका सा होगा।',
 'hold-sa':'अपने सा को सुनें। अब वही स्वर आराम से चार सेकंड तक लगाएँ। आवाज़ पर ज़ोर न दें।',
 'steady-sa':'उसी सा को छह सेकंड तक स्थिर रखने का प्रयास करें। साँस सहज रखें।',
 'tap-pulse':'सामने दिख रही लय के साथ हल्के से टैप करें। हर ताल के बीच का समय बराबर रखें।',
};
export function localizedCue(language:Language,cue:Cue,fallback:string){
 return language==='gu-IN'?gu[cue]:language==='hi-IN'?hi[cue]:fallback;
}
const guFeedback:Record<string,string>={
 advance:'બહુ સરસ. હવે આગળનો અભ્યાસ કરીએ.',
 raise:'સ્વર થોડો નીચો રહ્યો. આરામથી ફરી સા સાંભળીને થોડો ઊંચો લગાવવાનો પ્રયત્ન કરો.',
 lower:'સ્વર થોડો ઊંચો રહ્યો. આરામથી થોડો નીચો લગાવવાનો પ્રયત્ન કરો.',
 steady:'સ્વર લક્ષ્યની નજીક હતો, પણ સ્થિર નહોતો. ધીમેથી ફરી એકવાર સમાન રાખવાનો પ્રયત્ન કરો.',
 faster:'તમારી લય થોડી ધીમી હતી. તાલને સાંભળીને થોડું વહેલું ટેપ કરો.',
 slower:'તમારી લય થોડી ઝડપી હતી. દરેક તાલ વચ્ચે થોડો વધુ સમય આપો.',
 steadier:'તાલ વચ્ચેનું અંતર બદલાતું હતું. એક સ્થિર લય પર ધ્યાન આપો.',
 on_target:'સારો પ્રયત્ન. એ જ રીતે ફરી એકવાર કરો.',
};
const hiFeedback:Record<string,string>={
 advance:'बहुत अच्छा। अब अगले अभ्यास पर चलते हैं।',
 raise:'स्वर थोड़ा नीचे रहा। सा को फिर सुनें और आराम से थोड़ा ऊँचा लगाने का प्रयास करें।',
 lower:'स्वर थोड़ा ऊपर रहा। आराम से थोड़ा नीचे लगाने का प्रयास करें।',
 steady:'स्वर लक्ष्य के पास था, पर स्थिर नहीं रहा। आराम से फिर एक बार समान रखें।',
 faster:'लय थोड़ी धीमी थी। ताल सुनकर थोड़ा जल्दी टैप करें।',
 slower:'लय थोड़ी तेज थी। हर ताल के बीच थोड़ा अधिक समय दें।',
 steadier:'ताल के बीच का अंतर बदल रहा था। एक स्थिर लय पर ध्यान दें।',
 on_target:'अच्छा प्रयास। इसी तरह एक बार और करें।',
};
export function localizedFeedback(language:Language,correction:string,fallback:string){
 return (language==='gu-IN'?guFeedback[correction]:language==='hi-IN'?hiFeedback[correction]:undefined)??fallback;
}

export function lessonOpening(language:Language,completed:boolean,hadPractice:boolean,passingAttempts:number,fallback:string){
 if(completed)return language==='gu-IN'?'બહુ સરસ. આજના મૂળભૂત અભ્યાસની કડી પૂરી થઈ છે. થોડો આરામ કરો.':language==='hi-IN'?'बहुत अच्छा। बुनियादी अभ्यास पूरा हुआ। थोड़ा आराम करें।':'Well done. Your foundation practice is complete. Take a little rest.';
 if(passingAttempts===1)return language==='gu-IN'?'એક વાર સરસ થયું હતું. આજે ફરી એક વાર શાંતિથી એ જ અભ્યાસ કરીએ.':language==='hi-IN'?'एक बार अच्छा हुआ था। चलो, उसी अभ्यास को फिर से आराम से करें।':"You had one steady attempt. Let's do the same exercise once more.";
 if(hadPractice)return language==='gu-IN'?'ફરી મળીને આનંદ થયો. જ્યાં અટક્યા હતા ત્યાંથી શાંતિથી રિયાઝ આગળ વધારીએ.':language==='hi-IN'?'फिर मिलकर अच्छा लगा। जहाँ रुके थे, वहीं से रियाज़ आगे बढ़ाते हैं।':"Good to see you again. Let's pick up where you left off.";
 return fallback;
}

const exerciseNames:Record<Language,Record<ExerciseId,string>>={
 'gu-IN':{'hold-sa':'સા પકડી રાખવો','steady-sa':'સા સ્થિર રાખવો','tap-pulse':'સરખો તાલ રાખવો',sargam:'સરગમ અલંકાર',palta:'ત્રણ સ્વરનો પલટો'},
 'hi-IN':{'hold-sa':'सा को बनाए रखना','steady-sa':'सा को स्थिर रखना','tap-pulse':'ताल को स्थिर रखना',sargam:'सरगम अलंकार',palta:'तीन स्वरों का पलटा'},
 'en-IN':{'hold-sa':'Hold your Sa','steady-sa':'Steady Sa','tap-pulse':'Keep a steady pulse',sargam:'Sargam alankar',palta:'Three-swar palta'},
};
export function exerciseName(language:Language,id:ExerciseId){return exerciseNames[language][id]}
export function practiceClosing(language:Language){
 return language==='gu-IN'?'બહુ સરસ. આજનો મૂળભૂત રિયાઝ પૂરો થયો. હવે થોડો આરામ કરો, પછી ફરી મળીએ.':language==='hi-IN'?'बहुत अच्छा। आज का बुनियादी रियाज़ पूरा हुआ। अब थोड़ा आराम करें, फिर मिलते हैं।':'Well done. Your foundation practice is complete. Rest now, and we will practise again next time.';
}

type SwarFeedback={notesMatched:number;notesTotal:number;weakestNote:string;weakestDirection:'raise'|'lower'|'steady'|'retry'|'none'};
const guSwar:Record<string,string>={Sa:'સા',Re:'રે',Ga:'ગા',Ma:'મા',Pa:'પા',Dha:'ધા',Ni:'ની',"Sa'":'ઊંચો સા'};
const hiSwar:Record<string,string>={Sa:'सा',Re:'रे',Ga:'गा',Ma:'मा',Pa:'पा',Dha:'धा',Ni:'नि',"Sa'":'ऊँचा सा'};
const guCount=['શૂન્ય','એક','બે','ત્રણ','ચાર','પાંચ','છ','સાત','આઠ','નવ','દસ','અગિયાર','બાર'];
const hiCount=['शून्य','एक','दो','तीन','चार','पाँच','छह','सात','आठ','नौ','दस','ग्यारह','बारह'];
export function patternFeedback(language:Language,result:SwarFeedback){
 const {notesMatched,notesTotal,weakestNote,weakestDirection}=result;
 if(language==='gu-IN'){
  const swar=guSwar[weakestNote]??'આ સ્વર';
  const summary=notesMatched===notesTotal?'બહુ સરસ, બધા સ્વર બરાબર મળ્યા.':(guCount[notesTotal]??notesTotal)+'માંથી '+(guCount[notesMatched]??notesMatched)+' સ્વર બરાબર મળ્યા.';
  const cue={raise:swar+' સ્વર થોડો નીચો હતો. હળવેથી થોડો ઊંચો લેવાનો પ્રયત્ન કરો.',lower:swar+' સ્વર થોડો ઊંચો હતો. હળવેથી થોડો નીચો લેવાનો પ્રયત્ન કરો.',steady:swar+' સ્વર સ્થિર રાખવાનો ફરી પ્રયત્ન કરો.',retry:swar+' સ્વર માટે પૂરતો અવાજ મળ્યો નહીં. ફરી શાંતિથી ગાઓ.',none:'આ જ રીતે આગળ વધીએ.'}[weakestDirection];
  return summary+' '+cue;
 }
 if(language==='hi-IN'){
  const swar=hiSwar[weakestNote]??'यह स्वर';
  const summary=notesMatched===notesTotal?'बहुत अच्छा, सभी स्वर सही मिले।':(hiCount[notesTotal]??notesTotal)+' में से '+(hiCount[notesMatched]??notesMatched)+' स्वर सही मिले।';
  const cue={raise:swar+' थोड़ा नीचे था। आराम से थोड़ा ऊँचा लेने की कोशिश करें।',lower:swar+' थोड़ा ऊँचा था। आराम से थोड़ा नीचे लेने की कोशिश करें।',steady:swar+' को फिर से स्थिर रखने की कोशिश करें।',retry:swar+' का पर्याप्त स्वर नहीं मिला। धीरे से फिर गाएँ।',none:'इसी तरह आगे बढ़ते हैं।'}[weakestDirection];
  return summary+' '+cue;
 }
 const swar=weakestNote||'That note';
 const summary=notesMatched===notesTotal?'Very good, all the notes matched.':`You matched ${notesMatched} of ${notesTotal} notes.`;
 const cue={raise:swar+' was a little low. Try singing slightly higher.',lower:swar+' was a little high. Try singing slightly lower.',steady:'Try keeping '+swar+' a little steadier.',retry:'We did not get enough signal for '+swar+'. Try again gently.',none:'Let us continue.'}[weakestDirection];
 return summary+' '+cue;
}
