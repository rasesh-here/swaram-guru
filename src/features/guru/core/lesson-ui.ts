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
  useLaptop:'લેપટોપનો માઇક્રોફોન વાપરો',bluetoothDropout:'બ્લૂટૂથ હેડસેટ ગાતી વખતે લાંબો સ્વર કાપી શકે છે. સાંભળવા હેડસેટ રાખો અને ગાવા લેપટોપનો માઇક્રોફોન વાપરો.',inputCheck:'માઇક્રોફોન તપાસ',signal:'અવાજ મળ્યો',peak:'મહત્તમ સ્તર',dropout:'ઇનપુટ લાંબા સમય માટે બંધ અથવા ખૂબ ધીમું છે. બીજો માઇક્રોફોન પસંદ કરીને ફરી પ્રયાસ કરો.',activeInput:'વપરાતો માઇક્રોફોન',processing:'માઇક્રોફોન અવાજને ફિલ્ટર કરી શકે છે. લેપટોપનો અથવા વાયરવાળો માઇક્રોફોન અજમાવો.',manual:'સા જાતે પસંદ કરો',manualHelp:'જો માઇક્રોફોન અવાજ કાપે છે, તો આરામદાયક સ્વર પસંદ કરીને સાંભળો. આ ગાયનનું માપ નથી.',note:'સ્વર પસંદ કરો',useReference:'આ સા રાખો',referenceChosen:'સા પસંદ કર્યો',manualResult:'તમે સંદર્ભ સ્વર પસંદ કર્યો છે. આગળની કસરતમાં તમારો ગાયેલો સ્વર માપીશું.',
  brief:'થોડા સમય માટે સ્થિર સ્વર મળ્યો. આ માત્ર સા નક્કી કરવા માટે છે; આગળની કસરતમાં સ્વરની સ્થિરતા માપીશું.',
  input:'માઇક્રોફોન',defaultInput:'ડિફૉલ્ટ માઇક્રોફોન',level:'અવાજનું સ્તર',pitch:'સ્વર પકડાયો',sound:'અવાજ મળ્યો',quiet:'અવાજ બહુ ધીમો છે',
  begin:'ત્રણ સેકન્ડની ગણતરી પછી આરામથી એક જ સા ગાઓ અને સમય પૂરો થાય ત્યાં સુધી ચાલુ રાખો.',
  change:'અવાજનું સ્તર ઓછું હોય તો બીજો માઇક્રોફોન પસંદ કરો.',
  weak:'માઇક્રોફોનમાં અવાજ ખૂબ ધીમો મળ્યો.',unsteady:'અવાજ મળ્યો, પરંતુ પૂરતો સમય સ્વર સ્થિર રહ્યો નહીં.',
  coverage:'વિશ્વસનીય સ્વર',help:'ગણતરી પૂરી થયા પછી સામાન્ય અવાજમાં ચાર સેકન્ડ સુધી એક જ સ્વર ગાઓ. અવાજનું સ્તર ઓછું હોય તો ઉપરથી બીજો માઇક્રોફોન પસંદ કરો અથવા Windows માં ઇનપુટ વોલ્યુમ તપાસો.',
 };
 if(language==='hi-IN')return {
  useLaptop:'लैपटॉप का माइक्रोफ़ोन इस्तेमाल करें',bluetoothDropout:'ब्लूटूथ हेडसेट लगातार गाए हुए स्वर को काट सकता है। सुनने के लिए हेडसेट और गाने के लिए लैपटॉप का माइक्रोफ़ोन इस्तेमाल करें।',inputCheck:'माइक्रोफ़ोन जाँच',signal:'आवाज़ मिली',peak:'अधिकतम स्तर',dropout:'इनपुट लंबे समय तक बहुत धीमा या बंद था। दूसरा माइक्रोफ़ोन चुनकर फिर प्रयास करें।',activeInput:'सक्रिय माइक्रोफ़ोन',processing:'माइक्रोफ़ोन आवाज़ को फ़िल्टर कर सकता है। लैपटॉप का या तार वाला माइक्रोफ़ोन आज़माएँ।',manual:'सा स्वयं चुनें',manualHelp:'अगर माइक्रोफ़ोन आवाज़ काटता है, तो आरामदायक स्वर चुनकर सुनें। यह गायन का माप नहीं है।',note:'स्वर चुनें',useReference:'यह सा रखें',referenceChosen:'सा चुना गया',manualResult:'आपने संदर्भ स्वर चुना है। अगले अभ्यास में गाए हुए स्वर को मापेंगे।',
  brief:'थोड़े समय के लिए स्थिर स्वर मिला। इससे केवल सा तय हुआ है; अगले अभ्यास में स्वर की स्थिरता मापेंगे।',
  input:'माइक्रोफ़ोन',defaultInput:'डिफ़ॉल्ट माइक्रोफ़ोन',level:'आवाज़ का स्तर',pitch:'स्वर मिला',sound:'आवाज़ मिली',quiet:'बहुत धीमी आवाज़',
  begin:'तीन सेकंड की गिनती के बाद आराम से एक सा गाएँ और समय पूरा होने तक जारी रखें।',
  change:'आवाज़ का स्तर कम हो तो दूसरा माइक्रोफ़ोन चुनें।',
  weak:'माइक्रोफ़ोन में आवाज़ बहुत धीमी थी।',unsteady:'आवाज़ मिली, लेकिन स्थिर स्वर पर्याप्त देर तक नहीं मिला।',
  coverage:'विश्वसनीय स्वर',help:'गिनती पूरी होने के बाद सामान्य आवाज़ में चार सेकंड तक एक ही स्वर गाएँ। आवाज़ का स्तर कम हो तो ऊपर दूसरा माइक्रोफ़ोन चुनें या Windows का इनपुट वॉल्यूम जाँचें।',
 };
 return {useLaptop:'Use laptop microphone',bluetoothDropout:'Bluetooth headset processing can cut sustained notes. Keep the headset for listening and use the laptop microphone for singing.',inputCheck:'Microphone check',signal:'Audio present',peak:'Peak level',dropout:'The input was absent or very quiet for much of the attempt. Try a different microphone.',activeInput:'Active microphone',processing:'Your microphone may filter sustained notes. Try a built-in or wired microphone.',manual:'Choose Sa manually',manualHelp:'If the microphone cuts out, choose and listen to a comfortable reference note. This is not a singing measurement.',note:'Choose a note',useReference:'Use this Sa',referenceChosen:'Reference chosen',manualResult:'You selected your reference note. The next exercise measures your sung pitch separately.',brief:'A brief steady note set your reference. The next exercise will measure sustained pitch separately.',input:'Microphone input',defaultInput:'Default microphone',level:'Input level',pitch:'Pitch detected',sound:'Sound detected',quiet:'Very quiet',begin:'Sing one comfortable Sa after the 3-second countdown, until the timer ends.',change:'Choose another microphone if the input is too quiet.',weak:'Microphone signal was very quiet',unsteady:'Sound reached the microphone, but a steady note was not detected long enough.',coverage:'Reliable voice',help:'Try your normal singing volume after the countdown and sustain a single note for the full four seconds. If the input level stays low, select another microphone above or check Windows input volume.'};
}

export function sessionUi(language:Language){
 if(language==='gu-IN')return {listen:'સાંભળો',practise:'ગાવો / તાલ આપો',review:'સુધારો',prepare:'તૈયાર થાઓ',find:'સા શોધો',guide:'ગુરુ સાથે શીખો',guided:'ગુરુ માર્ગદર્શન ચાલુ',live:'તમારો સ્વર',noPitch:'સ્વરની રાહ જુઓ',reference:'સંદર્ભ સ્વર',pulse:'તાલ',tapNow:'હમણાં તાલ આપો',follow:'તાલને અનુસરો',micOnly:'માઇક્રોફોન તમે શરૂ કરો ત્યારે જ',local:'ફક્ત તમારા ઉપકરણ પર માપ',low:'નીચો',high:'ઊંચો',feedback:'પ્રતિભાવ',cents:'સેન્ટ',next:'આગળ'};
 if(language==='hi-IN')return {listen:'सुनें',practise:'गाएँ / ताल दें',review:'सुधारें',prepare:'तैयार हों',find:'सा खोजें',guide:'गुरु के साथ सीखें',guided:'गुरु मार्गदर्शन चालू',live:'आपका स्वर',noPitch:'स्वर की प्रतीक्षा',reference:'संदर्भ स्वर',pulse:'ताल',tapNow:'अभी ताल दें',follow:'ताल का अनुसरण करें',micOnly:'माइक्रोफ़ोन सिर्फ़ शुरू करने पर',local:'केवल आपके उपकरण पर माप',low:'नीचा',high:'ऊँचा',feedback:'प्रतिक्रिया',cents:'सेंट',next:'आगे'};
 return {listen:'Listen',practise:'Practise',review:'Improve',prepare:'Get ready',find:'Find Sa',guide:'Learn with Guru',guided:'Guided riyaz on',live:'Your pitch',noPitch:'Waiting for pitch',reference:'Reference pitch',pulse:'Pulse',tapNow:'Tap now',follow:'Follow the pulse',micOnly:'Microphone only when you start',local:'Measured on this device',low:'Low',high:'High',feedback:'Feedback',cents:'cents',next:'Next'};
}
