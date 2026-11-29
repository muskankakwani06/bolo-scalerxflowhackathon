import assert from "node:assert/strict";
import { test } from "node:test";
import { nextSlot } from "../shared/intake.js";
import { parseYesNo } from "../shared/text.js";
import { detectLanguage, parseAge, parseConditions, parseDuration, parseSex } from "../server/domain/parse.js";

test("yes/no in every language, negation wins, keypad digits only when bare", () => {
  assert.equal(parseYesNo("haan ji"), "yes");
  assert.equal(parseYesNo("हाँ"), "yes");
  assert.equal(parseYesNo("ହଁ"), "yes");
  assert.equal(parseYesNo("sahi nahi hai"), "no");
  assert.equal(parseYesNo("ना"), "no");
  assert.equal(parseYesNo("1"), "yes");
  assert.equal(parseYesNo("2"), "no");
  assert.equal(parseYesNo("haan 2 din se"), "yes");
  assert.equal(parseYesNo("pata nahi"), null);
  assert.equal(parseYesNo("मालूम नहीं"), null);
  assert.equal(parseYesNo("kamar mein dard"), null);
});

test("durations in Hinglish, Hindi, Bhojpuri and Odia", () => {
  assert.equal(parseDuration("do hafte se")?.english, "2 weeks");
  assert.equal(parseDuration("mujhe do hafte se dard hai")?.original, "do hafte"); // just the time, for the read-back
  assert.equal(parseDuration("पाँच दिन से")?.english, "5 days");
  assert.equal(parseDuration("3 mahine")?.english, "3 months");
  assert.equal(parseDuration("ଦୁଇ ସପ୍ତାହ ହେଲା")?.english, "2 weeks");
  assert.equal(parseDuration("कल से")?.english, "1 day");
  assert.equal(parseDuration("bahut dard hai"), null);
});

test("age and sex", () => {
  assert.equal(parseAge("main 34 saal ka aadmi hoon"), 34);
  assert.equal(parseAge("६८ बरिस"), 68);
  assert.equal(parseSex("main aurat hoon"), "female");
  assert.equal(parseSex("मरद"), "male");
  assert.equal(parseSex("ମହିଳା"), "female");
});

test("past illness", () => {
  assert.deepEqual(parseConditions("haan BP aur sugar hai"), ["Hypertension (BP)", "Diabetes (sugar)"]);
  assert.deepEqual(parseConditions("नहीं"), []);
});

test("language detection: script first, then dialect markers", () => {
  assert.equal(detectLanguage("ମୋର ଆଣ୍ଠୁ ବିନ୍ଧା"), "or");
  assert.equal(detectLanguage("हमार कमर बइठ गइल बा"), "bho");
  assert.equal(detectLanguage("मेरे पेट में दर्द है"), "hi");
  assert.equal(detectLanguage("mujhe chest mein dard hai"), "hi");
  assert.equal(detectLanguage("I have a headache"), "en");
});

test("intake asks only what is missing", () => {
  const p = { asked: {}, complaint: null, age: null, sex: null };
  assert.equal(nextSlot(p), "complaint");
  Object.assign(p, { complaint: { original: "x" }, age: 30, sex: "male", duration: { original: "2 din" } });
  p.asked.complaint = true;
  assert.equal(nextSlot(p), "location"); // intake and duration already known
  Object.assign(p, { location: {}, fever: false, meds: {}, history: {} });
  assert.equal(nextSlot(p), null); // pregnancy not asked for men
  Object.assign(p, { sex: "female", age: 28 });
  assert.equal(nextSlot(p), "pregnancy");
});
