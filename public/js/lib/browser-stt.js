/**
 * Hands-free listening, like a phone call: the mic opens after Bolo speaks,
 * the patient's words stream in as subtitles, and the turn ends by itself
 * when they pause. Uses the browser's speech recognition (Chrome).
 *
 * Recognition needs the language up front, so the kiosk passes the patient's
 * language tag (Hindi until known). Wispr Flow mode doesn't use this file.
 */
const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;

// A page can turn hands-free off (the shareable demo does: its sandbox blocks the mic).
export const handsFreeAvailable = Boolean(Recognition) && globalThis.BOLO_HANDSFREE !== false;

const BLOCKED = ["not-allowed", "service-not-allowed", "audio-capture", "network", "language-not-supported"];
const MAX_RESTARTS = 20; // Chrome ends a session after a few silent seconds; we quietly restart it

/**
 * Listen for one turn.
 * `result` resolves to { text } | { silent: true } | { unavailable: true, error }.
 *   endPauseMs: how long a pause ends the turn once the patient has spoken
 *   noSpeechMs: how long to wait for the patient to start
 */
export function listenOnce({ tag, endPauseMs = 1500, noSpeechMs = 6000, maxMs = 60000, onInterim }) {
  let rec = null;
  let finals = "";
  let interim = "";
  let restarts = 0;
  let done = false;
  let timer = null;
  let resolveResult;
  const result = new Promise((resolve) => (resolveResult = resolve));
  const text = () => `${finals} ${interim}`.replace(/\s+/g, " ").trim();

  const finish = (value) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    clearTimeout(hardStop);
    try {
      rec.onend = null;
      rec.abort();
    } catch {
      /* already stopped */
    }
    resolveResult(value);
  };
  const arm = (ms, fn) => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };
  const endTurn = () => finish(text() ? { text: text() } : { silent: true });

  function start() {
    rec = new Recognition();
    rec.lang = tag;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finals += ` ${r[0].transcript}`;
        else interim += r[0].transcript;
      }
      onInterim?.(text());
      arm(endPauseMs, endTurn); // every new word pushes the end of the turn back
    };
    rec.onerror = (e) => {
      if (BLOCKED.includes(e.error)) finish({ unavailable: true, error: e.error });
    };
    rec.onend = () => {
      if (done) return;
      if (text()) return endTurn();
      if (++restarts > MAX_RESTARTS) return finish({ silent: true });
      start();
    };
    try {
      rec.start();
    } catch (error) {
      finish({ unavailable: true, error: error.message });
    }
  }

  const hardStop = setTimeout(endTurn, maxMs);
  arm(noSpeechMs, endTurn);
  start();
  return { result, abort: () => finish({ aborted: true }) };
}
