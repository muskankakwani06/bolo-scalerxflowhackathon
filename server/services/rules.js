/**
 * Offline fallback for the language engine: glossary + parsers + templates.
 * Produces exactly the same shapes as the LLM so callers never care which ran.
 * Weaker than the LLM, but the demo keeps working with no network or API key.
 */
import { DEFAULT_LANGUAGE, LANGUAGE_CODES, lang } from "../../shared/languages.js";
import { parseYesNo, tokens } from "../../shared/text.js";
import { detectLanguage, parseAge, parseConditions, parseDuration, parseSex } from "../domain/parse.js";
import { findRedFlags, matchGlossary } from "../domain/triage.js";

const UNCLEAR = "unclear – check with patient";
const empty = () => ({ original: "", english: "" });

/** An extraction with nothing filled in. */
export function emptyExtraction() {
  return {
    understood: false, language: "hi",
    complaint: empty(), duration: empty(), location: empty(), fever: "unknown", meds: empty(), history: empty(),
    age: 0, sex: "unknown", pregnant: "unknown", otherSymptoms: [], phrases: [], redFlags: [],
  };
}

/** Extract what we can from one answer to one intake question. */
export function extractAnswer({ slot, text, mode, patient }) {
  const ex = emptyExtraction();
  const raw = String(text).trim();
  const yesNo = parseYesNo(raw);
  const matches = matchGlossary(raw);
  const symptoms = matches.filter((m) => m.kind === "symptom" || m.kind === "red");
  const bodyParts = matches.filter((m) => m.kind === "body").map((m) => m.english);
  const meds = matches.filter((m) => m.kind === "med");

  ex.language = detectLanguage(raw);
  ex.redFlags = findRedFlags(raw, patient);
  ex.phrases = [
    ...symptoms.map((m) => ({ original: m.matched, english: m.english, unclear: false })),
    // Medicines described by colour are never identified: always "check with patient".
    ...meds.map((m) => ({ original: m.matched, english: `${m.english} – check with patient`, unclear: true })),
  ];
  ex.otherSymptoms = symptoms.map((m) => m.english);

  // Facts patients often volunteer whatever the question was.
  // (Not in the age question: "40 saal ki" is an age, not a duration.)
  const duration = slot === "intake" ? null : parseDuration(raw);
  if (duration) ex.duration = duration;
  if (symptoms.some((m) => m.english === "fever")) ex.fever = yesNo === "no" ? "no" : "yes";
  const conditions = parseConditions(raw);
  if (conditions.length) ex.history = { original: raw, english: conditions.join(", ") };
  if (bodyParts.length) ex.location = { original: raw, english: bodyParts.join(", ") };

  switch (slot) {
    case "complaint":
      ex.complaint = { original: raw, english: symptoms.map((m) => m.english).join("; ") || UNCLEAR };
      ex.understood = tokens(raw).length >= 2;
      if (!symptoms.length) ex.phrases.push({ original: raw, english: UNCLEAR, unclear: true });
      break;
    case "intake":
      ex.age = parseAge(raw) ?? 0;
      ex.sex = parseSex(raw) ?? "unknown";
      ex.understood = ex.age > 0 || ex.sex !== "unknown";
      break;
    case "duration":
      if (!duration && mode === "yesno" && yesNo) {
        ex.duration = { original: raw, english: yesNo === "yes" ? "more than 1 week" : "less than 1 week" };
      }
      ex.understood = Boolean(ex.duration.english);
      break;
    case "location":
      ex.understood = bodyParts.length > 0;
      break;
    case "fever":
      if (yesNo) ex.fever = yesNo;
      ex.understood = ex.fever !== "unknown";
      break;
    case "meds":
      if (yesNo === "no") ex.meds = { original: raw, english: "none" };
      else if (meds.length) ex.meds = { original: raw, english: `${meds.map((m) => m.english).join(", ")} – check with patient` };
      else if (yesNo === "yes" || tokens(raw).length >= 2) ex.meds = { original: raw, english: `${UNCLEAR}: "${raw}"` };
      ex.understood = Boolean(ex.meds.english);
      break;
    case "history":
      if (!conditions.length && yesNo === "no") ex.history = { original: raw, english: "none reported" };
      if (!conditions.length && yesNo === "yes") ex.history = { original: raw, english: `yes – ${UNCLEAR}` };
      ex.understood = Boolean(ex.history.english);
      break;
    case "pregnancy":
      if (yesNo) ex.pregnant = yesNo;
      ex.understood = Boolean(yesNo);
      break;
  }
  return ex;
}

/** A correction may touch any field, so run every parser over it. */
export function extractCorrection({ text, patient }) {
  const ex = emptyExtraction();
  for (const slot of ["duration", "location", "fever", "meds", "history", "intake"]) {
    const part = extractAnswer({ slot, text, mode: "open", patient });
    if (part.understood) Object.assign(ex, pick(part, slot));
  }
  ex.redFlags = findRedFlags(text, patient);
  ex.understood = true;
  return ex;
}

function pick(ex, slot) {
  if (slot === "intake") return { age: ex.age, sex: ex.sex };
  return { [slot]: ex[slot] };
}

/** Read-back in the patient's language, built from their own words. */
export function summarize(patient) {
  const L = lang(patient.lang).labels;
  const parts = [];
  if (patient.complaint) parts.push(patient.complaint.original);
  if (patient.duration) parts.push(`${L.since}: ${patient.duration.original}`);
  if (patient.location && patient.location.original !== patient.complaint?.original) parts.push(`${L.where}: ${patient.location.original}`);
  if (patient.fever != null) parts.push(`${L.fever}: ${patient.fever ? L.yes : L.no}`);
  if (patient.meds) parts.push(`${L.meds}: ${patient.meds.original}`);
  if (patient.history) parts.push(`${L.history}: ${patient.history.original}`);
  return parts.join("। ") + "।";
}

// ---------- prescription explanation ----------

const FREQUENCY = [
  [/\b(qid|four times|4 times)\b/i, 4],
  [/\b(tds|tid|thrice|three times|3 times)\b/i, 3],
  [/\b(bd|bid|twice|two times|2 times)\b/i, 2],
  [/\b(od|once|one time|1 time|daily|once a day)\b/i, 1],
];
const ADVICE = [
  { match: /heavy|lift|weight/i, hi: "भारी सामान मत उठाइए।", bho: "भारी सामान मत उठाईं।", or: "ଭାରି ଜିନିଷ ଉଠାନ୍ତୁ ନାହିଁ।", bn: "ভারী জিনিস তুলবেন না।", en: "Do not lift heavy things." },
  { match: /compress|hot water|warm water|sek/i, hi: "गरम पानी से सिकाई कीजिए।", bho: "गरम पानी से सेंकाई करीं।", or: "ଗରମ ପାଣିରେ ସେକ ଦିଅନ୍ତୁ।", bn: "গরম জলের সেঁক দিন।", en: "Use a hot water compress." },
  { match: /\bors\b/i, hi: "ORS का घोल पीजिए, जैसे डॉक्टर ने बताया।", bho: "ORS के घोल पीहीं, जइसे डॉक्टर बतवले बाड़ें।", or: "ଡାକ୍ତର କହିଥିବା ଭଳି ORS ଘୋଳ ପିଅନ୍ତୁ।", bn: "ডাক্তারের কথামতো ORS জল খান।", en: "Drink ORS solution as the doctor said." },
  { match: /\b(water|fluids?|hydrat\w*)\b/i, hi: "खूब पानी पीजिए।", bho: "खूब पानी पीहीं।", or: "ବହୁତ ପାଣି ପିଅନ୍ତୁ।", bn: "প্রচুর জল খান।", en: "Drink plenty of water." },
  { match: /return|come back|follow|review|persist/i, hi: "ठीक न लगे तो फिर अस्पताल आइए।", bho: "ठीक ना लागे त फेर अस्पताल आईं।", or: "ଭଲ ନ ଲାଗିଲେ ପୁଣି ହସ୍ପିଟାଲ ଆସନ୍ତୁ।", bn: "ভালো না লাগলে আবার হাসপাতালে আসুন।", en: "Come back to the hospital if you do not feel better." },
  { match: /rest/i, hi: "आराम कीजिए।", bho: "आराम करीं।", or: "ବିଶ୍ରାମ ନିଅନ୍ତୁ।", bn: "বিশ্রাম নিন।", en: "Take rest." },
  { match: /sugar|sweet/i, hi: "मीठा कम खाइए।", bho: "मीठा कम खाईं।", or: "ମିଠା କମ୍ ଖାଆନ୍ତୁ।", bn: "মিষ্টি কম খান।", en: "Eat less sweet food." },
  { match: /salt/i, hi: "नमक कम खाइए।", bho: "नून कम खाईं।", or: "ଲୁଣ କମ୍ ଖାଆନ୍ତୁ।", bn: "নুন কম খান।", en: "Eat less salt." },
  { match: /test|x-?ray|scan|report/i, hi: "डॉक्टर ने जाँच लिखी है, काउंटर पर पूछिए।", bho: "डॉक्टर जाँच लिखले बाड़ें, काउंटर पर पूछीं।", or: "ଡାକ୍ତର ପରୀକ୍ଷା ଲେଖିଛନ୍ତି, କାଉଣ୍ଟରରେ ପଚାରନ୍ତୁ।", bn: "ডাক্তার পরীক্ষা লিখেছেন, কাউন্টারে জিজ্ঞেস করুন।", en: "The doctor has asked for a test. Ask at the counter." },
];

const hasDose = (line) => /^(tab|cap|syp|inj)\b/i.test(line) || /\d+\s*(mg|ml|mcg|g)\b/i.test(line);

/** A medicine line has a dose, or a frequency without being known advice ("compress twice daily" is advice). */
function isMedicineLine(line) {
  if (hasDose(line)) return true;
  return FREQUENCY.some(([re]) => re.test(line)) && !ADVICE.some((a) => a.match.test(line));
}

function medicineName(line) {
  const match = line.replace(/^(tab|cap|syp|inj)\.?\s+/i, "").match(/^[A-Za-z][A-Za-z\s-]*?(?=\s*\d|\s*,|\s*-|$)/);
  return match ? match[0].trim() : line.split(/\s+/)[0];
}

/** Turn an approved prescription into simple sentences in the patient's language. */
export function explain(doctorText, langCode) {
  const code = LANGUAGE_CODES.includes(langCode) ? langCode : DEFAULT_LANGUAGE;
  const L = lang(code);
  const lines = doctorText.split(/\n|(?<=\.)\s+/).map((l) => l.trim().replace(/\.$/, "")).filter(Boolean);
  const out = [];
  let medicineCount = 0;

  for (const line of lines) {
    if (isMedicineLine(line)) {
      medicineCount++;
      const times = FREQUENCY.find(([re]) => re.test(line))?.[1];
      const pattern = line.match(/\b(\d)-(\d)-(\d)\b/); // 1-0-1 style
      const perDay = times ?? (pattern ? pattern.slice(1).reduce((s, d) => s + Number(d), 0) : null);
      const days = line.match(/(\d+)\s*(days?|d)\b/i)?.[1] ?? (line.match(/(\d+)\s*weeks?\b/i) ? Number(line.match(/(\d+)\s*weeks?\b/i)[1]) * 7 : null);
      const parts = [perDay ? L.rx.perDay(L.rx.times[perDay] ?? perDay) : L.rx.unknownFrequency];
      if (/after (food|meal)|\bpc\b/i.test(line)) parts.push(L.rx.after);
      else if (/before (food|meal)|empty stomach|\bac\b/i.test(line)) parts.push(L.rx.before);
      if (/night|bedtime|\bhs\b/i.test(line)) parts.push(L.rx.night);
      if (days) parts.push(L.rx.days(days));
      out.push(`${L.rx.medicine(medicineCount, medicineName(line))} ${parts.join(", ")}${code === "en" ? "." : "।"}`);
    } else {
      const advice = ADVICE.find((a) => a.match.test(line));
      out.push(advice ? advice[code] : L.rx.unclear(line));
    }
  }
  return [...new Set(out)].join(" "); // the same advice said twice is said once
}
