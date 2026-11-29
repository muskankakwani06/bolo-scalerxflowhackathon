/** Builds the Express app. Kept separate from index.js so tests can start it on any port. */
import express from "express";
import { config } from "./config.js";
import { patientRoutes } from "./routes/patients.js";
import { createCare } from "./services/care.js";
import { createIntake } from "./services/intake.js";
import { llmEnabled } from "./services/llm.js";

export function createApp(store) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/status", (_req, res) => res.json({ llm: llmEnabled, model: llmEnabled ? config.model : null }));
  app.use("/api/patients", patientRoutes({ store, intake: createIntake(store), care: createCare(store) }));

  app.use("/audio", express.static(store.audioDir));
  app.use("/shared", express.static(config.paths.shared));
  app.use(express.static(config.paths.public, { extensions: ["html"] }));

  // Any unexpected error becomes a JSON 500 instead of an HTML page.
  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  });
  return app;
}
