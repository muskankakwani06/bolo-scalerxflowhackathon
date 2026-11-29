/**
 * The kiosk conversation, top to bottom:
 *   greet -> complaint -> intake & follow-ups -> read-back -> token.
 * Wispr Flow types what the patient says into the answer box; Bolo speaks
 * with browser TTS. Progress is saved on the server after every answer,
 * so entering the same phone number again resumes the session.
 */
import { nextSlot } from "/shared/intake.js";
import { ASK_LANGUAGE, LANGUAGES, lang, languageName, speechTag } from "/shared/languages.js";
import { parseYesNo } from "/shared/text.js";
import { api } from "../lib/api.js";
import { handsFreeAvailable } from "../lib/browser-stt.js";
import { $, showEngineBadge, toast } from "../lib/dom.js";
import { Mic } from "../lib/mic.js";
import { speak, stopSpeaking } from "../lib/speech.js";
import { answerWith, listen, SessionAborted } from "./listen.js";
import * as view from "./view.js";

const mic = new Mic();
let session = null; // { patient, abort: AbortController }

// Input mode: "handsfree" (talk like a phone call) or "flow" (Wispr Flow / typing).
const MODE_KEY = "bolo-input-mode";
let mode = readMode();

function readMode() {
  let saved = null;
  try {
    saved = localStorage.getItem(MODE_KEY);
  } catch {
    /* storage blocked: use the default */
  }
  if (saved === "flow" || !handsFreeAvailable) return "flow";
  return "handsfree";
}

function setMode(next) {
  mode = next === "handsfree" && handsFreeAvailable ? "handsfree" : "flow";
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* fine: mode just won't be remembered */
  }
  view.setMode(mode, handsFreeAvailable);
}

/** Ends the conversation early (silence, emergency); not an error. */
class ConversationOver extends Error {}

// ---------- small building blocks ----------

const strings = () => lang(session.patient.lang);

function checkAlive() {
  if (session.abort.signal.aborted) throw new SessionAborted();
}

/** Show and speak one line in the patient's language (or the given one). */
async function say(text, langCode = session.patient.lang) {
  checkAlive();
  view.setBoloLine(text);
  view.addTranscript("bolo", text);
  view.setStatus("speaking");
  await speak(text, lang(langCode).tts);
  checkAlive();
}

/** Wait for the patient. Resolves { text, audio } or { silent: true }. */
async function hear({ yesNo = false, record = false } = {}) {
  view.setYesNo(yesNo);
  view.setStatus("listening");
  const handsFree = mode === "handsfree" && {
    tag: speechTag(session.patient.lang),
    endPauseMs: record ? 2200 : 1400, // allow longer pauses while describing the problem
    onUnavailable: (error) => {
      setMode("flow");
      toast(`Hands-free listening unavailable (${error}). Switched to Wispr Flow / typing.`, 5000);
    },
  };
  const answer = await listen({ input: view.answerBox(), mic, yesNo, record, signal: session.abort.signal, onLevel: view.setLevel, handsFree });
  view.setYesNo(false);
  if (answer.text) view.addTranscript("patient", answer.text);
  view.setStatus("thinking");
  return answer;
}

function updatePatient(patient) {
  session.patient = patient;
  view.setLanguage(languageName(patient.lang));
}

// ---------- endings ----------

async function endForSilence() {
  const patient = await api.end(session.patient.id, "silent");
  updatePatient(patient);
  await say(strings().endSilent);
  view.showToken({ token: patient.token, phone: patient.phone, message: strings().endSilent });
  throw new ConversationOver();
}

async function emergency() {
  const { patient } = session;
  view.showEmergency({ token: patient.token, message: strings().emergency, flags: patient.redFlags });
  await speak(strings().emergency, strings().tts);
  await speak(strings().emergency, strings().tts);
  throw new ConversationOver();
}

// ---------- the conversation ----------

/**
 * Ask one intake question until we get a usable answer.
 * Silence: repeat once, then end. Low confidence: ask to repeat once,
 * then fall back to a yes/no question (voice, or keypad 1/2).
 */
async function ask(slot) {
  let yesNoMode = false;
  let unclearCount = 0;
  let silentCount = 0;
  let askQuestion = true; // false right after Bolo asked "which language?"

  for (;;) {
    // Recomputed every time: the language can change mid-question ("Bangla").
    // Before we know it, Bolo speaks Hindi.
    const langCode = session.patient.lang ?? "hi";
    const question = lang(langCode).questions[slot];
    const text = yesNoMode ? `${question.yesNo} ${lang(langCode).yesNoHint}` : question.open;
    if (askQuestion) await say(text, langCode);
    askQuestion = true;
    const answer = await hear({ yesNo: yesNoMode, record: slot === "complaint" });

    if (answer.silent) {
      if (++silentCount >= 2) await endForSilence();
      await say(lang(langCode).notHeard, langCode);
      continue;
    }

    const lastAttempt = yesNoMode || (unclearCount >= 1 && !question.yesNo);
    const result = await api.answer(session.patient.id, {
      slot, question: text, text: answer.text, mode: yesNoMode ? "yesno" : "open", lastAttempt,
    });
    updatePatient(result.patient);
    if (answer.audio) api.uploadAudio(session.patient.id, answer.audio).catch(() => toast("Could not save the recording"));
    if (result.emergency) await emergency();
    // The patient named their language. The server may have restarted the questions,
    // so go back to the main loop, which asks the next open question in the new language.
    if (result.languageChanged) return;
    if (result.understood || lastAttempt) return;

    if (++unclearCount === 1) {
      if (slot === "complaint" && !session.patient.langLocked) {
        // Maybe we're listening in the wrong language: ask which one, then listen.
        await say(ASK_LANGUAGE, "hi");
        askQuestion = false;
      } else {
        await say(lang(session.patient.lang).lowConfidence);
      }
    } else yesNoMode = true;
  }
}

/** Read the summary back; accept one round of corrections. */
async function confirmSummary() {
  for (let round = 1; round <= 2; round++) {
    const { text } = await api.summary(session.patient.id);
    await say(`${strings().confirmIntro} ${text}`);
    await say(strings().confirmAsk);

    let reply = await hear({ yesNo: true });
    if (reply.silent || parseYesNo(reply.text) == null) {
      await say(strings().yesNoHint);
      reply = await hear({ yesNo: true });
    }
    if (reply.silent) return "confirmed"; // nothing to correct; keep what we have
    const yesNo = parseYesNo(reply.text);
    if (yesNo !== "no") return "confirmed";
    if (round === 2) return "disputed"; // the doctor will see "summary disputed"

    await say(strings().whatWrong);
    const fix = await hear();
    if (fix.silent) return "disputed";
    const result = await api.correct(session.patient.id, fix.text);
    updatePatient(result.patient);
    if (result.emergency) await emergency();
  }
  return "confirmed";
}

async function giveToken(reason) {
  const patient = await api.end(session.patient.id, reason);
  updatePatient(patient);
  view.showToken({ token: patient.token, phone: patient.phone, message: strings().thanks });
  await speak(strings().token(patient.token), strings().tts);
  await speak(strings().token(patient.token), strings().tts);
  await speak(strings().tokenRepeatHint, strings().tts);
}

async function run(phone) {
  const { patient, resumed } = await api.start(phone);
  session = { patient, abort: new AbortController() };
  view.clearTranscript();
  view.setLanguage(languageName(patient.lang));
  view.show("talk");
  await mic.init();

  try {
    await say(LANGUAGES.hi.greet, "hi"); // always greet in Hindi, as in the brief
    if (resumed) await say(strings().resume);
    for (let slot = nextSlot(session.patient); slot; slot = nextSlot(session.patient)) await ask(slot);
    const reason = await confirmSummary();
    await giveToken(reason);
  } catch (error) {
    if (error instanceof ConversationOver) return;
    if (error instanceof SessionAborted) {
      toast("Session dropped. Progress saved: enter the same number to resume.", 5000);
      view.show("start");
      return;
    }
    console.error(error);
    toast(`Something went wrong: ${error.message}`, 5000);
    view.show("start");
  }
}

// ---------- page wiring ----------

function wireStartScreen() {
  const phone = view.phoneInput();
  $("#keypad").addEventListener("click", (e) => {
    const key = e.target.closest("button")?.dataset.key;
    if (!key) return;
    if (key === "back") phone.value = phone.value.slice(0, -1);
    else if (phone.value.length < 10) phone.value += key;
  });
  $("#start").addEventListener("click", () => run(phone.value));
  $("#skip").addEventListener("click", () => run(""));
}

function wireTalkScreen() {
  $("#send").addEventListener("click", () => answerWith());
  $("#yes").addEventListener("click", () => answerWith("1"));
  $("#no").addEventListener("click", () => answerWith("2"));
  $("#drop").addEventListener("click", () => {
    stopSpeaking();
    session?.abort.abort();
  });
  $("#mode").addEventListener("click", (e) => {
    const next = e.target.closest("[data-mode]")?.dataset.mode;
    if (next) setMode(next);
  });
}

function wireTokenScreen() {
  const repeat = () => {
    if (!session?.patient.token || $("#screen-token").hidden) return;
    speak(strings().token(session.patient.token), strings().tts);
  };
  $("#repeat").addEventListener("click", repeat);
  document.addEventListener("keydown", (e) => e.key === "1" && !e.target.closest?.("input, textarea") && repeat());
  for (const id of ["#next", "#next-emergency"]) {
    $(id).addEventListener("click", () => {
      stopSpeaking();
      view.phoneInput().value = "";
      view.show("start");
    });
  }
}

wireStartScreen();
wireTalkScreen();
wireTokenScreen();
setMode(mode);
showEngineBadge($("#engine"), api);
view.show("start");
