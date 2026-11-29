/**
 * Kiosk intake operations. The kiosk (browser) decides *what to ask next*
 * using shared/intake.js; this module decides *what an answer means* and
 * keeps the record saved after every step, so a dropped session can resume.
 */
import { lang } from "../../shared/languages.js";
import { parseLanguageRequest, scriptLanguage } from "../domain/parse.js";
import { applyExtraction, generateToken, newPatient, restartIntake } from "../domain/patient.js";
import * as engine from "./engine.js";

export function createIntake(store) {
  const log = (patient, role, text) => patient.transcript.push({ role, text, at: new Date().toISOString() });

  /** Give the patient a token and move them into the doctor's queue. */
  function finalize(patient, { status = "waiting", incomplete = false } = {}) {
    if (!patient.token) patient.token = generateToken(store.all());
    patient.status = status;
    patient.incomplete = patient.incomplete || incomplete;
    return store.save(patient);
  }

  return {
    /** Start a session, or resume the unfinished one for this phone number. */
    start(phone) {
      const existing = store.findInProgress(phone);
      if (existing) return { patient: existing, resumed: true };
      return { patient: store.save(newPatient(phone)), resumed: false };
    },

    /**
     * Process one answer. Returns { patient, understood, emergency }.
     * `lastAttempt`: the kiosk will not ask this question again, so keep
     * whatever we have and mark it unclear rather than lose it.
     */
    async answer(patient, { slot, question, text, mode = "open", lastAttempt = false }) {
      log(patient, "bolo", question);
      log(patient, "patient", text);

      // "Bangla" / "Odia mein bolo": switch language; the kiosk asks the same question again.
      const requested = parseLanguageRequest(text);
      if (requested) {
        // Answers so far were heard in another language: start the questions again.
        if (requested !== patient.lang && Object.keys(patient.asked).length) restartIntake(patient);
        patient.lang = requested;
        patient.langLocked = true;
        return { patient: store.save(patient), understood: false, emergency: false, languageChanged: true };
      }

      const ex = await engine.extractAnswer({ slot, question, text, mode, patient });
      applyExtraction(patient, ex);
      // Flow types in the script of the language spoken, so a non-Latin script is certain;
      // for Devanagari and Latin text the words decide (Hindi vs Bhojpuri vs English).
      if (!patient.langLocked && (slot === "complaint" || !patient.lang)) patient.lang = scriptLanguage(text) ?? ex.language;

      const understood = Boolean(ex.understood);
      if (understood || lastAttempt) patient.asked[slot] = true;
      if (!understood && lastAttempt && text.trim()) {
        patient.phrases.push({ original: text.trim(), english: `unclear answer to "${slot}" – check with patient`, unclear: true });
      }

      const emergency = patient.redFlags.length > 0;
      if (emergency) return { patient: finalize(patient, { status: "red" }), understood, emergency };
      return { patient: store.save(patient), understood, emergency, source: ex.source };
    },

    /** The read-back text, in the patient's language. */
    async summary(patient) {
      const result = await engine.summarize(patient);
      log(patient, "bolo", `${lang(patient.lang).confirmIntro} ${result.text}`);
      store.save(patient);
      return result;
    },

    /** Apply a correction the patient spoke after the read-back. */
    async correct(patient, text) {
      log(patient, "patient", text);
      patient.corrections.push(text);
      const ex = await engine.extractCorrection({ text, patient });
      applyExtraction(patient, ex, { overwrite: true });
      const emergency = patient.redFlags.length > 0;
      if (emergency) return { patient: finalize(patient, { status: "red" }), emergency };
      return { patient: store.save(patient), emergency };
    },

    /** End the intake. `reason`: "confirmed", "disputed" (still wrong after a fix) or "silent". */
    end(patient, reason = "confirmed") {
      if (reason === "disputed") patient.summaryDisputed = true;
      return finalize(patient, { incomplete: reason === "silent" });
    },
  };
}
