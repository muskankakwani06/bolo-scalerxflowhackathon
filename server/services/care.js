/**
 * After the consultation: the approved prescription, replays, and daily check-ins.
 */
import { addCheckin } from "../domain/patient.js";
import * as engine from "./engine.js";

export function createCare(store) {
  return {
    /** The doctor approved the dictated prescription: explain it in the patient's language. */
    async approvePrescription(patient, doctorText) {
      const { text, source } = await engine.explainPrescription(doctorText, patient.lang);
      patient.prescription = { doctorText, explanation: text, approvedAt: new Date().toISOString(), replays: 0, source };
      if (patient.status !== "red") patient.status = "seen";
      return store.save(patient);
    },

    /** The patient gave a missed call and heard the explanation again. */
    recordReplay(patient) {
      if (patient.prescription) patient.prescription.replays += 1;
      return store.save(patient);
    },

    /** Daily "Dawai li aaj?" answer: "yes", "no" or "worse". */
    checkin(patient, answer) {
      return store.save(addCheckin(patient, answer));
    },

    saveNotes(patient, notes) {
      patient.notes = notes;
      return store.save(patient);
    },
  };
}
