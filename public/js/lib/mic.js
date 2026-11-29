/**
 * Microphone access for two jobs Wispr Flow does not do for us:
 *  1. Voice activity, so Bolo knows the patient is talking (silence detection).
 *  2. Recording the original audio of the first description for the doctor.
 * Flow and this page can use the mic at the same time.
 */
export class Mic {
  ok = false;
  #stream = null;
  #analyser = null;
  #samples = null;
  #recorder = null;
  #chunks = [];

  async init() {
    if (this.ok) return true;
    try {
      // Some sandboxes never answer the permission request; give up after a few seconds.
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("mic timeout")), 4000));
      this.#stream = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: true }), timeout]);
      const ctx = new AudioContext();
      this.#analyser = ctx.createAnalyser();
      this.#analyser.fftSize = 512;
      ctx.createMediaStreamSource(this.#stream).connect(this.#analyser);
      this.#samples = new Uint8Array(this.#analyser.fftSize);
      this.ok = true;
    } catch (error) {
      console.warn("Microphone unavailable; silence detection uses a longer timer.", error);
    }
    return this.ok;
  }

  /** Current loudness, 0..1. */
  level() {
    if (!this.ok) return 0;
    this.#analyser.getByteTimeDomainData(this.#samples);
    let sum = 0;
    for (const s of this.#samples) sum += ((s - 128) / 128) ** 2;
    return Math.sqrt(sum / this.#samples.length);
  }

  startRecording() {
    if (!this.ok || typeof MediaRecorder === "undefined") return;
    this.#chunks = [];
    this.#recorder = new MediaRecorder(this.#stream);
    this.#recorder.ondataavailable = (e) => e.data.size && this.#chunks.push(e.data);
    this.#recorder.start();
  }

  /** Stop recording; resolves to the audio Blob, or null if nothing was recorded. */
  stopRecording() {
    const recorder = this.#recorder;
    this.#recorder = null;
    if (!recorder || recorder.state === "inactive") return Promise.resolve(null);
    return new Promise((resolve) => {
      recorder.onstop = () => resolve(this.#chunks.length ? new Blob(this.#chunks, { type: recorder.mimeType }) : null);
      recorder.stop();
    });
  }
}
