/**
 * The patient record and the rules that change it.
 *
 * Shape (all fields optional until filled):
 * {
 *   id, token, phone, createdAt, updatedAt,
 *   status: "in_progress" | "waiting" | "red" | "seen",
 *   lang: "hi" | "bho" | "or" | "bn" | "en" (or another detected code), langLocked,
 *   age, sex: "male" | "female",
 *   complaint, duration, location, meds, history: { original, english },
 *   fever, pregnant: true | false,
 *   otherSymptoms: string[], redFlags: string[],
 *   phrases: [{ original, english, unclear }],
 *   asked: { [slot]: true },          // which intake questions are done
 *   transcript: [{ role: "bolo" | "patient", text, at }],
 *   incomplete, corrections: string[], summaryDisputed,
 *   audio: "file.webm" | null,
 *   prescription: { doctorText, explanation, approvedAt, replays } | null,
 *   notes, checkins: [{ answer: "yes" | "no" | "worse", at }], flagged, flagReason
 * }
 */
import { randomUUID } from "node:crypto";

export function newPatient(phone) {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    token: null,
    phone: phone || null,
    createdAt: now,
    updatedAt: now,
    status: "in_progress",
    lang: null,
    langLocked: false, // the patient named their language; don't re-detect it
    age: null,
    sex: null,
    complaint: null,
    duration: null,
    location: null,
    fever: null,
    meds: null,
    history: null,
    pregnant: null,
    otherSymptoms: [],
    redFlags: [],
    phrases: [],
    asked: {},
    transcript: [],
    incomplete: false,
    corrections: [],
    summaryDisputed: false,
    audio: null,
    prescription: null,
    notes: "",
    checkins: [],
    flagged: false,
    flagReason: null,
  };
}

const TEXT_FIELDS = ["complaint", "duration", "location", "meds", "history"];
const YES_NO = { yes: true, no: false };

const hasText = (field) => Boolean(field && (field.original?.trim() || field.english?.trim()));

/**
 * Merge an extraction (from the LLM or the rules, same shape) into the record.
 * With `overwrite` (patient corrections), new values replace old ones;
 * otherwise only empty fields are filled.
 */
export function applyExtraction(patient, ex, { overwrite = false } = {}) {
  for (const key of TEXT_FIELDS) {
    if (hasText(ex[key]) && (overwrite || !patient[key])) {
      patient[key] = { original: ex[key].original.trim(), english: ex[key].english.trim() };
    }
  }
  if (ex.fever in YES_NO && (overwrite || patient.fever == null)) patient.fever = YES_NO[ex.fever];
  if (ex.pregnant in YES_NO && (overwrite || patient.pregnant == null)) patient.pregnant = YES_NO[ex.pregnant];
  if (ex.age > 0 && (overwrite || patient.age == null)) patient.age = ex.age;
  if ((ex.sex === "male" || ex.sex === "female") && (overwrite || !patient.sex)) patient.sex = ex.sex;

  patient.otherSymptoms = unique([...patient.otherSymptoms, ...(ex.otherSymptoms ?? [])]);
  patient.redFlags = unique([...patient.redFlags, ...(ex.redFlags ?? [])]);
  for (const phrase of ex.phrases ?? []) {
    if (phrase.original && !patient.phrases.some((p) => p.original === phrase.original)) {
      patient.phrases.push({ original: phrase.original, english: phrase.english, unclear: Boolean(phrase.unclear) });
    }
  }
  return patient;
}

function unique(list) {
  return [...new Set(list.map((s) => s.trim()).filter(Boolean))];
}

/**
 * Forget the intake answers (not the transcript or red flags) so the questions are
 * asked again. Used when the patient names their language: earlier answers were heard
 * in the wrong language and can't be trusted.
 */
export function restartIntake(patient) {
  for (const key of ["complaint", "duration", "location", "fever", "meds", "history", "pregnant", "age", "sex"]) patient[key] = null;
  patient.otherSymptoms = [];
  patient.phrases = [];
  patient.asked = {};
  return patient;
}

/** A 4-digit token not used by anyone in `existing`. */
export function generateToken(existing) {
  const used = new Set(existing.map((p) => p.token).filter(Boolean));
  for (;;) {
    const token = String(1000 + Math.floor(Math.random() * 9000));
    if (!used.has(token)) return token;
  }
}

/** Record a daily check-in and update the flag. Two "no" answers or any "worse" flags the patient. */
export function addCheckin(patient, answer) {
  patient.checkins.push({ answer, at: new Date().toISOString() });
  const noCount = patient.checkins.filter((c) => c.answer === "no").length;
  if (answer === "worse") {
    patient.flagged = true;
    patient.flagReason = "Patient says they are getting worse";
  } else if (noCount >= 2) {
    patient.flagged = true;
    patient.flagReason = `Missed medicine on ${noCount} days`;
  }
  return patient;
}

const STATUS_RANK = { red: 0, waiting: 2, in_progress: 3, seen: 4 };

/** Doctor's queue order: RED, then flagged, then waiting by arrival, then in kiosk, then seen. */
export function queueOrder(a, b) {
  const rank = (p) => (p.status === "red" ? 0 : p.flagged ? 1 : STATUS_RANK[p.status] ?? 5);
  return rank(a) - rank(b) || a.createdAt.localeCompare(b.createdAt);
}
