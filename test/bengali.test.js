import assert from "node:assert/strict";
import { test } from "node:test";
import { lang, languageName } from "../shared/languages.js";
import { parseYesNo } from "../shared/text.js";
import { detectLanguage, parseAge, parseConditions, parseDuration, parseLanguageRequest, parseSex, scriptLanguage } from "../server/domain/parse.js";
import { findRedFlags } from "../server/domain/triage.js";
import * as rules from "../server/services/rules.js";

test("Wispr Flow's script decides the language", () => {
  assert.equal(detectLanguage("আমার তিন দিন ধরে পেটে ব্যথা"), "bn");
  assert.equal(detectLanguage("ମୋର ଆଣ୍ଠୁ ବିନ୍ଧା"), "or");
  assert.equal(detectLanguage("எனக்கு காய்ச்சல்"), "ta");
  assert.equal(scriptLanguage("मुझे बुखार है"), null); // Devanagari: the words decide
  assert.equal(scriptLanguage("mujhe bukhar hai"), null);
});

test("languages without Bolo strings are named, and Bolo replies in Hindi", () => {
  assert.equal(languageName("bn"), "Bengali");
  assert.equal(languageName("ta"), "Tamil (Bolo replied in Hindi)");
  assert.equal(lang("ta").name, "Hindi");
  assert.equal(lang("bn").questions.fever.open, "জ্বর আছে কি?");
});

test("Bengali parsing: duration, age, sex, illness, yes/no", () => {
  assert.equal(parseDuration("তিন দিন ধরে")?.english, "3 days");
  assert.equal(parseDuration("দুই সপ্তাহ")?.english, "2 weeks");
  assert.equal(parseDuration("৫ দিন")?.english, "5 days");
  assert.equal(parseAge("আমার বয়স ৪৫ বছর"), 45);
  assert.equal(parseSex("আমি মহিলা"), "female");
  assert.deepEqual(parseConditions("হ্যাঁ সুগার আছে"), ["Diabetes (sugar)"]);
  assert.equal(parseYesNo("হ্যাঁ"), "yes");
  assert.equal(parseYesNo("না, জ্বর নেই"), "no");
  assert.equal(parseYesNo("জানি না"), null);
});

test("Bengali emergencies are caught", () => {
  assert.deepEqual(findRedFlags("বুকে ব্যথা আর শ্বাসকষ্ট হচ্ছে"), ["chest pain", "breathlessness"]);
});

test("a Bengali complaint and prescription", () => {
  const ex = rules.extractAnswer({ slot: "complaint", text: "আমার তিন দিন ধরে পেটে ব্যথা আর বমি", mode: "open", patient: {} });
  assert.equal(ex.language, "bn");
  assert.equal(ex.duration.english, "3 days");
  assert.match(ex.complaint.english, /abdominal pain/);
  assert.match(ex.complaint.english, /vomiting/);
  assert.equal(ex.location.english, "abdomen"); // "পেটে" = in the stomach
  const text = rules.explain("Paracetamol 500 mg twice a day after food for 3 days.\nDrink plenty of water.", "bn");
  assert.equal(text, "ওষুধ 1 (Paracetamol): দিনে দুই বার, খাওয়ার পরে, 3 দিন। প্রচুর জল খান।");
});

test("the patient can name their language", () => {
  assert.equal(parseLanguageRequest("बांग्ला"), "bn");
  assert.equal(parseLanguageRequest("Odia mein bolo"), "or");
  assert.equal(parseLanguageRequest("भोजपुरी"), "bho");
  assert.equal(parseLanguageRequest("mujhe hindi mein samajh nahi aata, pet mein dard hai"), null); // a description, not a request
  assert.equal(parseLanguageRequest("pet mein dard"), null);
});
