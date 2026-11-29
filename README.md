# बोलो · Bolo

A voice-first OPD helper for Indian government hospitals.
Built for **India Runs on Voice** (Scaler × Wispr Flow).

Patients describe their problem **in their own language** at a kiosk.
**Wispr Flow** turns their speech into text. Bolo asks follow-up questions, reads a summary back,
and gives a token. The doctor gets a clear English summary, **dictates the prescription with Wispr Flow**,
and the patient hears it explained in their language, on any basic phone.

## Run it

```bash
npm install
npm start          # http://localhost:3000
```

| Page | URL | Who uses it |
|---|---|---|
| Landing | `/` | Demo starting point |
| Kiosk | `/kiosk` | Patient (voice through Wispr Flow) |
| Doctor | `/doctor` | Doctor (queue, summary, prescription) |

Other commands:

```bash
npm test           # 20 tests: parsing, triage, rules, full HTTP flow
npm run dev        # restart on file changes
npm run reset      # wipe runtime data and reload the 3 demo patients
npm run build:demo # dist/bolo-demo.html: kiosk + doctor in one shareable page (offline rules)
```

**Claude (optional).** Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`.
Without a key, Bolo uses **offline rules** (glossary + parsers + templates). The badge in the top bar
shows which one is running. If Claude fails mid-demo, Bolo falls back to rules automatically.

**Browser:** use Chrome. It's needed for the mic, the Hindi voice and the backup browser speech-to-text.
On first use, allow microphone access.

## Two ways for the patient to talk

The kiosk has a switch at the top:

| Mode | How it feels | Uses |
|---|---|---|
| **🎧 Hands-free conversation** (default) | Like a phone call: Bolo speaks, the mic opens by itself, words appear as subtitles, Bolo answers when the patient pauses. No keys, no buttons. | Chrome's built-in speech recognition |
| **⌨ Wispr Flow / typing** | Hold Caps Lock, speak, release; Bolo answers after a short pause. | Wispr Flow (types in the script of the language spoken) |

Speech recognition must be told the language in advance, so hands-free starts in Hindi. If Bolo can't
understand the first answer, it asks *"आप कौन सी भाषा बोलते हैं?"*; the patient can also say a language
name (“Bangla”, “Odia”) at any time, and Bolo starts the questions again in that language.
The doctor dictates prescriptions with Wispr Flow in both modes.

## Wispr Flow setup (do this before the demo)

1. **Dictionary:** add medicine names (Paracetamol, Amoxicillin, Metformin, Pantoprazole, Cetirizine)
   and dialect phrases (कमर बइठ गइल, जी घबराना, पियर गोली) so Flow doesn't "correct" them.
2. **Snippets** for the doctor, e.g. *"fever advice"* → *"Drink plenty of water. Take rest. Return if fever lasts more than 3 days."*
3. **Style:** for the kiosk, keep the output close to what was said (minimal rewriting), so dialect words reach the doctor.
4. **Test** Bhojpuri, Odia and Hinglish once, and check which script Flow outputs. Any script works; Bolo handles all three.

## How it works

```
Kiosk (browser)                         Server                                    Doctor (browser)
──────────────                          ──────                                    ────────────────
Bolo speaks (browser TTS)
Patient speaks → Wispr Flow types  ──►  POST /answers
into the answer box                      1. local red-flag check (glossary)
                                         2. extract facts: Claude → rules fallback
                                         3. merge + save after every answer   ──►  queue (RED first)
next question = shared/intake.js   ◄──  { patient, understood, emergency }        patient card
read-back, corrections, token      ◄─►  /summary, /corrections, /end
                                                                              ◄──  Flow-dictated Rx → /prescription
                                         explanation in patient's language   ──►  ▶ play / 📞 replay / check-ins
```

### Edge cases (from the brief) and where they're handled

| Case | Behaviour | Code |
|---|---|---|
| Code-mixed speech | Detects the dominant language, replies in it (Hinglish → Hindi) | `server/domain/parse.js` `detectLanguage` |
| Any Indian language | Wispr Flow types in the script of the language spoken, so the script decides: Odia, Bengali → reply in that language; Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi → recognised and shown to the doctor, Bolo replies in Hindi | `parse.js` `scriptLanguage`, `shared/languages.js` |
| Low confidence | Ask once to repeat, then switch to a yes/no question (voice or keypad 1/2) | `public/js/kiosk/kiosk.js` `ask()` |
| Silence 6 s | Repeat the question; after 2 tries, save and end politely with a token | `kiosk/listen.js`, `kiosk.js` `endForSilence()` |
| Session drop | Saved after every answer; same phone number resumes | `server/services/intake.js` `start()` |
| Unclear words / medicines | Kept verbatim and marked "check with patient", never guessed | `rules.js`, `prompts.js` |
| Emergency | Local check on every answer, before the LLM; stops the intake, marks RED, top of the queue | `server/domain/triage.js` |
| No diagnosis | Bolo only asks and records; prompts forbid diagnosis or suggesting medicine | `server/services/prompts.js` |

## Project structure

```
bolo/
├── shared/                 Used by both the browser and the server (pure JS, no I/O)
│   ├── languages.js        Everything Bolo says, in hi / bho / or / bn / en. Add languages here.
│   ├── intake.js           Which questions to ask, in what order, and when to skip one
│   └── text.js             normalize(), parseYesNo()
├── server/
│   ├── index.js            Entry point (npm start)
│   ├── app.js              Express app wiring
│   ├── config.js           All settings, read from .env
│   ├── store.js            JSON-file storage (swap for a database later, same methods)
│   ├── routes/patients.js  HTTP routes: validate input, call a service, nothing else
│   ├── domain/             Pure rules about patients, easy to test
│   │   ├── glossary.js     Everyday phrases → medical meaning, plus red flags. Add entries here.
│   │   ├── parse.js        Duration, age, sex, past illness, language detection
│   │   ├── triage.js       Glossary matching and emergency detection
│   │   └── patient.js      The record shape, merging answers, tokens, check-in flags, queue order
│   └── services/
│       ├── engine.js       One function per language job; Claude first, rules on any failure
│       ├── llm.js          Claude API client (structured JSON output)
│       ├── prompts.js      All prompt wording and JSON schemas, in one file
│       ├── rules.js        Offline fallback with the same output shapes as the LLM
│       ├── intake.js       Kiosk operations: answer, summary, correction, end
│       └── care.js         Prescription, replays, check-ins, notes
├── public/
│   ├── index.html, kiosk.html, doctor.html
│   ├── css/styles.css      One stylesheet; colour tokens at the top (light + dark)
│   └── js/
│       ├── lib/            api.js (all server calls), speech.js (TTS), mic.js, dom.js, browser-stt.js
│       ├── kiosk/          kiosk.js (conversation), listen.js (one answer), view.js (DOM only)
│       └── doctor/         doctor.js (actions), view.js (HTML), phone-sim.js (check-in / replay calls)
├── data/seed.json          The 3 demo patients
└── test/                   node:test, no extra dependencies
```

### Conventions

- **Layers:** routes → services → domain. Routes never contain logic; the domain never does I/O.
- **One place for each thing:** spoken text in `shared/languages.js`, prompts in `prompts.js`,
  phrases in `glossary.js`, server calls in `public/js/lib/api.js`.
- **The LLM is optional:** every engine function has a rules fallback with the same output shape.
- **Views don't hold logic:** `view.js` files only build HTML or update the DOM.
- **No build step:** plain ES modules in the browser, so there's nothing to compile.

### Common changes

| I want to… | Edit |
|---|---|
| Change what Bolo says | `shared/languages.js` |
| Add a language | Add a block to `shared/languages.js` (and remove it from `OTHER_LANGUAGES`), glossary variants in `glossary.js`, number/unit words in `parse.js`, yes/no words in `shared/text.js`, and the code to the `language` enum in `prompts.js` |
| Add a symptom phrase or red flag | `server/domain/glossary.js` (+ a test in `test/triage.test.js`) |
| Add or reorder a question | `shared/intake.js` + the question text in `languages.js` + a case in `rules.js` |
| Tune the LLM's behaviour | `server/services/prompts.js` |
| Change the model | `BOLO_MODEL` in `.env` |

## Demo data

| Token | Patient | Shows |
|---|---|---|
| 5021 | Arjun, 24, Hinglish: chest pressure + breathlessness | RED emergency at the top |
| 2087 | Sabitri, 68, Odia: knee pain, burning urine, diabetic | Prescription explained in Odia; flagged after 2 missed doses |
| 3142 | Ramesh, 34, Bhojpuri construction worker: "कमर बइठ गइल" | Dialect phrases, unknown "yellow tablet" marked "check with patient" |

## Known limits (prototype)

- Patient intake runs at a kiosk because Wispr Flow runs on the device being spoken to. Phone-line intake would need telephony speech-to-text (roadmap).
- SMS, missed calls and check-in calls are simulated on screen.
- Many devices have no Odia voice. Bolo then shows the subtitle and waits instead of speaking.
- Bhojpuri and Odia strings need review by native speakers.
- Storage is a JSON file, for a single demo machine.
