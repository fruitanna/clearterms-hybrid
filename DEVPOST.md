# Devpost submission — pre-written content (paste into the submission form)

Hackathon: #BuildHybridAI 2026 — https://firebasehybridaihackathon.devpost.com/
Platform to select: **Web/Chrome**
Deadline: **Nov 30, 2026, 5:00 PM EST**

## Project name
ClearTerms — Hybrid AI Contract Reader

## Tagline (elevator pitch)
Read the fine print before it reads you: an instant, private contract gist on-device with
Gemini Nano, and a deep clause-by-clause risk review in the cloud only when you ask —
one Firebase AI Logic SDK, every answer labeled with the engine that actually produced it.

## About / description (paste as the project story)

### Inspiration
Everyone signs contracts they haven't really read — freelance agreements, SaaS terms,
NDAs. The tools that "help" all do the same thing: upload your most sensitive document
to a server for every single question. We asked a different question: which parts of
reading a contract actually need the cloud? A first-pass gist doesn't. A deep risk
review does. Firebase AI Logic's hybrid inference is the first SDK that lets one app
make that call per task — so we built the reader around it.

### What it does
ClearTerms is a web app (Chrome) that reads contracts, agreements, and terms of service
in two gears:

- **Instant gist (on-device first).** Paste a document and get a 3-bullet plain-English
  summary plus red-flag phrases. The model is created with
  `InferenceMode.PREFER_ON_DEVICE`, so in Chrome it runs on Gemini Nano — fast, offline,
  at no cost, and the text never leaves the browser. If Nano isn't available, it falls
  back to the cloud automatically.
- **Deep risk review (cloud, opt-in).** A clause-by-clause table — the exact quoted
  wording, a risk level, and what it means in plain English — plus a bottom-line verdict
  and specific questions to ask before signing. Produced by a cloud Gemini model with
  structured JSON output through the same SDK.
- **Race both engines.** The same gist prompt run with `ONLY_ON_DEVICE` and
  `ONLY_IN_CLOUD` side by side, with latency and source badges, so anyone can see hybrid
  inference working instead of taking our word for it.

Every result card displays the engine that actually answered, read from
`response.inferenceSource` on the Firebase AI Logic response — an honesty detail we
think more hybrid apps should copy. The header also live-probes the Chrome Prompt API
to show whether Gemini Nano is available in the visitor's browser.

### How we built it
- **Firebase AI Logic (Web SDK, `firebase/ai`)** with the Gemini Developer API backend —
  entirely on the free Spark plan; no billing account anywhere in the stack.
- Hybrid models via `getGenerativeModel(ai, { mode, inCloudParams, onDeviceParams })`;
  on-device sessions carry a system prompt that keeps answers plain-English and
  non-advisory; the cloud deep review requests `application/json` output that the UI
  renders as a risk table.
- **Firebase App Check** (required for AI Logic) with reCAPTCHA v3 / debug provider,
  **Firebase Hosting** for deployment, Vite + vanilla JS for a fast, dependency-light front end.
- Two fictional sample documents are built in so judges can try it in one click.

### Challenges
- Making the hybrid split *legible*: inferenceSource badges, routing controls, and the
  race view exist because "it might have run locally" isn't a product — proof is.
- Structured output discipline: the deep review prompt + tolerant JSON parsing so the
  risk table renders reliably from a free-tier model.
- App Check on a hackathon timeline: debug tokens (explicitly accepted by the rules)
  for local/preview, reCAPTCHA v3 for the hosted domain.

### Accomplishments
- A complete, coherent product — not a tech demo — that a freelancer could genuinely
  use the day it ships, running 100% on free tiers.
- An honest-UI pattern for hybrid AI: requested mode vs. actual engine, always visible.

### What's next
- Firestore-backed document history and team workspaces; Android (Gemini Nano) and iOS
  (Apple Foundation Models) clients through the same Firebase AI Logic project — the
  multi-platform story hybrid inference was made for; clause libraries for common
  contract types; PDF ingestion.

## Built with
Firebase AI Logic · Firebase Hosting · Firebase App Check · Gemini Nano (Chrome Prompt API) ·
Gemini (cloud) · Vite · JavaScript

## Links to fill at submission time
- Live demo (Firebase Hosting): <TO FILL after deploy>
- GitHub repo: <TO FILL after push — github.com/fruitanna/clearterms-hybrid>
- Demo video (YouTube, ≤3 min, public): <TO FILL after upload>

## Testing instructions (for judges)
Open the live demo in Chrome → click "Freelance agreement" → "Instant gist" (badge shows
ON-DEVICE if Gemini Nano is available in your Chrome, IN-CLOUD otherwise) → "Deep risk
review" → "Race both engines". No account or payment is needed. If App Check prompts in a
preview environment, use the hosted URL above, which is fully configured.
