/**
 * Small text helpers shared by the browser and the server.
 * Everything here is pure (no I/O) so it is easy to test.
 */

/**
 * Normalise text for matching: lower-case, NFC, no nukta, one space.
 * Dictation tools spell "ज़्यादा" and "ज्यादा" either way; we treat them as equal.
 */
export function normalize(text = "") {
  return String(text)
    .normalize("NFC")
    .toLowerCase()
    .replace(/़/g, "") // Devanagari nukta
    .replace(/ँ/g, "ं") // chandrabindu -> anusvara
    .replace(/[।|,.!?;:"'()\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(text) {
  return normalize(text).split(" ").filter(Boolean);
}

const YES = ["haan", "haa", "ha", "han", "hanji", "ji", "yes", "yeah", "sahi", "theek", "thik",
  "हां", "हा", "जी", "सही", "ठीक", "ହଁ", "ହଁ", "ଠିକ୍", "ଠିକ"];
const NO = ["na", "nahi", "nahin", "nai", "no", "galat",
  "ना", "नहीं", "नही", "गलत", "ନା", "ନାହିଁ", "ନାହିଁ", "ଭୁଲ"];

/**
 * Read a yes/no answer in any supported language.
 * Returns "yes", "no" or null. A negation anywhere wins ("sahi nahi hai" is no).
 */
export function parseYesNo(text) {
  // A bare keypad press: 1 = yes, 2 = no. Digits inside sentences ("2 din se") are not answers.
  const bare = normalize(text);
  if (bare === "1") return "yes";
  if (bare === "2") return "no";
  const words = new Set(tokens(text));
  const has = (list) => list.some((w) => words.has(normalize(w)));
  if (has(NO)) return "no";
  if (has(YES)) return "yes";
  return null;
}
