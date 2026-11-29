/**
 * Everything Bolo says, per language.
 *
 * Supported: hi (Hindi, also used for Hinglish), bho (Bhojpuri), or (Odia), bn (Bengali), en (English).
 * Wispr Flow types in the script of the language spoken, so the script tells us the language.
 * Other Indian scripts are recognised (OTHER_LANGUAGES) and Bolo replies to them in Hindi.
 * To add a language: copy the `en` block, translate every string, and add the
 * code to LANGUAGE_CODES. Strings are spoken aloud, so keep them short and plain.
 *
 * NOTE: Bhojpuri and Odia strings should be reviewed by a native speaker.
 */

export const LANGUAGE_CODES = ["hi", "bho", "or", "bn", "en"];
export const DEFAULT_LANGUAGE = "hi";

const spaced = (token) => String(token).split("").join(" ");

export const LANGUAGES = {
  hi: {
    name: "Hindi",
    tts: "hi-IN",
    greet: "नमस्ते, मैं बोलो हूँ। अपनी भाषा में बोलिए।",
    resume: "आपकी बात पहले शुरू हुई थी। वहीं से आगे बढ़ते हैं।",
    notHeard: "मैं सुन नहीं पाया। फिर से बोलिए।",
    lowConfidence: "माफ़ कीजिए, समझ नहीं आया। एक बार फिर बोलिए।",
    yesNoHint: "हाँ या ना बोलिए, या 1 या 2 दबाइए।",
    endSilent: "कोई बात नहीं। आपकी जानकारी सेव हो गई है। काउंटर पर अपना टोकन बताइए। धन्यवाद।",
    emergency: "यह ज़रूरी है। कृपया अभी तुरंत इमरजेंसी काउंटर पर जाइए।",
    confirmIntro: "आपने बताया:",
    confirmAsk: "क्या यह सही है? हाँ या ना बोलिए।",
    whatWrong: "क्या गलत है? बताइए।",
    token: (t) => `आपका टोकन नंबर है ${spaced(t)}।`,
    tokenRepeatHint: "दोबारा सुनने के लिए 1 दबाइए।",
    thanks: "धन्यवाद। डॉक्टर आपको जल्दी बुलाएँगे।",
    checkinAsk: "नमस्ते, बोलो से बोल रहे हैं। आज दवाई ली? हाँ के लिए 1, ना के लिए 2। तबीयत ज़्यादा खराब है तो 3 दबाइए।",
    checkinThanks: "धन्यवाद। अपना ध्यान रखिए।",
    questions: {
      complaint: { open: "बताइए, आपको क्या तकलीफ़ है?" },
      intake: { open: "आपकी उम्र कितनी है, और आप आदमी हैं या औरत?" },
      duration: { open: "यह तकलीफ़ कब से है?", yesNo: "क्या यह एक हफ़्ते से ज़्यादा से है?" },
      location: { open: "दर्द या तकलीफ़ शरीर में कहाँ है?" },
      fever: { open: "क्या बुखार है?", yesNo: "क्या बुखार है?" },
      meds: { open: "अभी कोई दवाई ले रहे हैं? उसका नाम या रंग बताइए।", yesNo: "क्या अभी कोई दवाई ले रहे हैं?" },
      history: { open: "पहले कभी बीपी, शुगर या टीबी हुआ है?", yesNo: "पहले कभी बीपी, शुगर या टीबी हुआ है?" },
      pregnancy: { open: "क्या आप गर्भवती हैं?", yesNo: "क्या आप गर्भवती हैं?" },
    },
    labels: { since: "कब से", where: "कहाँ", fever: "बुखार", meds: "दवाई", history: "पहले की बीमारी", yes: "हाँ", no: "नहीं" },
    rx: {
      times: { 1: "एक", 2: "दो", 3: "तीन", 4: "चार" },
      medicine: (i, name) => `दवाई ${i} (${name}):`,
      perDay: (n) => `दिन में ${n} बार`,
      unknownFrequency: "कितनी बार लेनी है, डॉक्टर से पूछिए",
      after: "खाना खाने के बाद",
      before: "खाना खाने से पहले",
      night: "रात को सोने से पहले",
      days: (d) => `${d} दिन तक`,
      unclear: (line) => `डॉक्टर की सलाह: "${line}"। समझ न आए तो डॉक्टर से पूछिए।`,
    },
  },

  bho: {
    name: "Bhojpuri",
    tts: "hi-IN",
    greet: "नमस्ते, मैं बोलो हूँ। अपनी भाषा में बोलिए।",
    resume: "रउआ पहिले बात शुरू कइले रहीं। ओहिजे से आगे बढ़त बानी।",
    notHeard: "हम सुन ना पवनी। फेर से बोलीं।",
    lowConfidence: "माफ करीं, समझ में ना आइल। एक बेर फेर से बोलीं।",
    yesNoHint: "हाँ या ना बोलीं, या 1 या 2 दबाईं।",
    endSilent: "कवनो बात ना। राउर जानकारी सेव हो गइल बा। काउंटर पर आपन टोकन बताईं। धन्यवाद।",
    emergency: "ई जरूरी बा। अबहिंए तुरंत इमरजेंसी काउंटर पर जाईं।",
    confirmIntro: "रउआ बतवनी:",
    confirmAsk: "का ई सही बा? हाँ या ना बोलीं।",
    whatWrong: "का गलत बा? बताईं।",
    token: (t) => `राउर टोकन नंबर बा ${spaced(t)}।`,
    tokenRepeatHint: "फेर से सुने खातिर 1 दबाईं।",
    thanks: "धन्यवाद। डॉक्टर साहब जल्दिए बोलइहें।",
    checkinAsk: "प्रणाम, बोलो से बोलत बानी। आज दवाई लिहनी? हाँ खातिर 1, ना खातिर 2। तबियत जादे खराब बा त 3 दबाईं।",
    checkinThanks: "धन्यवाद। आपन ख्याल राखीं।",
    questions: {
      complaint: { open: "बताईं, का तकलीफ बा?" },
      intake: { open: "राउर उमिर केतना बा, आ रउआ मरद हईं कि मेहरारू?" },
      duration: { open: "ई तकलीफ कब से बा?", yesNo: "का एक हफ्ता से जादे हो गइल?" },
      location: { open: "दरद भा तकलीफ देह में कहाँ बा?" },
      fever: { open: "का बुखार बा?", yesNo: "का बुखार बा?" },
      meds: { open: "अबहीं कवनो दवाई खात बानी? ओकर नाम भा रंग बताईं।", yesNo: "का अबहीं कवनो दवाई खात बानी?" },
      history: { open: "पहिले कबो बीपी, सुगर भा टीबी भइल बा?", yesNo: "पहिले कबो बीपी, सुगर भा टीबी भइल बा?" },
      pregnancy: { open: "का रउआ पेट से बानी?", yesNo: "का रउआ पेट से बानी?" },
    },
    labels: { since: "कब से", where: "कहाँ", fever: "बुखार", meds: "दवाई", history: "पहिले के बेमारी", yes: "हाँ", no: "ना" },
    rx: {
      times: { 1: "एक", 2: "दू", 3: "तीन", 4: "चार" },
      medicine: (i, name) => `दवाई ${i} (${name}):`,
      perDay: (n) => `दिन में ${n} बेर`,
      unknownFrequency: "केतना बेर लेबे के बा, डॉक्टर से पूछीं",
      after: "खाना खइला के बाद",
      before: "खाना से पहिले",
      night: "रात में सुते से पहिले",
      days: (d) => `${d} दिन ले`,
      unclear: (line) => `डॉक्टर के सलाह: "${line}"। समझ में ना आवे त डॉक्टर से पूछीं।`,
    },
  },

  or: {
    name: "Odia",
    tts: "or-IN",
    greet: "नमस्ते, मैं बोलो हूँ। अपनी भाषा में बोलिए।",
    resume: "ଆପଣ ଆଗରୁ କଥା ଆରମ୍ଭ କରିଥିଲେ। ସେଠୁ ଆଗକୁ ବଢ଼ୁଛୁ।",
    notHeard: "ମୁଁ ଶୁଣିପାରିଲି ନାହିଁ। ପୁଣି କୁହନ୍ତୁ।",
    lowConfidence: "କ୍ଷମା କରିବେ, ବୁଝିପାରିଲି ନାହିଁ। ଆଉ ଥରେ କୁହନ୍ତୁ।",
    yesNoHint: "ହଁ କିମ୍ବା ନା କୁହନ୍ତୁ, କିମ୍ବା 1 କିମ୍ବା 2 ଦବାନ୍ତୁ।",
    endSilent: "କିଛି କଥା ନାହିଁ। ଆପଣଙ୍କ ତଥ୍ୟ ସେଭ୍ ହୋଇଗଲା। କାଉଣ୍ଟରରେ ଆପଣଙ୍କ ଟୋକନ କୁହନ୍ତୁ। ଧନ୍ୟବାଦ।",
    emergency: "ଏହା ଜରୁରୀ। ଦୟାକରି ଏବେ ତୁରନ୍ତ ଇମର୍ଜେନ୍ସି କାଉଣ୍ଟରକୁ ଯାଆନ୍ତୁ।",
    confirmIntro: "ଆପଣ କହିଲେ:",
    confirmAsk: "ଏହା ଠିକ୍ କି? ହଁ କିମ୍ବା ନା କୁହନ୍ତୁ।",
    whatWrong: "କ'ଣ ଭୁଲ ଅଛି? କୁହନ୍ତୁ।",
    token: (t) => `ଆପଣଙ୍କ ଟୋକନ ନମ୍ବର ${spaced(t)}।`,
    tokenRepeatHint: "ପୁଣି ଶୁଣିବାକୁ 1 ଦବାନ୍ତୁ।",
    thanks: "ଧନ୍ୟବାଦ। ଡାକ୍ତର ଆପଣଙ୍କୁ ଶୀଘ୍ର ଡାକିବେ।",
    checkinAsk: "ନମସ୍କାର, ବୋଲୋ ରୁ କହୁଛୁ। ଆଜି ଔଷଧ ଖାଇଲେ କି? ହଁ ପାଇଁ 1, ନା ପାଇଁ 2। ଦେହ ଅଧିକ ଖରାପ ଥିଲେ 3 ଦବାନ୍ତୁ।",
    checkinThanks: "ଧନ୍ୟବାଦ। ନିଜର ଯତ୍ନ ନିଅନ୍ତୁ।",
    questions: {
      complaint: { open: "କୁହନ୍ତୁ, କ'ଣ ଅସୁବିଧା ଅଛି?" },
      intake: { open: "ଆପଣଙ୍କ ବୟସ କେତେ, ଆଉ ଆପଣ ପୁରୁଷ ନା ମହିଳା?" },
      duration: { open: "ଏହି ଅସୁବିଧା କେବେଠୁ ଅଛି?", yesNo: "ଏକ ସପ୍ତାହରୁ ଅଧିକ ହେଲାଣି କି?" },
      location: { open: "ଦେହର କେଉଁଠି ଯନ୍ତ୍ରଣା ବା ଅସୁବିଧା ଅଛି?" },
      fever: { open: "ଜ୍ୱର ଅଛି କି?", yesNo: "ଜ୍ୱର ଅଛି କି?" },
      meds: { open: "ଏବେ କିଛି ଔଷଧ ଖାଉଛନ୍ତି କି? ତାର ନାଁ କିମ୍ବା ରଙ୍ଗ କୁହନ୍ତୁ।", yesNo: "ଏବେ କିଛି ଔଷଧ ଖାଉଛନ୍ତି କି?" },
      history: { open: "ଆଗରୁ କେବେ ବିପି, ସୁଗାର କିମ୍ବା ଟିବି ହୋଇଥିଲା କି?", yesNo: "ଆଗରୁ କେବେ ବିପି, ସୁଗାର କିମ୍ବା ଟିବି ହୋଇଥିଲା କି?" },
      pregnancy: { open: "ଆପଣ ଗର୍ଭବତୀ କି?", yesNo: "ଆପଣ ଗର୍ଭବତୀ କି?" },
    },
    labels: { since: "କେବେଠୁ", where: "କେଉଁଠି", fever: "ଜ୍ୱର", meds: "ଔଷଧ", history: "ଆଗର ରୋଗ", yes: "ହଁ", no: "ନା" },
    rx: {
      times: { 1: "ଏକ", 2: "ଦୁଇ", 3: "ତିନି", 4: "ଚାରି" },
      medicine: (i, name) => `ଔଷଧ ${i} (${name}):`,
      perDay: (n) => `ଦିନକୁ ${n} ଥର`,
      unknownFrequency: "କେତେ ଥର ଖାଇବେ ଡାକ୍ତରଙ୍କୁ ପଚାରନ୍ତୁ",
      after: "ଖାଇବା ପରେ",
      before: "ଖାଇବା ଆଗରୁ",
      night: "ରାତିରେ ଶୋଇବା ଆଗରୁ",
      days: (d) => `${d} ଦିନ ପର୍ଯ୍ୟନ୍ତ`,
      unclear: (line) => `ଡାକ୍ତରଙ୍କ ପରାମର୍ଶ: "${line}"। ନ ବୁଝିଲେ ଡାକ୍ତରଙ୍କୁ ପଚାରନ୍ତୁ।`,
    },
  },

  bn: {
    name: "Bengali",
    tts: "bn-IN",
    greet: "नमस्ते, मैं बोलो हूँ। अपनी भाषा में बोलिए।",
    resume: "আপনি আগে কথা শুরু করেছিলেন। সেখান থেকেই এগোচ্ছি।",
    notHeard: "আমি শুনতে পাইনি। আবার বলুন।",
    lowConfidence: "মাফ করবেন, বুঝতে পারিনি। আর একবার বলুন।",
    yesNoHint: "হ্যাঁ বা না বলুন, অথবা 1 বা 2 টিপুন।",
    endSilent: "কোনো অসুবিধা নেই। আপনার তথ্য সেভ হয়ে গেছে। কাউন্টারে আপনার টোকেন বলুন। ধন্যবাদ।",
    emergency: "এটা জরুরি। দয়া করে এখনই ইমার্জেন্সি কাউন্টারে যান।",
    confirmIntro: "আপনি বললেন:",
    confirmAsk: "এটা কি ঠিক? হ্যাঁ বা না বলুন।",
    whatWrong: "কী ভুল আছে? বলুন।",
    token: (t) => `আপনার টোকেন নম্বর ${spaced(t)}।`,
    tokenRepeatHint: "আবার শুনতে 1 টিপুন।",
    thanks: "ধন্যবাদ। ডাক্তার আপনাকে শীঘ্রই ডাকবেন।",
    checkinAsk: "নমস্কার, বোলো থেকে বলছি। আজ ওষুধ খেয়েছেন? হ্যাঁ হলে 1, না হলে 2। শরীর বেশি খারাপ হলে 3 টিপুন।",
    checkinThanks: "ধন্যবাদ। নিজের খেয়াল রাখবেন।",
    questions: {
      complaint: { open: "বলুন, আপনার কী সমস্যা?" },
      intake: { open: "আপনার বয়স কত, আর আপনি পুরুষ না মহিলা?" },
      duration: { open: "এই সমস্যা কবে থেকে?", yesNo: "এক সপ্তাহের বেশি হয়েছে কি?" },
      location: { open: "শরীরের কোথায় ব্যথা বা সমস্যা?" },
      fever: { open: "জ্বর আছে কি?", yesNo: "জ্বর আছে কি?" },
      meds: { open: "এখন কোনো ওষুধ খাচ্ছেন? তার নাম বা রং বলুন।", yesNo: "এখন কোনো ওষুধ খাচ্ছেন কি?" },
      history: { open: "আগে কখনো প্রেশার, সুগার বা টিবি হয়েছে?", yesNo: "আগে কখনো প্রেশার, সুগার বা টিবি হয়েছে?" },
      pregnancy: { open: "আপনি কি গর্ভবতী?", yesNo: "আপনি কি গর্ভবতী?" },
    },
    labels: { since: "কবে থেকে", where: "কোথায়", fever: "জ্বর", meds: "ওষুধ", history: "আগের অসুখ", yes: "হ্যাঁ", no: "না" },
    rx: {
      times: { 1: "এক", 2: "দুই", 3: "তিন", 4: "চার" },
      medicine: (i, name) => `ওষুধ ${i} (${name}):`,
      perDay: (n) => `দিনে ${n} বার`,
      unknownFrequency: "কতবার খাবেন ডাক্তারকে জিজ্ঞেস করুন",
      after: "খাওয়ার পরে",
      before: "খাওয়ার আগে",
      night: "রাতে শোয়ার আগে",
      days: (d) => `${d} দিন`,
      unclear: (line) => `ডাক্তারের পরামর্শ: "${line}"। না বুঝলে ডাক্তারকে জিজ্ঞেস করুন।`,
    },
  },

  en: {
    name: "English",
    tts: "en-IN",
    greet: "नमस्ते, मैं बोलो हूँ। अपनी भाषा में बोलिए।",
    resume: "We had started earlier. Let us continue from there.",
    notHeard: "I could not hear you. Please speak again.",
    lowConfidence: "Sorry, I did not understand. Please say it once more.",
    yesNoHint: "Say yes or no, or press 1 or 2.",
    endSilent: "No problem. Your details are saved. Please tell your token at the counter. Thank you.",
    emergency: "This is urgent. Please go to the emergency counter right now.",
    confirmIntro: "You told me:",
    confirmAsk: "Is this correct? Say yes or no.",
    whatWrong: "What is wrong? Please tell me.",
    token: (t) => `Your token number is ${spaced(t)}.`,
    tokenRepeatHint: "Press 1 to hear it again.",
    thanks: "Thank you. The doctor will call you soon.",
    checkinAsk: "Hello, this is Bolo. Did you take your medicine today? Press 1 for yes, 2 for no, or 3 if you feel worse.",
    checkinThanks: "Thank you. Take care.",
    questions: {
      complaint: { open: "Please tell me, what is the problem?" },
      intake: { open: "How old are you, and are you a man or a woman?" },
      duration: { open: "Since when do you have this problem?", yesNo: "Has it been more than one week?" },
      location: { open: "Where in the body is the pain or problem?" },
      fever: { open: "Do you have fever?", yesNo: "Do you have fever?" },
      meds: { open: "Are you taking any medicine now? Tell me its name or colour.", yesNo: "Are you taking any medicine now?" },
      history: { open: "Have you ever had BP, sugar or TB?", yesNo: "Have you ever had BP, sugar or TB?" },
      pregnancy: { open: "Are you pregnant?", yesNo: "Are you pregnant?" },
    },
    labels: { since: "Since", where: "Where", fever: "Fever", meds: "Medicine", history: "Past illness", yes: "yes", no: "no" },
    rx: {
      times: { 1: "one", 2: "two", 3: "three", 4: "four" },
      medicine: (i, name) => `Medicine ${i} (${name}):`,
      perDay: (n) => `${n} times a day`,
      unknownFrequency: "ask the doctor how many times",
      after: "after food",
      before: "before food",
      night: "at night before sleeping",
      days: (d) => `for ${d} days`,
      unclear: (line) => `Doctor's advice: "${line}". Ask the doctor if this is not clear.`,
    },
  },
};

/**
 * Asked when Bolo can't understand the first answer: speech recognition must be
 * told the language in advance, so the patient can simply say its name.
 */
export const ASK_LANGUAGE = "माफ़ कीजिए, मैं समझ नहीं पाया। आप कौन सी भाषा बोलते हैं? हिंदी, भोजपुरी, बांग्ला, ओड़िया, या कोई और?";

/** Recognised from their script but without Bolo strings yet: Bolo replies in Hindi. */
export const OTHER_LANGUAGES = { ta: "Tamil", te: "Telugu", kn: "Kannada", ml: "Malayalam", gu: "Gujarati", pa: "Punjabi" };

/** Display name for any detected language; notes when Bolo replied in Hindi instead. */
export function languageName(code) {
  if (LANGUAGES[code]) return LANGUAGES[code].name;
  if (OTHER_LANGUAGES[code]) return `${OTHER_LANGUAGES[code]} (Bolo replied in Hindi)`;
  return null;
}

/** Strings for a language, falling back to Hindi for unknown codes. */
export function lang(code) {
  return LANGUAGES[code] ?? LANGUAGES[DEFAULT_LANGUAGE];
}

/** Speech-recognition language tag for listening to this patient (Bhojpuri is heard as Hindi). */
export function speechTag(code) {
  if (LANGUAGES[code]) return LANGUAGES[code].tts;
  if (OTHER_LANGUAGES[code]) return `${code}-IN`;
  return LANGUAGES[DEFAULT_LANGUAGE].tts;
}
