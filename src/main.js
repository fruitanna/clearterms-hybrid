// ClearTerms — Hybrid AI Contract Reader
//
// Every AI call in this app goes through Firebase AI Logic's hybrid inference:
//   import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai'
// Models are created with an InferenceMode (PREFER_ON_DEVICE / ONLY_ON_DEVICE /
// PREFER_IN_CLOUD / ONLY_IN_CLOUD) and each response reports which engine
// actually answered via `response.inferenceSource` ("ON_DEVICE" | "IN_CLOUD").
// That value — not the requested mode — drives the badge on every result card.

import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';
import { firebaseConfig, appCheckSiteKey, isConfigured } from './firebase-config.js';
import { SAMPLES } from './samples.js';

const CLOUD_MODEL = 'gemini-3.5-flash-lite'; // default hybrid fallback model in the JS SDK
const $ = (id) => document.getElementById(id);
const docInput = $('docInput');
const resultsEl = $('results');

let ai = null;
let liveMode = false;

// ── Firebase bootstrap ───────────────────────────────────────────────────────
function initFirebase() {
  if (!isConfigured()) {
    $('configBanner').classList.remove('hidden');
    $('cloudState').textContent = 'not connected (preview)';
    return;
  }
  const app = initializeApp(firebaseConfig);

  // Firebase AI Logic requires App Check. Current SDKs have no DebugProvider
  // class: debug mode is enabled by setting the FIREBASE_APPCHECK_DEBUG_TOKEN
  // global BEFORE initializeAppCheck — the SDK then exchanges the debug token
  // (printed to the browser console) instead of calling the provider. Debug
  // tokens are accepted for hackathon submissions — see README. With a real
  // reCAPTCHA v3 site key configured, production traffic uses reCAPTCHA.
  const debugAppCheck = self.location.hostname === 'localhost' || !appCheckSiteKey;
  if (debugAppCheck) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey || 'debug-mode-no-site-key'),
    isTokenAutoRefreshEnabled: true,
  });

  ai = getAI(app, { backend: new GoogleAIBackend() });
  liveMode = true;
  $('cloudState').textContent = 'ready';
}

// ── On-device availability probe (Chrome Prompt API) ─────────────────────────
async function probeNano() {
  const el = $('nanoState');
  try {
    const LM = self.LanguageModel || (self.ai && self.ai.languageModel);
    if (!LM || typeof LM.availability !== 'function') {
      el.textContent = 'not in this browser';
      $('nanoDot').className = 'dot dot-off';
      return;
    }
    const status = await LM.availability({
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    });
    el.textContent = status; // "available" | "downloadable" | "downloading" | "unavailable"
    $('nanoDot').className = 'dot' + (status === 'available' ? '' : ' dot-warn');
  } catch {
    el.textContent = 'unknown';
    $('nanoDot').className = 'dot dot-off';
  }
}

// ── Model factory ────────────────────────────────────────────────────────────
function makeModel(mode, { json = false } = {}) {
  const params = {
    mode: InferenceMode[mode],
    inCloudParams: {
      model: CLOUD_MODEL,
      generationConfig: json
        ? { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 4096 }
        : { temperature: 0.3, maxOutputTokens: 1024 },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
        initialPrompts: [
          {
            role: 'system',
            content: [
              {
                type: 'text',
                value:
                  'You are ClearTerms, a concise assistant that explains contracts in plain English. ' +
                  'You are not a lawyer and never give legal advice; you only summarize and flag wording worth a closer look.',
              },
            ],
          },
        ],
      },
    },
  };
  return getGenerativeModel(ai, params);
}

// ── Prompts ──────────────────────────────────────────────────────────────────
const gistPrompt = (text) => `Read the following contract or terms document and reply in EXACTLY this format:

GIST:
- <bullet 1: what this document is and who it binds>
- <bullet 2: the money / term / renewal essentials>
- <bullet 3: the single most important thing the signer gives up or agrees to>

RED FLAGS:
- <short quoted phrase from the document> — <why it deserves a second look>
- <up to 4 red flags total; if none, write "None spotted in a quick pass.">

Keep every bullet under 25 words. Plain English only.

DOCUMENT:
"""
${text.slice(0, 12000)}
"""`;

const deepPrompt = (text) => `You are performing a deep, clause-by-clause risk review of the contract or terms document below, for a non-lawyer who is about to sign it. Respond with JSON ONLY (no markdown fences), matching this shape:

{
  "bottomLine": "2-3 sentence overall verdict: how one-sided is this document and what matters most",
  "clauses": [
    {
      "title": "short clause name, e.g. 'IP assignment before payment'",
      "quote": "the exact short phrase from the document that creates the effect (max 20 words)",
      "risk": "high" | "medium" | "low",
      "explanation": "what this means in plain English and why it matters (max 40 words)"
    }
  ],
  "questionsToAsk": ["a specific question the signer should ask the other party before signing", "..."]
}

Include 5-9 clauses, ordered by risk (highest first). Include at least the clauses about payment, intellectual property, termination, liability, and dispute resolution when present. Be specific to THIS document — quote its actual words.

DOCUMENT:
"""
${text.slice(0, 24000)}
"""`;

// ── Simulated results (preview mode only — clearly labeled) ──────────────────
const SIM_GIST = `GIST:
- This is a binding agreement between two parties covering services, payment, and ownership of the work produced.
- Money essentials: fixed amounts, due dates, late fees, and automatic renewal or termination charges may apply.
- The most important give-away: broad rights assignments and liability limits that survive after the agreement ends.

RED FLAGS:
- "effective immediately upon creation" — rights may transfer before you are paid.
- "binding arbitration" — you may be giving up the right to sue in court.
- "for 24 months after" — restrictions can outlive the agreement itself.`;

const SIM_DEEP = {
  bottomLine:
    'Simulated deep review: this document leans toward the drafter. Payment protections are thin, rights transfer early, and dispute resolution is locked to arbitration. Read the high-risk clauses before signing.',
  clauses: [
    { title: 'Rights transfer before payment', quote: 'assigns, effective immediately upon creation', risk: 'high', explanation: 'Ownership can move to the other party before any money changes hands, removing your main leverage if they pay late.' },
    { title: 'Kill fee on termination', quote: 'a kill fee equal to 40% of the remaining contract value', risk: 'medium', explanation: 'Ending the deal early triggers a substantial extra payment on top of work already performed.' },
    { title: 'Binding arbitration', quote: 'resolved by binding arbitration', risk: 'medium', explanation: 'Disputes cannot go to court, and arbitration costs and location may favor the drafter.' },
    { title: 'Liability cap', quote: 'shall not exceed the fees paid in the 30 days preceding the claim', risk: 'low', explanation: 'A short look-back window can shrink recoverable damages to a single month of fees.' },
  ],
  questionsToAsk: [
    'Can rights transfer only after full payment clears?',
    'Can the arbitration location be moved to a neutral venue?',
  ],
};

// ── Inference runners ────────────────────────────────────────────────────────
async function runInference(mode, prompt, { json = false } = {}) {
  const started = performance.now();
  const model = makeModel(mode, { json });
  const result = await model.generateContent(prompt);
  const ms = Math.round(performance.now() - started);
  const response = result.response;
  return {
    text: response.text(),
    // SDK values are "on_device" | "in_cloud" (lowercase) — normalize later.
    source: response.inferenceSource || (mode.includes('CLOUD') ? 'in_cloud' : 'on_device'),
    ms,
  };
}

function parseJsonLoose(text) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Model did not return JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// ── Rendering ────────────────────────────────────────────────────────────────
function badge(source, simulated = false) {
  if (simulated) return '<span class="badge badge-sim">SIMULATED · preview mode</span>';
  return String(source).toLowerCase().includes('device')
    ? '<span class="badge badge-device">📱 ON-DEVICE · Gemini Nano</span>'
    : '<span class="badge badge-cloud">☁️ IN-CLOUD · Gemini</span>';
}

function cardShell(title, source, ms, simulated = false) {
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `
    <div class="card-head">
      <h4>${title}</h4>
      <div class="card-meta">${badge(source, simulated)}<span class="latency">${ms} ms</span></div>
    </div>`;
  return el;
}

function mdLite(text) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return esc
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (!t) return '';
      if (/^(GIST|RED FLAGS):?$/.test(t)) return `<h5>${t.replace(':', '')}</h5>`;
      if (t.startsWith('- ')) return `<li>${t.slice(2)}</li>`;
      return `<p>${t}</p>`;
    })
    .join('')
    .replace(/(<li>.*?<\/li>)/gs, '<ul>$1</ul>')
    .replace(/<\/ul>\s*<ul>/g, '');
}

function renderGist(title, outcome, simulated = false) {
  const card = cardShell(title, outcome.source, outcome.ms, simulated);
  const body = document.createElement('div');
  body.innerHTML = mdLite(outcome.text);
  card.appendChild(body);
  return card;
}

function renderDeep(title, outcome, simulated = false) {
  const data = simulated ? SIM_DEEP : parseJsonLoose(outcome.text);
  const card = cardShell(title, outcome.source, outcome.ms, simulated);
  const riskClass = { high: 'risk-high', medium: 'risk-med', low: 'risk-low' };
  const rows = (data.clauses || [])
    .map(
      (c) => `<tr>
        <td><span class="risk ${riskClass[c.risk] || 'risk-med'}">${(c.risk || '').toUpperCase()}</span></td>
        <td><strong>${escapeHtml(c.title)}</strong><br /><em>“${escapeHtml(c.quote)}”</em></td>
        <td>${escapeHtml(c.explanation)}</td>
      </tr>`,
    )
    .join('');
  const qs = (data.questionsToAsk || []).map((q) => `<li>${escapeHtml(q)}</li>`).join('');
  const body = document.createElement('div');
  body.innerHTML = `
    <p class="bottom-line">${escapeHtml(data.bottomLine || '')}</p>
    <table class="clauses"><thead><tr><th>Risk</th><th>Clause</th><th>What it means</th></tr></thead>
    <tbody>${rows}</tbody></table>
    ${qs ? `<h5>Questions to ask before signing</h5><ul>${qs}</ul>` : ''}`;
  card.appendChild(body);
  return card;
}

function renderError(title, err) {
  const card = document.createElement('article');
  card.className = 'card card-error';
  card.innerHTML = `<div class="card-head"><h4>${title}</h4></div>
    <p>${escapeHtml(friendlyError(err))}</p>`;
  return card;
}

function friendlyError(err) {
  const msg = String((err && err.message) || err || 'Unknown error');
  if (/on-device|on device|LanguageModel|not available|unavailable/i.test(msg)) {
    return 'On-device inference is not available in this browser right now (Gemini Nano needs Chrome with the model downloaded). Hybrid mode would fall back to the cloud automatically — this card used an on-device-only route to show the boundary honestly.';
  }
  if (/appcheck|app-check|403|permission/i.test(msg)) {
    return 'App Check blocked the request. If you are running a local or preview build, register its debug token in the Firebase Console (App Check → Apps → Manage debug tokens). Details: ' + msg;
  }
  return 'Something went wrong: ' + msg;
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function prependResult(node) {
  $('emptyState')?.remove();
  resultsEl.prepend(node);
  node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setBusy(btn, busy) {
  btn.disabled = busy;
  btn.classList.toggle('busy', busy);
}

function getText() {
  const text = docInput.value.trim();
  if (text.length < 80) {
    alert('Please paste a bit more of the document first (at least a paragraph or two), or load a sample.');
    return null;
  }
  return text;
}

// ── Actions ──────────────────────────────────────────────────────────────────
$('gistBtn').addEventListener('click', async () => {
  const text = getText();
  if (!text) return;
  const mode = $('gistMode').value;
  const btn = $('gistBtn');
  setBusy(btn, true);
  try {
    if (!liveMode) {
      await new Promise((r) => setTimeout(r, 600));
      prependResult(renderGist('Instant gist', { text: SIM_GIST, source: 'ON_DEVICE', ms: 0 }, true));
    } else {
      const outcome = await runInference(mode, gistPrompt(text));
      prependResult(renderGist('Instant gist', outcome));
    }
  } catch (err) {
    prependResult(renderError('Instant gist', err));
  } finally {
    setBusy(btn, false);
  }
});

$('deepBtn').addEventListener('click', async () => {
  const text = getText();
  if (!text) return;
  const btn = $('deepBtn');
  setBusy(btn, true);
  try {
    if (!liveMode) {
      await new Promise((r) => setTimeout(r, 900));
      prependResult(renderDeep('Deep risk review', { text: '', source: 'IN_CLOUD', ms: 0 }, true));
    } else {
      const outcome = await runInference('PREFER_IN_CLOUD', deepPrompt(text), { json: true });
      prependResult(renderDeep('Deep risk review', outcome));
    }
  } catch (err) {
    prependResult(renderError('Deep risk review', err));
  } finally {
    setBusy(btn, false);
  }
});

$('raceBtn').addEventListener('click', async () => {
  const text = getText();
  if (!text) return;
  const btn = $('raceBtn');
  setBusy(btn, true);
  try {
    if (!liveMode) {
      await new Promise((r) => setTimeout(r, 700));
      const wrap = document.createElement('div');
      wrap.className = 'race-wrap';
      wrap.append(
        renderGist('Race · on-device', { text: SIM_GIST, source: 'ON_DEVICE', ms: 0 }, true),
        renderGist('Race · cloud', { text: SIM_GIST, source: 'IN_CLOUD', ms: 0 }, true),
      );
      prependResult(wrap);
    } else {
      const prompt = gistPrompt(text);
      const [dev, cloud] = await Promise.allSettled([
        runInference('ONLY_ON_DEVICE', prompt),
        runInference('ONLY_IN_CLOUD', prompt),
      ]);
      const wrap = document.createElement('div');
      wrap.className = 'race-wrap';
      wrap.append(
        dev.status === 'fulfilled' ? renderGist('Race · on-device only', dev.value) : renderError('Race · on-device only', dev.reason),
        cloud.status === 'fulfilled' ? renderGist('Race · cloud only', cloud.value) : renderError('Race · cloud only', cloud.reason),
      );
      prependResult(wrap);
    }
  } finally {
    setBusy(btn, false);
  }
});

// ── Input helpers ────────────────────────────────────────────────────────────
document.querySelectorAll('[data-sample]').forEach((b) =>
  b.addEventListener('click', () => {
    docInput.value = SAMPLES[b.dataset.sample].text;
    updateCount();
  }),
);
$('clearBtn').addEventListener('click', () => {
  docInput.value = '';
  updateCount();
});
function updateCount() {
  $('charCount').textContent = `${docInput.value.length.toLocaleString()} characters`;
}
docInput.addEventListener('input', updateCount);

// ── Go ───────────────────────────────────────────────────────────────────────
initFirebase();
probeNano();
updateCount();
