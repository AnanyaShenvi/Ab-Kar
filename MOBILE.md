# ab-kar mobile client handoff

The current web client calls POST /api/v1. The old /api route uses the same handler. The next client can reuse the PostgreSQL backend. Do not copy database credentials or service keys into a client. No Flutter SDK, project or dependencies are required at this stage.

## Protocol

Use HTTPS, application/json, x-abkar set to 1 and a JSON body containing action and the fields listed below. Preserve the HttpOnly abkar cookie returned on login for seven days with a secure, origin-scoped cookie jar. Clear it on logout, guest response or deletion. Never log tokens, review images or personal data. Do not replay mutations automatically. Handle both HTTP errors and an error string in a successful JSON response. A guest flag means login is required.

- send takes phone (ten local digits, string). login takes phone, name and code (string). logout ends the session.
- read returns me, trip, areas, matches, current, pending and an optional admin dashboard. Missing optional properties are omitted. Refresh after writes and while foregrounded every 20 seconds. Route guest to login. Keep local form drafts separate from refreshed server state.
- post takes flight, time (Unix milliseconds converted from IST), area (area ID), bags (integer), women, driver and private (booleans). Only one active trip. cancel removes it.
- submit takes photo and ticket (PNG or JPEG data URLs below 1,800,000 characters each) and woman (boolean). Admin review takes id, result (approve or reject) and woman.
- email takes email and join takes code. Use private only after domain verification.
- agree takes id from matches. Render server state Request, Waiting or Accept. Render contacts only from current.people. PINs are strings. pin takes pin. share creates or replaces current.link. Open the public web origin with /?family= followed by that URL-encoded key. family takes key. home marks arrival.
- fare takes amount (integer paise) and upi. The server returns current.fare.shares indexed by current.ids. Open an external upi://pay URI with pa, pn, am in rupees and cu=INR. Never assume a launch means payment. Use tel:112 only after user action.
- report takes id and reason. block takes id. delete erases the signed-in account.

## Browser regression

Run npm run mobile:server in a fresh terminal, then npm run mobile:test in another after the test server is ready. Requires Microsoft Edge. The port 3107 server uses ephemeral PGlite and demo identities. Restart it before repeating the suite. Screenshots use synthetic data. Phone dimensions are CSS pixels in desktop Edge emulation. Test hardware keyboards, background behavior, secure cookie persistence, accessibility and external payment handoff on real devices before shipping.

