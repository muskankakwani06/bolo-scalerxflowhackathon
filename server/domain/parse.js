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
};

/** Convert Devanagari (०-९) and Odia (୦-୯) digits to ASCII. */
function asciiDigits(text) {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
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
  { english: "day", words: ["din", "dino", "day", "days", "दिन", "दिनों", "ଦିନ"] },
  { english: "week", words: ["hafta", "hafte", "hafton", "week", "weeks", "हफ्ता", "हफ्ते", "हफ्तों", "सप्ताह", "ସପ୍ତାହ"] },
  { english: "month", words: ["mahina", "mahine", "month", "months", "महीना", "महीने", "महिना", "ମାସ"] },
  { english: "year", words: ["saal", "sal", "year", "years", "साल", "बरिस", "वर्ष", "ବର୍ଷ"] },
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
    const n = parseNumber(words[i - 1]) ?? 1;
    return { original: String(text).trim(), english: `${n} ${unit.english}${n === 1 ? "" : "s"}` };
  }
  if (/\b(kal|yesterday)\b|कल|ଗତକାଲି/.test(normalize(text))) {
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

const FEMALE = ["aurat", "mahila", "female", "woman", "ladki", "stree", "औरत", "महिला", "मेहरारू", "लड़की", "लडकी", "स्त्री", "ମହିଳା", "ସ୍ତ୍ରୀ", "ଝିଅ"];
const MALE = ["aadmi", "admi", "purush", "mard", "male", "man", "ladka", "आदमी", "पुरुष", "मरद", "मर्द", "लड़का", "लडका", "ପୁରୁଷ", "ପୁଅ"];

export function parseSex(text) {
  const words = new Set(tokens(text));
  if (FEMALE.some((w) => words.has(normalize(w)))) return "female";
  if (MALE.some((w) => words.has(normalize(w)))) return "male";
  return null;
}

// ---------- past illness ----------

const CONDITIONS = [
  { english: "Hypertension (BP)", variants: ["bp", "blood pressure", "बीपी", "ब्लड प्रेशर", "ବିପି", "ରକ୍ତଚାପ"] },
  { english: "Diabetes (sugar)", variants: ["sugar", "shugar", "diabetes", "शुगर", "सुगर", "मधुमेह", "ସୁଗାର", "ମଧୁମେହ"] },
  { english: "TB", variants: ["tb", "t b", "टीबी", "ଟିବି", "यक्ष्मा"] },
  { english: "Asthma", variants: ["asthma", "dama", "दमा", "ଆଜମା"] },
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

/**
 * Dominant language of a transcript: "or", "bho", "hi" or "en".
 * Hinglish counts as "hi" so Bolo replies in Hindi.
 */
export function detectLanguage(text) {
  const s = String(text);
  if (/[଀-୿]/.test(s)) return "or";
  const words = tokens(s);
  const bhojpuri = words.filter((w) => BHOJPURI_MARKERS.includes(w)).length;
  if (/[ऀ-ॿ]/.test(s)) return bhojpuri > 0 ? "bho" : "hi";
  if (bhojpuri > 0) return "bho";
  if (words.some((w) => HINDI_ROMAN_MARKERS.includes(w))) return "hi";
  return "en";
}
