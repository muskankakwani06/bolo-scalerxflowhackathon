/**
 * Backup speech-to-text using the browser (Chrome) for machines without
 * Wispr Flow. It types the result into the same answer box Flow uses,
 * so the rest of the kiosk works the same either way.
 */
const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;

export const browserSttAvailable = Boolean(Recognition);

/** Listen once and put the transcript into `input`. */
export function recognizeInto(input, tag) {
  if (!Recognition) return;
  const rec = new Recognition();
  rec.lang = tag;
  rec.interimResults = false;
  rec.onresult = (e) => {
    input.value = [...e.results].map((r) => r[0].transcript).join(" ");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  rec.start();
}
