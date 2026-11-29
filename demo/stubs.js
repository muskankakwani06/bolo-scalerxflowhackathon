/** Browser replacements for server-only modules in the demo build. */

// for server/services/llm.js: the static demo never calls Claude
export const llmEnabled = false;
export async function askJson() {
  throw new Error("LLM not available in the demo");
}

// for node:crypto
export const randomUUID = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
