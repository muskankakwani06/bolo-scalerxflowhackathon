/**
 * Doctor screen: queue on the left, the selected patient on the right.
 * Prescriptions and notes are dictated with Wispr Flow into plain text boxes.
 */
import { lang } from "/shared/languages.js";
import { api } from "../lib/api.js";
import { $, showEngineBadge, toast } from "../lib/dom.js";
import { speak } from "../lib/speech.js";
import { checkinCall, replayCall } from "./phone-sim.js";
import { patientCard, queueItem } from "./view.js";

const QUEUE_REFRESH_MS = 4000;
let selected = null; // the patient shown on the right

// ---------- queue ----------

async function refreshQueue() {
  try {
    const list = await api.list($("#search").value);
    $("#queue-list").innerHTML = list.map((p) => queueItem(p, selected?.id)).join("") || `<li class="hint">No patients found</li>`;
    $("#queue-count").textContent = `${list.length}`;
  } catch (error) {
    console.warn(error);
  }
}

// ---------- patient card ----------

function render(patient) {
  selected = patient;
  $("#detail").innerHTML = patientCard(patient);
  refreshQueue();
}

async function select(id) {
  render(await api.get(id));
  $("#rx")?.focus();
}

/** Disable a button while its action runs, so double clicks do nothing. */
async function busy(button, label, work) {
  const original = button.textContent;
  button.disabled = true;
  button.textContent = label;
  try {
    await work();
  } catch (error) {
    toast(error.message);
    button.disabled = false;
    button.textContent = original;
  }
}

const ACTIONS = {
  async approve(button) {
    const text = $("#rx").value.trim();
    if (!text) return toast("Dictate or type the prescription first");
    await busy(button, "Explaining…", async () => render(await api.approve(selected.id, text)));
    toast("Approved. The patient can now hear it in their language.");
  },
  "play-explanation": () => speak(selected.prescription.explanation, lang(selected.lang).tts),
  async "replay-call"() {
    await replayCall(selected);
    render(await api.replay(selected.id));
  },
  async "checkin-call"() {
    const answer = await checkinCall(selected);
    if (!answer) return;
    const patient = await api.checkin(selected.id, answer);
    render(patient);
    if (patient.flagged) toast(`Patient flagged: ${patient.flagReason}`, 4000);
  },
  "play-audio"() {
    const audio = $("#original-audio");
    audio.src = `/audio/${encodeURIComponent(selected.audio)}`;
    audio.play();
  },
  async "read-phrases"() {
    for (const phrase of selected.phrases) await speak(phrase.original, lang(selected.lang).tts);
  },
  async "save-notes"(button) {
    await busy(button, "Saving…", async () => {
      selected = await api.saveNotes(selected.id, $("#notes").value);
      button.disabled = false;
      button.textContent = "Save notes";
    });
    toast("Notes saved");
  },
};

// ---------- wiring ----------

$("#queue-list").addEventListener("click", (e) => {
  const id = e.target.closest(".queue-item")?.dataset.id;
  if (id) select(id);
});
$("#detail").addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (button && selected) ACTIONS[button.dataset.action]?.(button);
});
$("#search").addEventListener("input", refreshQueue);
$("#search").addEventListener("keydown", async (e) => {
  if (e.key !== "Enter") return;
  const [first] = await api.list(e.target.value);
  if (first) select(first.id);
});

showEngineBadge($("#engine"), api);
refreshQueue();
setInterval(refreshQueue, QUEUE_REFRESH_MS);
