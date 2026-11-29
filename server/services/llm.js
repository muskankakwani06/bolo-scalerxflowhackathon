/**
 * Thin wrapper around the Claude API that returns validated JSON.
 * If no API key is configured, `llmEnabled` is false and callers use rules instead.
 */
import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";

const client = config.anthropicApiKey
  ? new Anthropic({ apiKey: config.anthropicApiKey, timeout: 30_000, maxRetries: 1 })
  : null;

export const llmEnabled = Boolean(client);

/**
 * Ask Claude for JSON matching `schema` (structured outputs).
 * Throws on refusal, truncation or API errors; callers fall back to rules.
 */
export async function askJson({ system, prompt, schema, maxTokens = 4000 }) {
  if (!client) throw new Error("LLM not configured");
  const response = await client.beta.messages.create({
    model: config.model,
    max_tokens: maxTokens,
    // If the model declines a request, the API retries on a fallback model in the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // Low effort keeps spoken replies fast; these are short, well-specified tasks.
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    system,
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw new Error("LLM refused the request");
  if (response.stop_reason === "max_tokens") throw new Error("LLM output was cut off");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}
