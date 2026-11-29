/**
 * Rule-based parsers for patient answers. Used when the LLM is unavailable,
 * and as a cheap first pass. Pure functions; see test/parse.test.js.
 */
import { normalize, tokens } from "../../shared/text.js";

// ---------- numbers ----------

const NUMBER_WORDS = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  "एक": 1, "दो": 2, "दू": 2, "तीन": 3, "चार": 4, "पांच": 5, "छह": 6, "छै": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
  "ଏକ": 1, "ଦୁଇ": 2, "ତିନି": 3, "ଚାରି": 4, "ପାଞ୍ଚ": 5, "ଛଅ": 6, "ସାତ": 7, "ଆଠ": 8, "ନଅ": 9, "ଦଶ": 10,
  "এক": 1, "দুই": 2, "দু": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "ছয়": 6, "সাত": 7, "আট": 8, "নয়": 9, "দশ": 10,
};

/** Convert Devanagari (०-९), Bengali (০-৯) and Odia (୦-୯) digits to ASCII. */
function asciiDigits(text) {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09E6))
    .replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0x0B66));
}

function parseNumber(word) {
  if (!word) return null;
  const w = asciiDigits(word);
  if (/^\d+$/.test(w)) return Number(w);
  return NUMBER_WORDS[w] ?? null;
}

// ---------- duration ----------

const UNITS = [
  { english: "day", words: ["din", "dino", "day", "days", "दिन", "दिनों", "ଦିନ", "দিন", "দিনের"] },
  { english: "week", words: ["hafta", "hafte", "hafton", "week", "weeks", "हफ्ता", "हफ्ते", "हफ्तों", "सप्ताह", "ସପ୍ତାହ", "সপ্তাহ", "সপ্তাহের", "হপ্তা"] },
  { english: "month", words: ["mahina", "mahine", "month", "months", "महीना", "महीने", "महिना", "ମାସ", "মাস", "মাসের"] },
  { english: "year", words: ["saal", "sal", "year", "years", "साल", "बरिस", "वर्ष", "ବର୍ଷ", "বছর"] },
];

/**
 * "do hafte se" -> { original: "do hafte se", english: "2 weeks" }.
 * Returns null when no duration is found.
 */
export function parseDuration(text) {
  const words = tokens(text);
  for (let i = 0; i < words.length; i++) {
    const unit = UNITS.find((u) => u.words.includes(words[i]));
    if (!unit) continue;
    const n = parseNumber(words[i - 1]);
    const count = n ?? 1;
    // Keep just the patient's words for the time ("तीन दिन"), not the whole sentence.
    const original = n == null ? words[i] : `${words[i - 1]} ${words[i]}`;
    return { original, english: `${count} ${unit.english}${count === 1 ? "" : "s"}` };
  }
  if (/\b(kal|yesterday)\b|कल|ଗତକାଲି|গতকাল/.test(normalize(text))) {
    return { original: String(text).trim(), english: "1 day" };
  }
  return null;
}

// ---------- age and sex ----------

/** First plausible age (1-110) in the answer. */
export function parseAge(text) {
  for (const w of tokens(asciiDigits(String(text)))) {
    const n = parseNumber(w);
    if (n != null && n >= 1 && n <= 110 && /^\d+$/.test(w)) return n;
  }
  return null;
}

const FEMALE = ["aurat", "mahila", "female", "woman", "ladki", "stree", "औरत", "महिला", "मेहरारू", "लड़की", "लडकी", "स्त्री", "ମହିଳା", "ସ୍ତ୍ରୀ", "ଝିଅ", "মহিলা", "মেয়ে", "নারী"];
const MALE = ["aadmi", "admi", "purush", "mard", "male", "man", "ladka", "आदमी", "पुरुष", "मरद", "मर्द", "लड़का", "लडका", "ପୁରୁଷ", "ପୁଅ", "পুরুষ", "ছেলে"];

export function parseSex(text) {
  const words = new Set(tokens(text));
  if (FEMALE.some((w) => words.has(normalize(w)))) return "female";
  if (MALE.some((w) => words.has(normalize(w)))) return "male";
  return null;
}

// ---------- past illness ----------

const CONDITIONS = [
  { english: "Hypertension (BP)", variants: ["bp", "blood pressure", "बीपी", "ब्लड प्रेशर", "ବିପି", "ରକ୍ତଚାପ", "প্রেশার", "প্রেসার", "ব্লাড প্রেশার", "বিপি"] },
  { english: "Diabetes (sugar)", variants: ["sugar", "shugar", "diabetes", "शुगर", "सुगर", "मधुमेह", "ସୁଗାର", "ମଧୁମେହ", "সুগার", "ডায়াবেটিস"] },
  { english: "TB", variants: ["tb", "t b", "टीबी", "ଟିବି", "यक्ष्मा", "টিবি", "যক্ষ্মা"] },
  { english: "Asthma", variants: ["asthma", "dama", "दमा", "ଆଜମା", "হাঁপানি"] },
];

/** Conditions named in the text, as plain English. */
export function parseConditions(text) {
  const padded = ` ${normalize(text)} `;
  return CONDITIONS
    .filter((c) => c.variants.some((v) => padded.includes(` ${normalize(v)} `)))
    .map((c) => c.english);
}

// ---------- language ----------

const BHOJPURI_MARKERS = ["बा", "बानी", "बाटे", "हमार", "हमरा", "रउआ", "राउर", "भइल", "गइल", "कइले", "केतना", "दरद", "मेहरारू", "खातिर", "बइठ",
  "hamar", "hamra", "bani", "baate", "bate", "raua", "bhail", "gail", "ba"];
const HINDI_ROMAN_MARKERS = ["hai", "hain", "mein", "mujhe", "mera", "meri", "nahi", "dard", "bukhar", "se", "ko", "kamar", "pet", "ho", "raha", "rahi"];

/** Unicode blocks of Indian scripts. Wispr Flow types in the script of the language spoken. */
const SCRIPTS = [
  { code: "or", range: /[\u0B00-\u0B7F]/ },
  { code: "bn", range: /[\u0980-\u09FF]/ },
  { code: "ta", range: /[\u0B80-\u0BFF]/ },
  { code: "te", range: /[\u0C00-\u0C7F]/ },
  { code: "kn", range: /[\u0C80-\u0CFF]/ },
  { code: "ml", range: /[\u0D00-\u0D7F]/ },
  { code: "gu", range: /[\u0A80-\u0AFF]/ },
  { code: "pa", range: /[\u0A00-\u0A7F]/ },
];

/**
 * The language a script makes certain (e.g. Bengali script -> "bn"), or null
 * for Devanagari and Latin text, where the words decide (Hindi, Bhojpuri, English).
 */
export function scriptLanguage(text) {
  return SCRIPTS.find((script) => script.range.test(String(text)))?.code ?? null;
}

/**
 * Dominant language of a transcript, e.g. "or", "bn", "bho", "hi" or "en".
 * Hinglish counts as "hi" so Bolo replies in Hindi.
 */
export function detectLanguage(text) {
  const s = String(text);
  const byScript = scriptLanguage(s);
  if (byScript) return byScript;
  const words = tokens(s);
  const bhojpuri = words.filter((w) => BHOJPURI_MARKERS.includes(w)).length;
  if (/[ऀ-ॿ]/.test(s)) return bhojpuri > 0 ? "bho" : "hi";
  if (bhojpuri > 0) return "bho";
  if (words.some((w) => HINDI_ROMAN_MARKERS.includes(w))) return "hi";
  return "en";
}

// ---------- "Bangla mein baat karo": the patient names a language ----------

const LANGUAGE_NAMES = {
  hi: ["hindi", "हिंदी", "हिन्दी"],
  bho: ["bhojpuri", "भोजपुरी"],
  bn: ["bangla", "bengali", "bangali", "बांग्ला", "बंगाली", "बंगला", "বাংলা", "বাঙালি"],
  or: ["odia", "oriya", "ओड़िया", "उड़िया", "ओडिया", "ଓଡ଼ିଆ", "ଓଡିଆ"],
  en: ["english", "अंग्रेजी", "इंग्लिश"],
  ta: ["tamil", "तमिल", "தமிழ்"],
  te: ["telugu", "तेलुगु", "తెలుగు"],
  kn: ["kannada", "कन्नड़", "ಕನ್ನಡ"],
  ml: ["malayalam", "मलयालम", "മലയാളം"],
  gu: ["gujarati", "गुजराती", "ગુજરાતી"],
  pa: ["punjabi", "पंजाबी", "ਪੰਜਾਬੀ"],
};

/**
 * If a short answer names a language ("Bangla", "Odia mein bolo"), its code; otherwise null.
 * Long answers are descriptions of the problem, not language requests.
 */
export function parseLanguageRequest(text) {
  const words = tokens(text);
  if (!words.length || words.length > 4) return null;
  for (const [code, names] of Object.entries(LANGUAGE_NAMES)) {
    if (names.some((name) => words.includes(normalize(name)))) return code;
  }
  return null;
}
