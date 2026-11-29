/**
 * The intake script: which questions Bolo asks, and in what order.
 *
 * A "slot" is one question. The kiosk asks `nextSlot(patient)` until it
 * returns null. A slot is skipped when the patient already answered it
 * (for example, the duration was mentioned in the first complaint).
 */

/** Follow-up questions, in order. At most six, as in the brief. */
export const FOLLOW_UPS = ["duration", "location", "fever", "meds", "history", "pregnancy"];

/** Is this slot still worth asking for this patient? */
function isNeeded(slot, p) {
  switch (slot) {
    case "complaint": return !p.complaint;
    case "intake": return p.age == null || p.sex == null;
    case "duration": return !p.duration;
    case "location": return !p.location;
    case "fever": return p.fever == null;
    case "meds": return !p.meds;
    case "history": return !p.history;
    case "pregnancy":
      return p.sex === "female" && (p.age == null || (p.age >= 15 && p.age <= 50)) && p.pregnant == null;
    default: return false;
  }
}

/** Slots still to ask, in order. */
export function pendingSlots(patient) {
  const asked = patient.asked ?? {};
  return ["complaint", "intake", ...FOLLOW_UPS].filter((slot) => !asked[slot] && isNeeded(slot, patient));
}

/** The next question to ask, or null when intake is complete. */
export function nextSlot(patient) {
  return pendingSlots(patient)[0] ?? null;
}
