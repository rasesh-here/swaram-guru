import type {ExerciseId} from './curriculum';
import type {Language} from '../hooks/usePracticeProfile';
type Cue='calibration'|ExerciseId;
const gu:Record<Cue,string>={
 calibration:'આરામથી શ્વાસ લો. તમને અનુકૂળ હોય એવો એક સ્વર ચાર સેકન્ડ સુધી સ્થિર રાખો. આ તમારો સા બનશે.',
 'hold-sa':'તમારા સાને સાંભળો. હવે એ જ સ્વર આરામથી ચાર સેકન્ડ સુધી પકડો. અવાજ પર જોર ન કરશો.',
 'steady-sa':'એ જ સા છ સેકન્ડ સુધી સમાન રાખવાનો પ્રયત્ન કરો. શ્વાસ સ્વાભાવિક રાખો.',
 'tap-pulse':'સામે દેખાતી તાલની ગતિ સાથે હળવેથી ટેપ કરો. દરેક તાલ વચ્ચેનું અંતર સરખું રાખો.',
};
const hi:Record<Cue,string>={
 calibration:'आराम से साँस लें। एक सहज स्वर चार सेकंड तक स्थिर रखें। यही आपका सा होगा।',
 'hold-sa':'अपने सा को सुनें। अब वही स्वर आराम से चार सेकंड तक लगाएँ। आवाज़ पर ज़ोर न दें।',
 'steady-sa':'उसी सा को छह सेकंड तक स्थिर रखने का प्रयास करें। साँस सहज रखें।',
 'tap-pulse':'सामने दिख रही लय के साथ हल्के से टैप करें। हर ताल के बीच का समय बराबर रखें।',
};
export function localizedCue(language:Language,cue:Cue,fallback:string){
 return language==='gu-IN'?gu[cue]:language==='hi-IN'?hi[cue]:fallback;
}
const guFeedback:Record<string,string>={
 raise:'સ્વર થોડો નીચો રહ્યો. આરામથી ફરી સા સાંભળીને થોડો ઊંચો લગાવવાનો પ્રયત્ન કરો.',
 lower:'સ્વર થોડો ઊંચો રહ્યો. આરામથી થોડો નીચો લગાવવાનો પ્રયત્ન કરો.',
 steady:'સ્વર લક્ષ્યની નજીક હતો, પણ સ્થિર નહોતો. ધીમેથી ફરી એકવાર સમાન રાખવાનો પ્રયત્ન કરો.',
 faster:'તમારી લય થોડી ધીમી હતી. તાલને સાંભળીને થોડું વહેલું ટેપ કરો.',
 slower:'તમારી લય થોડી ઝડપી હતી. દરેક તાલ વચ્ચે થોડો વધુ સમય આપો.',
 steadier:'તાલ વચ્ચેનું અંતર બદલાતું હતું. એક સ્થિર લય પર ધ્યાન આપો.',
 on_target:'સારો પ્રયત્ન. એ જ રીતે ફરી એકવાર કરો.',
};
const hiFeedback:Record<string,string>={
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
