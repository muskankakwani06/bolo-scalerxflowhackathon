/** HTML for the doctor's screen. Pure functions: patient in, HTML string out. */
import { LANGUAGES } from "/shared/languages.js";
import { esc } from "../lib/dom.js";

const langName = (code) => LANGUAGES[code]?.name ?? "Unknown";
const ageSex = (p) => [p.sex ? p.sex[0].toUpperCase() + p.sex.slice(1) : null, p.age].filter(Boolean).join(", ") || "Age/sex unknown";
const yesNo = (v) => (v == null ? "—" : v ? "Yes" : "No");
const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const date = (iso) => new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });

function tone(p) {
  if (p.status === "red") return "red";
  if (p.flagged) return "amber";
  if (p.status === "seen") return "seen";
  return "normal";
}

function statusBadges(p) {
  const badges = [];
  if (p.status === "red") badges.push(`<span class="badge badge-red">RED · emergency</span>`);
  if (p.flagged) badges.push(`<span class="badge badge-amber">⚠ Flagged</span>`);
  if (p.status === "in_progress") badges.push(`<span class="badge">At kiosk…</span>`);
  if (p.status === "waiting") badges.push(`<span class="badge badge-primary">Waiting</span>`);
  if (p.status === "seen") badges.push(`<span class="badge badge-green">Seen</span>`);
  if (p.incomplete) badges.push(`<span class="badge badge-amber">Intake incomplete</span>`);
  if (p.summaryDisputed) badges.push(`<span class="badge badge-amber">Patient disputed summary</span>`);
  return badges.join(" ");
}

// ---------- queue ----------

export function queueItem(p, selectedId) {
  return `<li><button class="queue-item" data-id="${esc(p.id)}" data-tone="${tone(p)}" aria-current="${p.id === selectedId}">
    <span class="tok">${esc(p.token ?? "…")}</span>
    <span class="what">
      <div><strong>${esc(p.complaint?.english ?? (p.status === "in_progress" ? "Describing problem…" : "No description: ask at counter"))}</strong></div>
      <div class="meta">${esc(ageSex(p))} · ${esc(langName(p.lang))} · ${time(p.createdAt)}</div>
    </span>
    ${p.status === "red" ? `<span class="badge badge-red">RED</span>` : p.flagged ? `<span class="badge badge-amber">⚠</span>` : ""}
  </button></li>`;
}

// ---------- patient card ----------

function fact(label, value, { warn = false } = {}) {
  if (value == null || value === "") return "";
  return `<div><dt>${esc(label)}</dt><dd class="${warn ? "warn" : ""}">${warn ? "⚠ " : ""}${esc(value)}</dd></div>`;
}

const needsCheck = (field) => /check with patient|unclear/i.test(field?.english ?? "");

function summarySection(p) {
  const main = p.complaint?.english ?? "Not described yet";
  const since = p.duration ? ` — ${p.duration.english}` : "";
  return `<section class="card">
    <span class="label">Main complaint</span>
    <p class="complaint">${esc(main)}${esc(since)}
      ${p.complaint ? `<small>Patient said: “${esc(p.complaint.original)}”</small>` : ""}</p>
    <dl class="facts">
      ${fact("Where", p.location?.english)}
      ${fact("Fever", yesNo(p.fever))}
      ${fact("Current medicines", p.meds?.english, { warn: needsCheck(p.meds) })}
      ${fact("Past illness", p.history?.english, { warn: needsCheck(p.history) })}
      ${p.sex === "female" ? fact("Pregnant", yesNo(p.pregnant)) : ""}
      ${fact("Other symptoms", p.otherSymptoms.join(", "))}
    </dl>
  </section>`;
}

function wordsSection(p) {
  const chips = p.phrases.map((ph) => `<span class="chip" data-unclear="${ph.unclear}">
      <span class="orig">“${esc(ph.original)}”</span> <span class="eng">= ${esc(ph.english)}</span>
      ${ph.unclear ? `<span class="badge badge-amber">check with patient</span>` : ""}</span>`).join("");
  const play = p.audio
    ? `<button class="btn" data-action="play-audio">▶ Play original recording</button>`
    : p.phrases.length ? `<button class="btn" data-action="read-phrases">▶ Hear the phrases (read aloud, no recording)</button>` : "";
  const transcript = p.transcript.map((t) => `<li data-role="${esc(t.role)}">${esc(t.text)}</li>`).join("");
  return `<section class="card">
    <span class="label">Patient's own words</span>
    <div class="chips">${chips || `<span class="hint">None yet</span>`}</div>
    <div class="row" style="margin-top:12px">${play}<audio id="original-audio" hidden></audio></div>
    ${transcript ? `<details class="transcript"><summary>Full conversation (${p.transcript.length})</summary><ol>${transcript}</ol></details>` : ""}
  </section>`;
}

function prescriptionSection(p) {
  const rx = p.prescription;
  const approved = rx ? `
    <span class="label">Approved prescription</span>
    <pre class="rx-text">${esc(rx.doctorText)}</pre>
    <span class="label" style="margin-top:12px">What the patient hears (${esc(langName(p.lang))})</span>
    <div class="explanation" lang="${esc(p.lang)}">${esc(rx.explanation)}</div>
    <div class="row">
      <button class="btn btn-primary" data-action="play-explanation">▶ Play to patient</button>
      <button class="btn" data-action="replay-call">📞 Simulate missed-call replay</button>
      <span class="hint">Replayed ${rx.replays} time${rx.replays === 1 ? "" : "s"}</span>
    </div>
    <hr style="border:none;border-top:1px solid var(--border);margin:16px 0">` : "";
  return `<section class="card">
    ${approved}
    <label for="rx" class="label">${rx ? "Change prescription" : "Speak prescription"}</label>
    <textarea id="rx" rows="4" placeholder="Hold Caps Lock and dictate with Wispr Flow, e.g. “Paracetamol 650, three times a day after food, five days. Fever advice.”"></textarea>
    <div class="row" style="margin-top:10px">
      <span class="hint" style="flex:1">🎙 <strong>Wispr Flow</strong>: hold <kbd>Caps Lock</kbd> and speak. Check the text, then approve. Nothing reaches the patient before you approve.</span>
      <button class="btn btn-primary" data-action="approve">✓ Approve &amp; explain to patient</button>
    </div>
  </section>`;
}

function followUpSection(p) {
  const icon = { yes: "✓ took", no: "✗ missed", worse: "⚠ worse" };
  const cls = { yes: "badge-green", no: "badge-amber", worse: "badge-red" };
  const checkins = p.checkins.map((c) => `<span class="badge ${cls[c.answer]}">${date(c.at)} ${icon[c.answer]}</span>`).join("");
  return `<section class="card">
    <span class="label">Daily check-in · “Dawai li aaj?”</span>
    <div class="checkins">${checkins || `<span class="hint">No check-ins yet</span>`}</div>
    <div class="row" style="margin-top:12px">
      <button class="btn" data-action="checkin-call" ${p.prescription ? "" : "disabled title='Approve a prescription first'"}>📞 Simulate today's check-in call</button>
      <span class="hint">Two “no” answers, or “worse”, flag the patient.</span>
    </div>
  </section>
  <section class="card">
    <label for="notes" class="label">Doctor's notes</label>
    <textarea id="notes" rows="3" placeholder="Dictate notes with Wispr Flow…">${esc(p.notes)}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn" data-action="save-notes">Save notes</button></div>
  </section>`;
}

export function patientCard(p) {
  const red = p.redFlags.length
    ? `<div class="banner banner-red">🚨 RED FLAGS: ${esc(p.redFlags.join(", "))}. Patient was sent to the emergency counter.</div>` : "";
  const flag = p.flagged ? `<div class="banner banner-amber">⚠ ${esc(p.flagReason)}</div>` : "";
  return `
    <div class="patient-head">
      <span class="tok">Token ${esc(p.token ?? "…")}</span>
      <span>${esc(ageSex(p))} · ${esc(langName(p.lang))}${p.phone ? ` · 📞 ${esc(p.phone)}` : ""}</span>
      ${statusBadges(p)}
    </div>
    ${red}${flag}
    ${summarySection(p)}
    ${wordsSection(p)}
    ${prescriptionSection(p)}
    ${followUpSection(p)}`;
}
