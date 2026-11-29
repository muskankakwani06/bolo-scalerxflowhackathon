/** End-to-end through HTTP, with the offline rules (no API key needed). */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { createApp } from "../server/app.js";
import { Store } from "../server/store.js";

let server, base;
const call = async (method, url, body) => {
  const res = await fetch(base + url, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bolo-test-"));
  const store = new Store({ dir, seedFile: path.resolve("data/seed.json") });
  server = createApp(store).listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

test("seeded queue puts the RED patient on top", async () => {
  const { body } = await call("GET", "/patients");
  assert.equal(body[0].id, "demo-arjun");
  assert.equal(body.length, 3);
  const search = await call("GET", "/patients?q=2087");
  assert.deepEqual(search.body.map((p) => p.id), ["demo-sabitri"]);
});

test("a full kiosk intake, a dropped session that resumes, and a token", async () => {
  const { body: started } = await call("POST", "/patients", { phone: "90000 11111" });
  const id = started.patient.id;
  assert.equal(started.resumed, false);

  let r = await call("POST", `/patients/${id}/answers`, { slot: "complaint", question: "?", text: "mujhe do hafte se pet mein dard hai" });
  assert.equal(r.body.understood, true);
  assert.equal(r.body.patient.lang, "hi");
  assert.equal(r.body.patient.duration.english, "2 weeks");

  // Session drops; the same phone number resumes the same record.
  const { body: resumed } = await call("POST", "/patients", { phone: "9000011111" });
  assert.equal(resumed.resumed, true);
  assert.equal(resumed.patient.id, id);

  r = await call("POST", `/patients/${id}/answers`, { slot: "fever", question: "?", text: "nahi", mode: "open" });
  assert.equal(r.body.patient.fever, false);

  r = await call("POST", `/patients/${id}/corrections`, { text: "teen hafte ho gaye" });
  assert.equal(r.body.patient.duration.english, "3 weeks");

  const summary = await call("POST", `/patients/${id}/summary`);
  assert.match(summary.body.text, /pet mein dard/);

  r = await call("POST", `/patients/${id}/end`, { reason: "confirmed" });
  assert.match(r.body.token, /^\d{4}$/);
  assert.equal(r.body.status, "waiting");
});

test("an emergency stops the intake and marks the patient RED", async () => {
  const { body } = await call("POST", "/patients", { phone: "9000022222" });
  const r = await call("POST", `/patients/${body.patient.id}/answers`, { slot: "complaint", question: "?", text: "saans phool rahi hai, chakkar aa raha" });
  assert.equal(r.body.emergency, true);
  assert.equal(r.body.patient.status, "red");
  assert.match(r.body.patient.token, /^\d{4}$/);
});

test("saying a language name switches Bolo's language and keeps it", async () => {
  const { body } = await call("POST", "/patients", { phone: "9000055555" });
  const id = body.patient.id;
  let r = await call("POST", `/patients/${id}/answers`, { slot: "complaint", question: "?", text: "Bangla" });
  assert.equal(r.body.languageChanged, true);
  assert.equal(r.body.patient.lang, "bn");
  assert.equal(r.body.patient.asked.complaint, undefined); // the question is asked again
  r = await call("POST", `/patients/${id}/answers`, { slot: "complaint", question: "?", text: "pet mein dard hai teen din se" });
  assert.equal(r.body.patient.lang, "bn"); // locked: Roman text doesn't switch it back
});

test("switching language later restarts the questions in the new language", async () => {
  const { body } = await call("POST", "/patients", { phone: "9000066666" });
  const id = body.patient.id;
  await call("POST", `/patients/${id}/answers`, { slot: "complaint", question: "?", text: "आमार पेटे बेथा" }); // misheard
  const r = await call("POST", `/patients/${id}/answers`, { slot: "intake", question: "?", text: "बांग्ला" });
  assert.equal(r.body.patient.lang, "bn");
  assert.equal(r.body.patient.complaint, null);
  assert.deepEqual(r.body.patient.asked, {}); // the complaint will be asked again, in Bengali
});

test("prescription approval and check-ins", async () => {
  let r = await call("POST", "/patients/demo-ramesh/prescription", { text: "Paracetamol 650 mg twice a day after food for 3 days" });
  assert.match(r.body.prescription.explanation, /दू बेर/);
  assert.equal(r.body.status, "seen");
  await call("POST", "/patients/demo-ramesh/checkins", { answer: "no" });
  r = await call("POST", "/patients/demo-ramesh/checkins", { answer: "no" });
  assert.equal(r.body.flagged, true);
  const bad = await call("POST", "/patients/demo-ramesh/checkins", { answer: "maybe" });
  assert.equal(bad.status, 400);
});
