# Ab-Kar
AbKar helps flyers landing at Hyderabad airport find others heading the same way, share a cab and split the fare. Match by arrival time and area, choose a women-only ride, meet at a set point, confirm with a PIN and pay your share by UPI. No more paying for a whole cab alone. Land, match, save.

## [Open the live ab-kar demo](https://ananyashenvi.github.io/Ab-Kar/)

Choose **Take a test ride** to try the journey from arrivals to a shared fare, or **What’s ab-kar?** to watch the 30-second video. The public preview uses sample riders and fares. It does not register passengers or book cabs.

| Trip details | Meeting point | Fare split |
| --- | --- | --- |
| ![Trip](apps/mobile/preview/live-details.png) | ![Taxi pass](apps/mobile/preview/live-ride.png) | ![Receipt](apps/mobile/preview/live-split.png) |

## Run the full Flutter flow locally

Follow the [rider setup guide](apps/mobile/RIDERS.md) to start the test API and Flutter preview. The Flutter app uses a device session with a name and unverified email. The Next.js web app and test admin use the OTP flow described below. For hosted database setup, apply mobile.sql after schema.sql.

To rebuild the static review from apps/mobile, run the following command and publish the contents of build/web with a .nojekyll file at the root of the gh-pages branch.

    flutter build web --release --base-href /Ab-Kar/ --dart-define=REVIEW_ONLY=true --no-web-resources-cdn

## Local demo

Use Node 22+ with npm. In the project directory run npm ci, then create .env.local with these lines if missing.

    ADMIN_PHONE=9000000000
    GROUP_DOMAINS=example.edu

Run npm run dev and visit http://127.0.0.1:3000. Local PostgreSQL runs via PGlite in ~/.abkar-v2. Run only one server against this directory. Keep development localhost-only. Never connect development to a production database. Use synthetic data and dummy JPG or PNG images only. Any valid Indian mobile format works with 246810, including admin. Email uses the same test code.

Use separate browser profiles for two riders and admin. Post trips for Madhapur within 45 minutes of each other. Submit images in Profile. Approve both in the admin Profile dashboard. For women-only, request and approve eligibility first, then edit the trip. Use Matches to request and accept. Compare PINs at arrivals. Both riders confirm before entering the actual fare. Only the payer enters the amount and UPI ID. The link opens an installed UPI app. Payment success is not tracked. Family links need a reachable host to work on another device.

## Tests

Run npm test for business rules, npx tsc --noEmit for types and npm run build for production compilation. With npm run mobile:server running in a separate terminal on port 3107, node integration.mjs exercises two users via HTTP, fake image payloads and the demo admin. Allow 60 seconds between OTP requests per number. It deletes test riders and leaves the demo admin. Never run against live data.

## Phase Two, Step 1

Development and tests use embedded PostgreSQL. The old Phase One database remains in ~/.abkar-local and is never read or converted automatically. Demo sessions, uploads and identities must not be imported into a live database. ABKAR_TEST=1 selects a separate in-memory database. Development refuses external database URLs. Production refuses test mode, missing credentials, short secrets and a mismatched database environment. Only development uses ADMIN_PHONE to bootstrap a demo reviewer.

### Supabase staging rehearsal

1. Use a new empty Supabase project. Run schema.sql once as owner, followed by permissions.sql. Do not run local.sql. The cab schema must remain private, outside Data API exposed schemas. No browser Supabase key is needed.
2. Provision a dedicated login with no ownership, superuser, create-role or bypass-RLS rights. Grant it cab_runtime only. Never use the migration owner connection in the application. Authorization is enforced by the Next API. No end users get database access.
3. Set DATABASE_URL for that login on the server and SECRET to at least 32 random characters. Use verified TLS and supply the project CA through NODE_EXTRA_CA_CERTS if necessary. Set GROUP_DOMAINS only for approved domains. Do not put these secrets in the project or chat.
4. Run npm run build and npm start in a production environment with ABKAR_TEST unset. Verify a POST to /api/v1 with JSON {"action":"read"} and x-abkar header 1 returns {"guest":true}. Verify that the runtime role cannot modify cab.admins or cab.environment. Provision a reviewer only through an owner-controlled insert into cab.admins after confirming the account ID. Check disallowed roles cannot read cab tables.
5. Provider SMS_URL and EMAIL_URL adapters require SMS_KEY. No provider is connected yet. Live SMS, DLT, routes and document storage are pending. Do not open registration to passengers. Never enable the development OTP in hosted environments.

### Checks

Run npm test for the isolated database suite. It boots the same schema with local fixtures and tests authorization, matching boundaries, competing seat requests, sharing, fares and account deletion. Embedded PGlite serializes transactions, so a separate production-like multi-connection concurrency rehearsal is still required. To verify real HTTP responses start npm run mobile:server then run node integration.mjs. Restart the test server before repeating to clear OTP throttles. Use npm run mobile:test on a fresh test server for Edge. No remote provider is contacted.

## Pilot limitations

- Only local and test modes seed illustrative distances using local.sql. Production starts without areas. No sample riders are seeded. Replace all distances via admin and confirm a physical meeting location before a pilot. Point 1 is a placeholder. Flight lookup in flight.ts is a stub. Times are manually supplied in IST.
- A maximum of three riders, four bags, 45 minutes and 5 km detour are enforced in logic.ts. Driver preference is informational. The app polls every 20 seconds for the latest notice. Solo advice appears in Matches. No background push or SMS alerts.
- The cab schema uses relational PostgreSQL tables and serializable live transactions. One active trip per account. Removing a trip dissolves its ride. Dashboard counts current records only. Savings assume each passenger would have paid the full shared fare alone.
- Live document submission is disabled. Local test images are stored in the private uploads table and removed on review. Database backups can retain deleted data. Before using real documents add secure file inspection, Aadhaar rejection beyond the current warning, upload expiry, retention controls and a security review. Reports are visible to admin without case management. The shared PIN checks group agreement only.
- Supabase hosting, provider delivery and real airport operation have not been tested. No cab dispatch, location tracking or money custody.



