/** All runtime settings in one place. Values come from the environment (.env). */
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const config = {
  port: Number(process.env.PORT) || 3000,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
  model: process.env.BOLO_MODEL || "claude-opus-5-5",
  paths: {
    root,
    public: path.join(root, "public"),
    shared: path.join(root, "shared"),
    seed: path.join(root, "data", "seed.json"),
    runtime: process.env.BOLO_DATA_DIR || path.join(root, "data", "runtime"),
  },
};
