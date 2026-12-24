# Rider app

Use test data only. On Windows run npm run mobile:server from the repository root. It starts Next on 127.0.0.1:3107 with in-memory PostgreSQL (PGlite) and test-only admin OTP. In another terminal run these commands.

    cd apps/mobile
    ./preview-build.ps1
    node serve.mjs

Open http://127.0.0.1:4311 in two separate browser profiles. Use a third profile at http://127.0.0.1:3107 for the test admin (9000000000, code 246810). Post trips to Gachibowli and HITEC City within 45 minutes. Under Matches submit placeholder JPEG files only. Approve both from the web admin, request from one rider, accept from the other. Compare PINs and confirm on both devices. Enter the total and payer UPI ID once. Family links are local to the backend host.

From the root, node apps/mobile/live-test.mjs runs a local API smoke test against both servers. Use a fresh test database. Never point these servers at a live database.

## Mobile contract

POST /api/v1 with JSON and x-abkar header 1. Use HTTPS outside local development. Set --dart-define=API_BASE=https://your-server for native builds. Web uses the same origin proxy. For existing and fresh hosted databases apply mobile.sql after schema.sql as migration owner. Do not deploy this local pilot until secure production review, rate limiting and recovery are ready.

* register accepts name and email. Returns access and refresh tokens. Always creates a new user without phone, admin, domain or gender privileges. Address ownership is unknown. There is no email recovery.
* Use Authorization Bearer with access for read and mutations. On guest response send action refresh with refresh as bearer instead. Rotate both returned secrets. Access lasts one hour and refresh lasts 30 days. Session storage uses flutter_secure_storage. Browser storage relies on origin security.
* read returns me, trip, matches, areas, pending, current. post accepts flight, area, bags, women, driver and time (Unix milliseconds). submit accepts photo, ticket as JPG/PNG data URIs and woman. agree takes match id. pin takes pin string. fare takes amount in paise and upi. share, home, cancel and delete need no other fields. report requires id and reason. block requires id.
* Local admin review is separate. Contact information appears after mutual consent. Demo uses the local sample journey. Live updates use foreground polling.

