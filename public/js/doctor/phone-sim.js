/**
 * A pretend basic phone for the demo: Bolo calling the patient.
 * Used for the daily check-in ("Dawai li aaj?") and the missed-call replay.
 */
import { lang } from "/shared/languages.js";
import { esc } from "../lib/dom.js";
import { speak, stopSpeaking } from "../lib/speech.js";

function openPhone({ caller, subtitle, keys = [] }) {
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `<div class="phone" role="dialog" aria-label="Phone call">
      <div class="caller">${esc(caller)}</div>
      <div class="subtitle"></div>
      <div class="keys">${keys.map((k) => `<button data-key="${esc(k.key)}">${esc(k.key)}<br><small>${esc(k.label)}</small></button>`).join("")}</div>
      <button class="hangup">End call</button>
    </div>`;
  modal.querySelector(".subtitle").textContent = subtitle;
  document.body.append(modal);
  const close = () => {
    stopSpeaking();
    modal.remove();
  };
  return { modal, close };
}

/** Bolo calls; the patient presses 1, 2 or 3. Resolves "yes" | "no" | "worse" | null (hung up). */
export function checkinCall(patient) {
  const L = lang(patient.lang);
  const { modal, close } = openPhone({
    caller: `Bolo calling ${patient.phone ?? "patient"}…`,
    subtitle: L.checkinAsk,
    keys: [{ key: "1", label: L.labels.yes }, { key: "2", label: L.labels.no }, { key: "3", label: "worse" }],
  });
  speak(L.checkinAsk, L.tts);
  return new Promise((resolve) => {
    modal.addEventListener("click", async (e) => {
      if (e.target.closest(".hangup")) return close(), resolve(null);
      const key = e.target.closest("[data-key]")?.dataset.key;
      if (!key) return;
      modal.querySelector(".subtitle").textContent = L.checkinThanks;
      await speak(L.checkinThanks, L.tts);
      close();
      resolve({ 1: "yes", 2: "no", 3: "worse" }[key]);
    });
  });
}

/** The patient gave a missed call; Bolo calls back and plays the explanation. */
export async function replayCall(patient) {
  const L = lang(patient.lang);
  const { modal, close } = openPhone({
    caller: `Missed call from ${patient.phone ?? "patient"} · Bolo calling back`,
    subtitle: patient.prescription.explanation,
  });
  modal.querySelector(".hangup").addEventListener("click", close);
  await speak(patient.prescription.explanation, L.tts);
  close();
}
