/**
 * The language engine: one function per job. Each one tries Claude first and
 * falls back to the offline rules on any error, so callers never need to know
 * which one ran. `source` in the result says which did ("llm" or "rules").
 */
import { lang } from "../../shared/languages.js";
import { findRedFlags, matchGlossary } from "../domain/triage.js";
import { askJson, llmEnabled } from "./llm.js";
import { answerPrompt, correctionPrompt, explanationPrompt, summaryPrompt } from "./prompts.js";
import * as rules from "./rules.js";

async function withFallback(name, llmCall, rulesCall) {
  if (llmEnabled) {
    try {
      return { ...(await llmCall()), source: "llm" };
    } catch (error) {
      console.warn(`[engine] ${name}: LLM failed, using rules. ${error.message}`);
    }
  }
  return { ...rulesCall(), source: "rules" };
}

/** Extract facts from one answer. Local red-flag checks are always added on top. */
export async function extractAnswer({ slot, question, text, mode, patient }) {
  const hints = matchGlossary(text).map(({ matched, english, kind }) => ({ matched, english, kind }));
  const result = await withFallback(
    "extractAnswer",
    () => askJson(answerPrompt({ slot, question, text, mode, patient, hints })),
    () => rules.extractAnswer({ slot, text, mode, patient }),
  );
  result.redFlags = [...new Set([...result.redFlags, ...findRedFlags(text, patient)])];
  return result;
}

/** Extract only the fields a patient's correction changes. */
export async function extractCorrection({ text, patient }) {
  const result = await withFallback(
    "extractCorrection",
    () => askJson(correctionPrompt({ text, patient })),
    () => rules.extractCorrection({ text, patient }),
  );
  result.redFlags = [...new Set([...result.redFlags, ...findRedFlags(text, patient)])];
  return result;
}

/** The read-back, spoken to the patient in their language. */
export async function summarize(patient) {
  const { summary, source } = await withFallback(
    "summarize",
    () => askJson(summaryPrompt({ patient, languageName: lang(patient.lang).name })),
    () => ({ summary: rules.summarize(patient) }),
  );
  return { text: summary, source };
}

/** The approved prescription in simple words, in the patient's language. */
export async function explainPrescription(doctorText, langCode) {
  const { summary, source } = await withFallback(
    "explainPrescription",
    () => askJson(explanationPrompt({ doctorText, languageName: lang(langCode).name })),
    () => ({ summary: rules.explain(doctorText, langCode) }),
  );
  return { text: summary, source };
}
