/** `npm run reset`: delete runtime data so the next start re-loads the demo patients. */
import fs from "node:fs";
import { config } from "../config.js";

fs.rmSync(config.paths.runtime, { recursive: true, force: true });
console.log(`Cleared ${config.paths.runtime}. Demo patients will be re-seeded on next start.`);
