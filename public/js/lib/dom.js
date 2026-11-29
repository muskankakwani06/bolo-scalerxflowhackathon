/** Tiny DOM helpers. */

export const $ = (selector, root = document) => root.querySelector(selector);

/** Escape text for safe use inside HTML template strings. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Show a short message at the bottom of the screen. */
export function toast(message, ms = 3000) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Show whether the language engine is Claude or the offline rules. */
export async function showEngineBadge(el, api) {
  try {
    const { llm, model } = await api.status();
    el.textContent = llm ? `AI: Claude` : "AI: offline rules";
    el.title = llm ? model : "Set ANTHROPIC_API_KEY to use Claude";
    el.className = `badge ${llm ? "badge-primary" : "badge-amber"}`;
  } catch {
    el.textContent = "server offline";
    el.className = "badge badge-red";
  }
}
