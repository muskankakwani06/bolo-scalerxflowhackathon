/**
 * Waiting for one answer from the patient. Two ways in, both always on:
 *  - Hands-free (`handsFree` given): the browser listens and streams the words
 *    into the answer box as subtitles; a pause ends the turn. Like a phone call.
 *  - Typing / Wispr Flow: text typed into the answer box. The answer is finished when:
 *   - Flow (or anyone) stops typing for SUBMIT_AFTER_TYPING_MS, or
 *   - Enter / the Send button is pressed, or
 *   - in yes/no mode, 1 or 2 is pressed (keypad) or a yes/no button is tapped.
 * Silence: if the mic hears no voice and nothing is typed for SILENCE_MS,
 * we resolve { silent: true } and the kiosk repeats the question.
 */
import { listenOnce } from "../lib/browser-stt.js";

export const SUBMIT_AFTER_TYPING_MS = 1800;
export const SILENCE_MS = 6000;
const NO_MIC_SILENCE_MS = 25000; // without a mic we can't hear talking, so wait longer
const VOICE_LEVEL = 0.04;

/** Thrown when the session is cut off (the "Simulate drop" button). */
export class SessionAborted extends Error {}

/**
 * Resolves to { text, audio } or { silent: true }.
 * handsFree: { tag, endPauseMs, onUnavailable } to listen without any key or button.
 */
export function listen({ input, mic, yesNo = false, record = false, signal, onLevel, handsFree = null }) {
  return new Promise((resolve, reject) => {
    input.value = "";
    input.focus();
    if (record) mic.startRecording();

    const silenceLimit = mic.ok ? SILENCE_MS : NO_MIC_SILENCE_MS;
    let lastActivity = Date.now();
    let typingTimer = null;
    let done = false;

    const finish = async (result) => {
      if (done) return;
      done = true;
      cleanup();
      const audio = record ? await mic.stopRecording() : null;
      resolve({ ...result, audio });
    };
    const submit = () => input.value.trim() && finish({ text: input.value.trim() });

    // Hands-free: words stream into the box as subtitles (setting .value fires no input event).
    const stt = handsFree && listenOnce({
      tag: handsFree.tag,
      endPauseMs: handsFree.endPauseMs,
      noSpeechMs: SILENCE_MS,
      onInterim: (text) => (input.value = text),
    });
    stt?.result.then((r) => {
      if (r.text) finish({ text: r.text });
      else if (r.silent) finish({ silent: true });
      else if (r.unavailable) handsFree.onUnavailable?.(r.error);
    });

    const onInput = () => {
      lastActivity = Date.now();
      clearTimeout(typingTimer);
      if (input.value.trim()) typingTimer = setTimeout(submit, SUBMIT_AFTER_TYPING_MS);
    };
    const onKey = (e) => {
      if (e.key === "Enter" && !e.shiftKey && document.activeElement === input) {
        e.preventDefault();
        submit();
      } else if (yesNo && (e.key === "1" || e.key === "2") && !input.value.trim() && !isOtherTextBox(e.target, input)) {
        e.preventDefault();
        finish({ text: e.key });
      }
    };
    // Buttons (Send, Yes, No) dispatch "bolo:answer"; an empty detail means "send what is typed".
    const onButton = (e) => (e.detail ? finish({ text: e.detail }) : submit());
    const onAbort = () => {
      if (done) return;
      done = true;
      cleanup();
      mic.stopRecording();
      reject(new SessionAborted());
    };
    const poll = setInterval(() => {
      const level = mic.level();
      onLevel?.(level);
      if (level > VOICE_LEVEL) lastActivity = Date.now();
      // (In hands-free mode, speech recognition decides silence instead.)
      if (!stt && !input.value.trim() && Date.now() - lastActivity > silenceLimit) finish({ silent: true });
    }, 150);

    function cleanup() {
      stt?.abort();
      clearTimeout(typingTimer);
      clearInterval(poll);
      onLevel?.(0);
      input.removeEventListener("input", onInput);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("bolo:answer", onButton);
      signal?.removeEventListener("abort", onAbort);
    }

    input.addEventListener("input", onInput);
    document.addEventListener("keydown", onKey);
    document.addEventListener("bolo:answer", onButton);
    signal?.addEventListener("abort", onAbort);
  });
}

function isOtherTextBox(target, input) {
  return target !== input && Boolean(target?.closest?.("input, textarea"));
}

/** Used by buttons: finish the current answer with `text` (or with what is typed). */
export function answerWith(text = "") {
  document.dispatchEvent(new CustomEvent("bolo:answer", { detail: text }));
}
