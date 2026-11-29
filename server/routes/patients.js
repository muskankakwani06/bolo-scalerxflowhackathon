/**
 * HTTP routes. Each handler only validates input and calls a service;
 * the logic lives in server/services and server/domain.
 */
import express from "express";
import { queueOrder } from "../domain/patient.js";

const CHECKIN_ANSWERS = ["yes", "no", "worse"];
const END_REASONS = ["confirmed", "disputed", "silent"];

export function patientRoutes({ store, intake, care }) {
  const router = express.Router();

  // Load the patient for any route with :id, or 404.
  router.param("id", (req, res, next, id) => {
    req.patient = store.get(id);
    if (!req.patient) return res.status(404).json({ error: "Patient not found" });
    next();
  });

  // ---------- doctor ----------

  /** Queue, optionally filtered by token or phone (?q=4217). */
  router.get("/", (req, res) => {
    const q = String(req.query.q ?? "").replace(/\D/g, "");
    const list = store.all()
      .filter((p) => !q || p.token?.includes(q) || p.phone?.includes(q))
      .sort(queueOrder);
    res.json(list);
  });

  router.get("/:id", (req, res) => res.json(req.patient));

  router.post("/:id/prescription", async (req, res) => {
    const text = String(req.body.text ?? "").trim();
    if (!text) return res.status(400).json({ error: "Prescription text is required" });
    res.json(await care.approvePrescription(req.patient, text));
  });

  router.post("/:id/replay", (req, res) => res.json(care.recordReplay(req.patient)));

  router.post("/:id/checkins", (req, res) => {
    const { answer } = req.body;
    if (!CHECKIN_ANSWERS.includes(answer)) return res.status(400).json({ error: `answer must be one of ${CHECKIN_ANSWERS}` });
    res.json(care.checkin(req.patient, answer));
  });

  router.put("/:id/notes", (req, res) => res.json(care.saveNotes(req.patient, String(req.body.notes ?? ""))));

  // ---------- kiosk ----------

  /** Start or resume a kiosk session. */
  router.post("/", (req, res) => {
    const phone = String(req.body.phone ?? "").replace(/\D/g, "") || null;
    res.json(intake.start(phone));
  });

  router.post("/:id/answers", async (req, res) => {
    const { slot, question = "", text = "", mode, lastAttempt } = req.body;
    if (!slot) return res.status(400).json({ error: "slot is required" });
    res.json(await intake.answer(req.patient, { slot, question, text: String(text), mode, lastAttempt: Boolean(lastAttempt) }));
  });

  router.post("/:id/summary", async (req, res) => res.json(await intake.summary(req.patient)));

  router.post("/:id/corrections", async (req, res) => {
    const text = String(req.body.text ?? "").trim();
    if (!text) return res.status(400).json({ error: "text is required" });
    res.json(await intake.correct(req.patient, text));
  });

  router.post("/:id/end", (req, res) => {
    const reason = END_REASONS.includes(req.body.reason) ? req.body.reason : "confirmed";
    res.json(intake.end(req.patient, reason));
  });

  /** Original audio of the patient's first description (raw webm body). */
  router.post("/:id/audio", express.raw({ type: "audio/*", limit: "10mb" }), (req, res) => {
    if (!req.body?.length) return res.status(400).json({ error: "Empty audio" });
    req.patient.audio = store.saveAudio(req.patient.id, req.body);
    res.json(store.save(req.patient));
  });

  return router;
}
