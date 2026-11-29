/**
 * A tiny JSON-file store for patient records and audio clips.
 * Good enough for a single-hospital demo; swap for a database later
 * by keeping the same method names.
 */
import fs from "node:fs";
import path from "node:path";

export class Store {
  constructor({ dir, seedFile }) {
    this.dir = dir;
    this.file = path.join(dir, "patients.json");
    this.audioDir = path.join(dir, "audio");
    fs.mkdirSync(this.audioDir, { recursive: true });
    if (!fs.existsSync(this.file)) {
      const seed = seedFile && fs.existsSync(seedFile) ? fs.readFileSync(seedFile, "utf8") : "[]";
      fs.writeFileSync(this.file, seed);
    }
    this.patients = JSON.parse(fs.readFileSync(this.file, "utf8"));
  }

  all() {
    return this.patients;
  }

  get(id) {
    return this.patients.find((p) => p.id === id) ?? null;
  }

  /** The unfinished kiosk session for this phone number, if any (used to resume). */
  findInProgress(phone) {
    if (!phone) return null;
    return this.patients.find((p) => p.phone === phone && p.status === "in_progress") ?? null;
  }

  /** Insert or update a record and write the file. */
  save(patient) {
    patient.updatedAt = new Date().toISOString();
    const i = this.patients.findIndex((p) => p.id === patient.id);
    if (i === -1) this.patients.push(patient);
    else this.patients[i] = patient;
    fs.writeFileSync(this.file, JSON.stringify(this.patients, null, 2));
    return patient;
  }

  /** Save an audio clip; returns the file name to store on the patient. */
  saveAudio(patientId, buffer, extension = "webm") {
    const name = `${patientId}.${extension}`;
    fs.writeFileSync(path.join(this.audioDir, name), buffer);
    return name;
  }
}
