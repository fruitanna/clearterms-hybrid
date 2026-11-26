# ClearTerms — Hybrid AI Contract Reader

**Paste any contract, freelance agreement, or terms of service. Get an instant, private gist
on-device — and a deep clause-by-clause risk review in the cloud only when you ask for it.**

Built with **Firebase AI Logic hybrid inference**: Gemini Nano on-device in Chrome, Gemini in
the cloud, one SDK. Every result is labeled with the engine that *actually* answered, read from
`response.inferenceSource` — not the engine we requested.

🔗 **Live demo:** _(added after deployment — Firebase Hosting URL)_
🎥 **Demo video:** _(added before submission — YouTube link)_

## Why hybrid? The split is the product

Most contract readers ship your most sensitive documents to a server for every question.
ClearTerms routes by *stakes*:

| Task | Engine | Why |
| --- | --- | --- |
| Instant gist + red-flag scan | **On-device** (Gemini Nano, `PREFER_ON_DEVICE`) | Fast, free, offline, and the text never leaves the browser — the right default for drafts and NDAs. |
| Deep clause-by-clause risk review | **In-cloud** (Gemini, `PREFER_IN_CLOUD`, structured JSON output) | Long documents and nuanced reasoning need a bigger model. You opt in, per document. |
| Race both engines | `ONLY_ON_DEVICE` vs `ONLY_IN_CLOUD` in parallel | The same prompt on both engines, side by side, with latency and source badges — hybrid inference you can see. |

If Gemini Nano isn't available in the visitor's browser, hybrid mode falls back to the cloud
automatically — and the badge on the result honestly shows `IN_CLOUD`.

## Features

- **Instant gist** — 3 plain-English bullets + red-flag phrases with routing control
  (Hybrid / On-device only / Cloud only).
- **Deep risk review** — structured clause table (exact quote, risk level, plain-English
  meaning), an overall bottom line, and specific questions to ask before signing.
- **Race mode** — both engines, one prompt, side-by-side results with latency.
- **Live engine status** — probes the Chrome Prompt API for Gemini Nano availability.
- **Two built-in sample documents** (freelance agreement, SaaS terms) for a one-click trial.
- Reading assistance, not legal advice — stated plainly in the UI.

## How Firebase AI Logic is used (runtime, not just README)

In `src/main.js`:

```js
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';

const ai = getAI(app, { backend: new GoogleAIBackend() }); // Gemini Developer API — free tier, Spark plan

const model = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,          // hybrid routing
  inCloudParams: { model: 'gemini-3.5-flash-lite', generationConfig: { /* … */ } },
  onDeviceParams: { createOptions: { /* system prompt, en in/out */ } },
});

const result = await model.generateContent(prompt);
console.log(result.response.inferenceSource);    // "ON_DEVICE" | "IN_CLOUD" → drives the UI badge
```

Also used: **Firebase Hosting** (deployment) and **Firebase App Check** (required for AI Logic;
reCAPTCHA v3 when a site key is configured, debug provider otherwise).

## Run it locally

Prerequisites: Node 20+, a Firebase project on the **Spark (no-cost) plan**.

1. Firebase Console → your project → **AI Logic → Get started** → choose
   **Gemini Developer API** (free tier; do *not* link billing). The workflow enables the
   required APIs and enforces App Check.
2. Project settings → **Your apps** → add a Web app → copy its `firebaseConfig`.
3. Paste the values into `src/firebase-config.js`.
4. App Check: on `localhost` (or whenever no site key is configured) the app enables App
   Check debug mode automatically — copy the debug token printed in the browser console
   into Firebase Console → **App Check → Apps → Manage debug tokens**. For the hosted
   production domain, register reCAPTCHA v3 for the domain in the App Check console and
   set `appCheckSiteKey` in the same config file.
5. `npm install && npm run dev`

## Deploy

```bash
npm run build
npx firebase-tools deploy --only hosting   # set your project id in .firebaserc first
```

No payment method, billing account, or Blaze upgrade is required at any step: AI Logic with
the Gemini Developer API free tier runs entirely on the Spark plan.

## License

Apache License 2.0 — see [LICENSE](LICENSE).
