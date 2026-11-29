/**
 * Text-to-speech with the browser's built-in voices.
 * Wispr Flow handles speech-to-text; this file is only for Bolo's voice.
 *
 * If a device has no voice for a language (common for Odia), Bolo shows
 * the subtitle and waits as long as the sentence would take to say.
 */
import { sleep } from "./dom.js";

const synth = window.speechSynthesis ?? null;
let voices = [];

const voicesReady = new Promise((resolve) => {
  if (!synth) return resolve();
  const load = () => {
    voices = synth.getVoices();
    if (voices.length) resolve();
  };
  load();
  synth.addEventListener?.("voiceschanged", load);
  setTimeout(resolve, 1500); // some browsers never fire the event
});

function pickVoice(tag) {
  const norm = (v) => v.lang.replace("_", "-").toLowerCase();
  const want = tag.toLowerCase();
  return voices.find((v) => norm(v) === want) ?? voices.find((v) => norm(v).startsWith(want.split("-")[0] + "-")) ?? null;
}

/** Does this device have a voice for the language tag (e.g. "or-IN")? */
export async function hasVoice(tag) {
  await voicesReady;
  return Boolean(synth && pickVoice(tag));
}

/** Rough speaking time, used when no voice is available. */
const estimateMs = (text) => Math.min(9000, 900 + text.length * 55);

function speakChunk(text, voice, rate) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    u.onend = u.onerror = () => resolve();
    synth.speak(u);
    setTimeout(resolve, estimateMs(text) + 4000); // safety net if "end" never fires
  });
}

/**
 * Speak and resolve when finished. Long text is split into sentences
 * because Chrome cuts off utterances longer than ~15 seconds.
 */
export async function speak(text, tag, { rate = 0.95 } = {}) {
  await voicesReady;
  const voice = synth && pickVoice(tag);
  if (!voice) return sleep(estimateMs(text));
  synth.cancel();
  for (const sentence of text.split(/(?<=[।.?!])\s+/).filter(Boolean)) {
    await speakChunk(sentence, voice, rate);
  }
}

export function stopSpeaking() {
  synth?.cancel();
}
