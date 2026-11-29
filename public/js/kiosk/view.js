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

const STATUS_TEXT = {
  speaking: "Bolo is speaking…",
  listening: "Listening: hold Caps Lock and speak (Wispr Flow)",
  thinking: "Understanding…",
  idle: "",
};

export function setStatus(state) {
  const el = $("#status");
  el.dataset.state = state;
  $("#status-text").textContent = STATUS_TEXT[state] ?? "";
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
