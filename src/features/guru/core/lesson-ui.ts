import type {Language} from '../hooks/usePracticeProfile';
const en={
  findSa:'Find my Sa', hold:'Begin hold', rhythm:'Begin rhythm', swars:'Begin swar practice',
  hearSa:'Hear your Sa', hearRhythm:'Hear four beats', hearSwars:'Hear the swars',
  ready:'Get ready', mic:'Requesting mic', listening:'Listening', tap:'Tap pulse',
  waitPulse:'Wait for the pulse.', waitSing:'Take a comfortable breath. Sing when the countdown ends.',
  permission:'Allow microphone access in your browser to continue.',
  afterExample:'Listen first. Practise after the example ends.',
  calibrated:'Your Sa is ready', readyNext:'Your comfortable reference is set. Listen to it, then try your first hold.',
  retry:'Try calibration again', cancel:'Cancel', first:'Find your Sa',
  low:'Sing slightly higher', high:'Sing slightly lower', target:'On target', waiting:'Waiting for pitch',
  insufficient:'Not enough reliable signal. Try again in a quiet room, close to the microphone.',
  unstable:'The pitch varied too much. Rest, then hold one comfortable note.',
  invalid:'This attempt could not be measured. Please try again.',
};
type Copy=Record<keyof typeof en,string>;
const gu:Copy={
  findSa:'મારો સા શોધો',hold:'સા ગાવાનું શરૂ કરો',rhythm:'તાલ શરૂ કરો',swars:'સ્વર અભ્યાસ શરૂ કરો',
  hearSa:'તમારો સા સાંભળો',hearRhythm:'ચાર તાલ સાંભળો',hearSwars:'સ્વરો સાંભળો',
  ready:'તૈયાર થાઓ',mic:'માઇક્રોફોનની પરવાનગી',listening:'સાંભળી રહ્યા છીએ',tap:'તાલ પર ટેપ કરો',
  waitPulse:'પહેલા તાલની રાહ જુઓ.',waitSing:'આરામથી શ્વાસ લો. ગણતરી પૂરી થાય ત્યારે ગાવાનું શરૂ કરો.',
  permission:'આગળ વધવા બ્રાઉઝરમાં માઇક્રોફોનની પરવાનગી આપો.',
  afterExample:'પહેલાં સાંભળો. ઉદાહરણ પૂરું થાય પછી અભ્યાસ કરો.',
  calibrated:'તમારો સા તૈયાર છે',readyNext:'તમારો અનુકૂળ સા નક્કી થયો છે. પહેલાં સાંભળો, પછી એ જ સ્વર ગાઓ.',
  retry:'ફરી સા શોધો',cancel:'રદ કરો',first:'તમારો સા શોધો',
  low:'થોડું ઊંચું ગાઓ',high:'થોડું નીચું ગાઓ',target:'સ્વર બરાબર છે',waiting:'સ્વરની રાહ જુઓ',
  insufficient:'પૂરતો સ્પષ્ટ અવાજ મળ્યો નથી. શાંત જગ્યાએ માઇક્રોફોનની નજીક ફરી પ્રયાસ કરો.',
  unstable:'સ્વર બહુ બદલાતો હતો. થોડો આરામ કરીને એક અનુકૂળ સ્વર સ્થિર રાખો.',
  invalid:'આ પ્રયાસ માપી શકાયો નહીં. ફરી પ્રયાસ કરો.',
};
const hi:Copy={
  findSa:'मेरा सा खोजें',hold:'सा लगाना शुरू करें',rhythm:'ताल शुरू करें',swars:'स्वर अभ्यास शुरू करें',
  hearSa:'अपना सा सुनें',hearRhythm:'चार ताल सुनें',hearSwars:'स्वर सुनें',
  ready:'तैयार हो जाएँ',mic:'माइक्रोफ़ोन की अनुमति',listening:'सुन रहे हैं',tap:'ताल पर टैप करें',
  waitPulse:'पहली ताल का इंतज़ार करें।',waitSing:'सहज साँस लें। गिनती पूरी होने पर गाएँ।',
  permission:'आगे बढ़ने के लिए ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।',
  afterExample:'पहले सुनें। उदाहरण पूरा होने पर अभ्यास करें।',
  calibrated:'आपका सा तैयार है',readyNext:'आपका सहज सा तय हो गया है। पहले सुनें, फिर उसी स्वर को लगाएँ।',
  retry:'फिर सा खोजें',cancel:'रद्द करें',first:'अपना सा खोजें',
  low:'थोड़ा ऊँचा गाएँ',high:'थोड़ा नीचे गाएँ',target:'स्वर सही है',waiting:'स्वर का इंतज़ार',
  insufficient:'पर्याप्त साफ़ आवाज़ नहीं मिली। शांत जगह पर माइक्रोफ़ोन के पास फिर कोशिश करें।',
  unstable:'स्वर बहुत बदल रहा था। थोड़ा आराम करके एक सहज स्वर स्थिर रखें।',
  invalid:'यह प्रयास मापा नहीं जा सका। फिर कोशिश करें।',
};
export function lessonUi(language:Language){return language==='gu-IN'?gu:language==='hi-IN'?hi:en}

export function microphoneUi(language:Language){
 if(language==='gu-IN')return {
  input:'માઇક્રોફોન',defaultInput:'ડિફૉલ્ટ માઇક્રોફોન',level:'અવાજનું સ્તર',pitch:'સ્વર પકડાયો',sound:'અવાજ મળ્યો',quiet:'અવાજ બહુ ધીમો છે',
  begin:'ત્રણ સેકન્ડની ગણતરી પછી આરામથી એક જ સા ગાઓ અને સમય પૂરો થાય ત્યાં સુધી ચાલુ રાખો.',
  change:'અવાજનું સ્તર ઓછું હોય તો બીજો માઇક્રોફોન પસંદ કરો.',
  weak:'માઇક્રોફોનમાં અવાજ ખૂબ ધીમો મળ્યો.',unsteady:'અવાજ મળ્યો, પરંતુ પૂરતો સમય સ્વર સ્થિર રહ્યો નહીં.',
  coverage:'વિશ્વસનીય સ્વર',help:'ગણતરી પૂરી થયા પછી સામાન્ય અવાજમાં ચાર સેકન્ડ સુધી એક જ સ્વર ગાઓ. અવાજનું સ્તર ઓછું હોય તો ઉપરથી બીજો માઇક્રોફોન પસંદ કરો અથવા Windows માં ઇનપુટ વોલ્યુમ તપાસો.',
 };
 if(language==='hi-IN')return {
  input:'माइक्रोफ़ोन',defaultInput:'डिफ़ॉल्ट माइक्रोफ़ोन',level:'आवाज़ का स्तर',pitch:'स्वर मिला',sound:'आवाज़ मिली',quiet:'बहुत धीमी आवाज़',
  begin:'तीन सेकंड की गिनती के बाद आराम से एक सा गाएँ और समय पूरा होने तक जारी रखें।',
  change:'आवाज़ का स्तर कम हो तो दूसरा माइक्रोफ़ोन चुनें।',
  weak:'माइक्रोफ़ोन में आवाज़ बहुत धीमी थी।',unsteady:'आवाज़ मिली, लेकिन स्थिर स्वर पर्याप्त देर तक नहीं मिला।',
  coverage:'विश्वसनीय स्वर',help:'गिनती पूरी होने के बाद सामान्य आवाज़ में चार सेकंड तक एक ही स्वर गाएँ। आवाज़ का स्तर कम हो तो ऊपर दूसरा माइक्रोफ़ोन चुनें या Windows का इनपुट वॉल्यूम जाँचें।',
 };
 return {input:'Microphone input',defaultInput:'Default microphone',level:'Input level',pitch:'Pitch detected',sound:'Sound detected',quiet:'Very quiet',begin:'Sing one comfortable Sa after the 3-second countdown, until the timer ends.',change:'Choose another microphone if the input is too quiet.',weak:'Microphone signal was very quiet',unsteady:'Sound reached the microphone, but a steady note was not detected long enough.',coverage:'Reliable voice',help:'Try your normal singing volume after the countdown and sustain a single note for the full four seconds. If the input level stays low, select another microphone above or check Windows input volume.'};
}