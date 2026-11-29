/** Entry point: `npm start`. */
import { createApp } from "./app.js";
import { config } from "./config.js";
import { llmEnabled } from "./services/llm.js";
import { Store } from "./store.js";

const store = new Store({ dir: config.paths.runtime, seedFile: config.paths.seed });
createApp(store).listen(config.port, () => {
  console.log(`Bolo running at http://localhost:${config.port}`);
  console.log(`  Kiosk:  http://localhost:${config.port}/kiosk`);
  console.log(`  Doctor: http://localhost:${config.port}/doctor`);
  console.log(llmEnabled ? `  Language engine: Claude (${config.model})` : "  Language engine: offline rules (set ANTHROPIC_API_KEY to use Claude)");
});
