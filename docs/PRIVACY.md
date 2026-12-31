# Privacy and safety — final round

## Data handling
- De-identify reports before use. Files are interpreted in browser memory.
- SQLite stores account credentials as salted hashes and session token hashes, not reports.
- Guest users now have separate anonymous database identities; expiry and logout remove
  orphan guest records. Password and guest request rate limits are separated by client.
- Reset, sign out and page navigation cancel in-flight extraction, discard report state,
  clear questions and consultation notes, stop speech, cancel in-flight speech requests and
  revoke in-use object URLs. JavaScript cannot guarantee forensic erasure of browser memory.
- Online voice accepts a known test topic only; arbitrary text is rejected even if labelled
  fictional. No patient result is required by this endpoint. The separate opt-in full online
  endpoint, disabled by default, sends explanation text including verified values to an
  external speech service; consent and de-identification confirmation are required. The
  app cannot verify de-identification or control provider retention. Private Piper voice sends
  text to the app server after explicit consent and is disabled on non-localhost hosts
  by default. Enable only if a documented privacy review permits it.
- Voice input is limited to fictional samples and may use browser-provider services.
- Exported cards and PDFs remain with the user until manually deleted.
- Browser HTTP caches contain application assets; authenticated API responses use no-store.

## Engineering checks (synthetic only)
Run tests/test_privacy_round3.py and tests/test-explanations.cjs.
These test guest isolation, cookie attributes, session expiry/logout, invalid voice requests,
mocked provider calls, lack of an upload route, isolated SQLite marker persistence and
stub-DOM state cleanup. They do not constitute a security audit or forensic deletion proof.

## Manual deployment checks, still required
1. Use a fictional file with a unique marker. Inspect DevTools Network; OCR and comparison
   must not upload file content or marker values; definition-only voice carries only general topics. Full online mode sends
   the spoken explanation only after consent; test with fictional data.
2. Reset during OCR and speech, switch language, sign out and re-enter as guest in two
   separate browser contexts. Old data and speech must not reappear.
3. Inspect localStorage, sessionStorage, IndexedDB, server logs and deployment disk for
   synthetic report markers. Never use a real patient identifier for testing.
4. Verify HTTPS cookies, session expiry and platform proxy settings. Shared-host accounts
   are not medical accounts; do not use an important password.
