/**
 * The demo build's stand-in for the server: the same intake and care services,
 * running in the browser on an in-memory store. Same method names as
 * public/js/lib/api.js, so the kiosk and doctor code run unchanged.
 * Uses the offline rules (no Claude call from a static page). Data resets on reload.
 */
import seed from "../data/seed.json";
import { queueOrder } from "../server/domain/patient.js";
import { createCare } from "../server/services/care.js";
import { createIntake } from "../server/services/intake.js";

const patients = structuredClone(seed);
const store = {
  audioDir: "",
  all: () => patients,
  get: (id) => patients.find((p) => p.id === id) ?? null,
  findInProgress: (phone) => (phone && patients.find((p) => p.phone === phone && p.status === "in_progress")) || null,
  save(patient) {
    patient.updatedAt = new Date().toISOString();
    const i = patients.findIndex((p) => p.id === patient.id);
    if (i === -1) patients.push(patient);
    else patients[i] = patient;
    return patient;
  },
};
const intake = createIntake(store);
const care = createCare(store);

/** Behave like an HTTP call: async, and the caller gets its own copy. */
const reply = async (value) => structuredClone(await value);
const find = (id) => {
  const p = store.get(id);
  if (!p) throw new Error("Patient not found");
  return p;
};

export const api = {
  status: () => reply({ llm: false, model: null }),

  start: (phone) => reply(intake.start(String(phone ?? "").replace(/\D/g, "") || null)),
  answer: (id, body) => reply(intake.answer(find(id), { ...body, text: String(body.text ?? "") })),
  summary: (id) => reply(intake.summary(find(id))),
  correct: (id, text) => reply(intake.correct(find(id), text)),
  end: (id, reason) => reply(intake.end(find(id), reason)),
  uploadAudio: async () => null, // recordings are not kept in the demo

  list: (q = "") => {
    const digits = String(q).replace(/\D/g, "");
    return reply(patients.filter((p) => !digits || p.token?.includes(digits) || p.phone?.includes(digits)).sort(queueOrder));
  },
  get: (id) => reply(find(id)),
  approve: (id, text) => reply(care.approvePrescription(find(id), text)),
  replay: (id) => reply(care.recordReplay(find(id))),
  checkin: (id, answer) => reply(care.checkin(find(id), answer)),
  saveNotes: (id, notes) => reply(care.saveNotes(find(id), notes)),
};
