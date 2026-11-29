import assert from "node:assert/strict";
import { test } from "node:test";
import { addCheckin, applyExtraction, newPatient, queueOrder } from "../server/domain/patient.js";
import { findRedFlags, matchGlossary } from "../server/domain/triage.js";
import * as rules from "../server/services/rules.js";

test("every emergency from the brief is caught", () => {
  assert.deepEqual(findRedFlags("subah se chest mein pressure hai"), ["chest pain"]);
  assert.deepEqual(findRedFlags("सांस फूल रही है"), ["breathlessness"]);
  assert.deepEqual(findRedFlags("bahut khoon aa raha hai"), ["heavy bleeding"]);
  assert.deepEqual(findRedFlags("kal behosh ho gaya tha"), ["fainting"]);
  assert.deepEqual(findRedFlags("pet mein dard hai", { pregnant: true }), ["pregnancy with pain or bleeding"]);
  assert.deepEqual(findRedFlags("kamar mein dard hai"), []);
});

test("single words match whole words only", () => {
  assert.equal(matchGlossary("petrol pump pe kaam").some((m) => m.english === "abdomen"), false);
  assert.equal(matchGlossary("pet mein dard").some((m) => m.english === "abdominal pain"), true);
});

test("rules extract a Bhojpuri complaint and keep the original words", () => {
  const ex = rules.extractAnswer({ slot: "complaint", text: "हमार कमर बइठ गइल बा, पाँच दिन से", mode: "open", patient: {} });
  assert.equal(ex.understood, true);
  assert.equal(ex.language, "bho");
  assert.equal(ex.duration.english, "5 days");
  assert.equal(ex.location.english, "lower back");
  assert.match(ex.complaint.english, /lower back pain/);
  assert.equal(ex.complaint.original, "हमार कमर बइठ गइल बा, पाँच दिन से");
});

test("an age is not mistaken for a duration", () => {
  const ex = rules.extractAnswer({ slot: "intake", text: "main 40 saal ki aurat hoon", mode: "open", patient: {} });
  assert.equal(ex.age, 40);
  assert.equal(ex.sex, "female");
  assert.equal(ex.duration.english, "");
});

test("unknown medicines are never guessed", () => {
  const ex = rules.extractAnswer({ slot: "meds", text: "haan ek goli leta hoon dukaan wali", mode: "open", patient: {} });
  assert.match(ex.meds.english, /unclear – check with patient/);
  const colour = rules.extractAnswer({ slot: "meds", text: "peeli goli li thi", mode: "open", patient: {} });
  assert.equal(colour.phrases[0].unclear, true);
});

test("prescription explanation in Hindi has no guesswork", () => {
  const text = rules.explain("Paracetamol 650 mg three times a day after food for 5 days.\nAvoid lifting heavy weight.", "hi");
  assert.match(text, /Paracetamol/);
  assert.match(text, /दिन में तीन बार/);
  assert.match(text, /खाना खाने के बाद/);
  assert.match(text, /5 दिन तक/);
  assert.match(text, /भारी सामान मत उठाइए/);
  assert.match(text, /^दवाई 1 \(Paracetamol\): दिन में तीन बार/);
});

test("ORS is its own advice, not 'drink water'", () => {
  const text = rules.explain("ORS after every loose motion.\nDrink plenty of water.", "hi");
  assert.equal(text, "ORS का घोल पीजिए, जैसे डॉक्टर ने बताया। खूब पानी पीजिए।");
});

test("advice with a frequency is not mistaken for a medicine", () => {
  const text = rules.explain("Hot water compress twice daily.", "hi");
  assert.equal(text, "गरम पानी से सिकाई कीजिए।");
});

test("merging fills empty fields; corrections overwrite", () => {
  const p = newPatient("999");
  applyExtraction(p, { ...rules.emptyExtraction(), duration: { original: "do hafte", english: "2 weeks" } });
  applyExtraction(p, { ...rules.emptyExtraction(), duration: { original: "teen hafte", english: "3 weeks" } });
  assert.equal(p.duration.english, "2 weeks");
  applyExtraction(p, { ...rules.emptyExtraction(), duration: { original: "teen hafte", english: "3 weeks" } }, { overwrite: true });
  assert.equal(p.duration.english, "3 weeks");
});

test("two missed doses or 'worse' flags the patient", () => {
  const p = newPatient("1");
  addCheckin(p, "no");
  assert.equal(p.flagged, false);
  addCheckin(p, "no");
  assert.equal(p.flagged, true);
  const q = addCheckin(newPatient("2"), "worse");
  assert.equal(q.flagged, true);
});

test("queue: RED first, then flagged, then waiting", () => {
  const at = (s) => `2026-11-29T0${s}:00:00.000Z`;
  const list = [
    { status: "waiting", createdAt: at(1) },
    { status: "seen", flagged: true, createdAt: at(2) },
    { status: "red", createdAt: at(3) },
  ].sort(queueOrder);
  assert.deepEqual(list.map((p) => p.status), ["red", "seen", "waiting"]);
});
