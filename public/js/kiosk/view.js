/** Everything the kiosk shows on screen. No logic here, only DOM updates. */
import { $, esc } from "../lib/dom.js";

const screens = ["start", "talk", "token", "emergency"];

export function show(name) {
  for (const s of screens) $(`#screen-${s}`).hidden = s !== name;
  $("#drop").hidden = name !== "talk";
}

export const answerBox = () => $("#answer");
export const phoneInput = () => $("#phone");

export function setBoloLine(text) {
  $("#bolo-line").textContent = text;
}

let inputMode = "flow";

const STATUS_TEXT = {
  speaking: "Bolo is speaking…",
  listening: { handsfree: "Listening… just speak", flow: "Listening: hold Caps Lock and speak (Wispr Flow)" },
  thinking: "Understanding…",
  idle: "",
};

/** Show which input mode is on, and its hint. */
export function setMode(mode, handsFreeAvailable) {
  inputMode = mode;
  for (const button of document.querySelectorAll("#mode [data-mode]")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    if (button.dataset.mode === "handsfree") button.disabled = !handsFreeAvailable;
  }
  $("#hint-handsfree").hidden = mode !== "handsfree";
  $("#hint-flow").hidden = mode !== "flow";
  $("#answer").placeholder = mode === "handsfree" ? "Your words will appear here as you speak…" : "Hold Caps Lock and speak…";
}

export function setStatus(state) {
  const el = $("#status");
  el.dataset.state = state;
  const text = STATUS_TEXT[state] ?? "";
  $("#status-text").textContent = typeof text === "string" ? text : text[inputMode];
  answerBox().disabled = state !== "listening";
  if (state === "listening") answerBox().focus();
}

export function setLevel(level) {
  $("#level").style.width = `${Math.min(100, level * 600)}%`;
}

export function setYesNo(visible) {
  $("#yesno").hidden = !visible;
}

export function setLanguage(name) {
  $("#lang-badge").textContent = name ? `Language: ${name}` : "Language: detecting…";
}

export function addTranscript(role, text) {
  const li = document.createElement("li");
  li.dataset.role = role;
  li.textContent = text;
  $("#transcript-list").append(li);
}

export function clearTranscript() {
  $("#transcript-list").replaceChildren();
}

export function showToken({ token, phone, message }) {
  $("#token-value").textContent = token ?? "----";
  $("#token-message").textContent = message;
  $("#sms").hidden = !phone;
  $("#sms").innerHTML = `<div class="from">SMS to ${esc(phone)} · Bolo</div>
    Bolo: Aapka token ${esc(token)} hai. OPD counter par yeh number dikhayein.`;
  show("token");
}

export function showEmergency({ token, message, flags }) {
  $("#emergency-message").textContent = message;
  $("#emergency-flags").textContent = flags.join(", ");
  $("#emergency-token").textContent = token ? `Token ${token}` : "";
  show("emergency");
}
