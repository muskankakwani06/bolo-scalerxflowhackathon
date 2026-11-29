/**
 * Prompts and JSON schemas for the LLM. Kept in one file so the wording
 * can be reviewed (and tuned) without touching any logic.
 */

const SYSTEM = `You are the language engine of Bolo, a voice intake helper at Indian government hospital OPDs.
Patients speak Hindi, Bhojpuri, Odia, English, or a mix. Their words were transcribed by a dictation tool and may contain errors.

Rules you must always follow:
- Never diagnose and never suggest any medicine, dose or treatment.
- Keep the patient's own words, exactly as given, in every "original" field.
- "english" is a short, plain clinical meaning for a doctor, e.g. "kamar baith gayi" -> "lower back pain / weakness".
- If you are not sure what a phrase or medicine name means, keep it, set unclear=true, and write "unclear – check with patient". Never guess medicine names.
- Leave a field empty ("" text, "unknown", or 0 for age) when the patient did not say it.`;

// ---------- extraction (answers and corrections) ----------

const textField = {
  type: "object",
  properties: { original: { type: "string" }, english: { type: "string" } },
  required: ["original", "english"],
  additionalProperties: false,
};
const yesNoUnknown = { type: "string", enum: ["yes", "no", "unknown"] };

export const EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["understood", "language", "complaint", "duration", "location", "fever", "meds", "history",
    "age", "sex", "pregnant", "otherSymptoms", "phrases", "redFlags"],
  properties: {
    understood: { type: "boolean" },
    language: { type: "string", enum: ["hi", "bho", "or", "bn", "en"] },
    complaint: textField,
    duration: textField,
    location: textField,
    fever: yesNoUnknown,
    meds: textField,
    history: textField,
    age: { type: "integer" },
    sex: { type: "string", enum: ["male", "female", "unknown"] },
    pregnant: yesNoUnknown,
    otherSymptoms: { type: "array", items: { type: "string" } },
    phrases: {
      type: "array",
      items: {
        type: "object",
        properties: { original: { type: "string" }, english: { type: "string" }, unclear: { type: "boolean" } },
        required: ["original", "english", "unclear"],
        additionalProperties: false,
      },
    },
    redFlags: { type: "array", items: { type: "string" } },
  },
};

const EXTRACTION_GUIDE = `Fill the JSON from what the patient said.
- understood: false if the answer is empty, off-topic, or too garbled to use.
- language: the dominant language of the answer. "hi" for Hindi or Hinglish, "bho" for Bhojpuri, "or" for Odia, "bn" for Bengali, "en" for English.
- complaint: the main problem. duration: since when. location: where in the body.
- meds: medicines the patient takes now. If the name is unclear or only a colour is given, english = "unclear – check with patient: <what they said>".
- history: past BP, sugar (diabetes), TB or other long illness; english "none reported" if they say no.
- otherSymptoms: other symptoms in plain English.
- phrases: 1-3 everyday or dialect phrases worth showing the doctor, with their meaning.
- redFlags: only these, in English, if present: chest pain, breathlessness, heavy bleeding, fainting, pregnancy with pain or bleeding.`;

/** Prompt for one answer to one intake question. */
export function answerPrompt({ slot, question, text, mode, patient, hints }) {
  return {
    system: SYSTEM,
    schema: EXTRACTION_SCHEMA,
    prompt: `${EXTRACTION_GUIDE}

Bolo asked (${slot}${mode === "yesno" ? ", yes/no question" : ""}): ${question}
Patient answered: """${text}"""

What we already know: ${JSON.stringify(compactRecord(patient))}
Glossary matches for this answer: ${JSON.stringify(hints)}`,
  };
}

/** Prompt for a correction after the read-back ("no, it is three weeks"). */
export function correctionPrompt({ text, patient }) {
  return {
    system: SYSTEM,
    schema: EXTRACTION_SCHEMA,
    prompt: `${EXTRACTION_GUIDE}

Bolo read the summary back and the patient corrected it.
Current record: ${JSON.stringify(compactRecord(patient))}
Patient's correction: """${text}"""

Fill ONLY the fields the patient is changing, with the corrected values. Leave every other field empty.`,
  };
}

// ---------- read-back summary ----------

export const SUMMARY_SCHEMA = {
  type: "object",
  properties: { summary: { type: "string" } },
  required: ["summary"],
  additionalProperties: false,
};

export function summaryPrompt({ patient, languageName }) {
  return {
    system: SYSTEM,
    schema: SUMMARY_SCHEMA,
    prompt: `Write the read-back Bolo will speak to the patient, in ${languageName}, in that language's own script.
- 2 or 3 short spoken sentences, plain everyday words, starting directly with the facts (no greeting, no question).
- Use the patient's own words where you can. Add nothing that is not in the record. No diagnosis.

Record: ${JSON.stringify(compactRecord(patient))}`,
  };
}

// ---------- prescription explanation ----------

export const EXPLANATION_SCHEMA = SUMMARY_SCHEMA;

export function explanationPrompt({ doctorText, languageName }) {
  return {
    system: SYSTEM.replace("Never diagnose and never suggest any medicine, dose or treatment.",
      "Never diagnose and never add any medicine, dose or advice the doctor did not write."),
    schema: EXPLANATION_SCHEMA,
    prompt: `The doctor approved this prescription:
"""${doctorText}"""

Write what Bolo will speak to the patient, in ${languageName}, in that language's own script. Put it in "summary".
- Very simple everyday words. No medical terms.
- For each medicine: say its name as printed on the strip, how many times a day, before or after food, and for how many days.
- Then the doctor's advice, in simple words.
- If anything in the prescription is unclear, say the patient should ask the doctor again. Do not guess.
- At most 6 short sentences.`,
  };
}

/** Only the fields the LLM needs; keeps prompts short and avoids sending transcripts twice. */
function compactRecord(p) {
  const { age, sex, lang, complaint, duration, location, fever, meds, history, pregnant, otherSymptoms } = p;
  return { age, sex, lang, complaint, duration, location, fever, meds, history, pregnant, otherSymptoms };
}
