// ─────────────────────────────────────────────────────────────────────────────
// ClearTerms — Firebase project configuration
//
// HOW TO GO LIVE (one-time, ~2 minutes):
//   1. In the Firebase Console, open your project → Project settings →
//      "Your apps" → your Web app, and copy the firebaseConfig object.
//   2. Paste the values below, replacing every REPLACE_ME value.
//   3. Rebuild (npm run build) and redeploy (firebase deploy --only hosting).
//
// These values are NOT secret — a Firebase web config is a public identifier.
// Access is protected by Firebase App Check (enforced for AI Logic), not by
// hiding this object. Never put a Gemini API key or any private key here.
// ─────────────────────────────────────────────────────────────────────────────

export const firebaseConfig = {
  apiKey: 'AIzaSyBwsHAwkHIvNaaS-HHwn7hFD_YuFgK3IfE',
  authDomain: 'clearterms-hybrid.firebaseapp.com',
  projectId: 'clearterms-hybrid',
  storageBucket: 'clearterms-hybrid.firebasestorage.app',
  messagingSenderId: '1028991751097',
  appId: '1:1028991751097:web:ddaaed679474d4260f1c68',
  measurementId: 'G-TH2N3J89SN',
};

// Optional: if you register App Check with reCAPTCHA v3 for your hosting
// domain, paste the site key here. Leave empty to use the App Check debug
// provider instead (debug tokens are accepted for hackathon submissions —
// see README.md, "App Check" section).
export const appCheckSiteKey = '';

export const isConfigured = () =>
  !Object.values(firebaseConfig).some(
    (v) => typeof v !== 'string' || v.length === 0 || v.includes('REPLACE_ME'),
  );
