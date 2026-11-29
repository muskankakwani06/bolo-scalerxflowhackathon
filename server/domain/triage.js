/**
 * Glossary matching and emergency detection.
 * This runs locally on every answer, before (and regardless of) the LLM,
 * so an emergency is never missed because of a slow or failed API call.
 */
import { normalize } from "../../shared/text.js";
import { GLOSSARY } from "./glossary.js";

/**
 * Does the variant occur in the padded text? Single words must match a whole
 * word ("pet" must not match "petrol"); phrases may end mid-word so that
 * inflections still match ("saans phool" matches "saans phoolti hai").
 */
function occurs(padded, variant) {
  const v = normalize(variant);
  return v.includes(" ") ? padded.includes(` ${v}`) : padded.includes(` ${v} `);
}

/** All glossary entries found in the text, with the variant that matched. */
export function matchGlossary(text) {
  const padded = ` ${normalize(text)} `;
  const found = [];
  for (const entry of GLOSSARY) {
    const variant = entry.variants.find((v) => occurs(padded, v));
    if (variant) found.push({ ...entry, matched: variant });
  }
  return found;
}

const PAIN_OR_BLEEDING = ["dard", "pain", "khoon", "bleeding", "दर्द", "दरद", "खून", "ବିନ୍ଧା", "ଯନ୍ତ୍ରଣା", "ରକ୍ତ", "ব্যথা", "রক্ত"];

/**
 * Emergency signs in this answer, in plain English.
 * Pregnancy + pain or bleeding is an emergency even if each alone is not.
 */
export function findRedFlags(text, patient = {}) {
  const flags = matchGlossary(text).filter((e) => e.kind === "red").map((e) => e.english);
  const context = normalize(`${text} ${patient.complaint?.original ?? ""}`);
  if (patient.pregnant === true && PAIN_OR_BLEEDING.some((w) => context.includes(normalize(w)))) {
    flags.push("pregnancy with pain or bleeding");
  }
  return [...new Set(flags)];
}
