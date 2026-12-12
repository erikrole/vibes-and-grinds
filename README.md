# Vibes & Grinds

AJ Harrison’s coffee journal for road trips and stops around Madison. Live at [coffee.erikrole.com](https://coffee.erikrole.com).

## What the app does

- Records a shop, date, order, vibe and coffee ratings, notes, and photo.
- Searches saved shops and fills their location for return visits.
- Supports Apple Maps search and maps when a public domain-restricted token is configured. Existing Google Places search and OpenStreetMap tiles remain available when it is absent. All entry links open Apple Maps.
- Filters and sorts the journal, shows mapped stops, and summarizes ratings and road seasons.
- Shares one masthead with the Vest Tracker: a Coffee / Vests switch in the header (and a footer link) moves between the journal and the saved games, closet, stats and NET rankings. On coffee.erikrole.com the switch stays on the page (`?app=vest`); vests.erikrole.com opens Vests directly.
- Publishes entry, shop-history, comparison, and season links with browser Back support.
- Keeps editing behind owner sign-in. Visits have recoverable deletion and a private export; Vest game changes retain recovery snapshots.

Ratings accept decimals from 0 to 10, including zero. Overall score is their sum, out of 20. Madison-area shops are detected from coordinates or Wisconsin city/address text. Manually choosing Road trip or Around Madison locks that choice for the entry. Road season reviews exclude Madison stops.

## Development

Use Node 20 or newer. The frontend uses React, Vite, Tailwind, and MapKit JS. Local APIs use Express and SQLite; production uses Cloudflare Pages Functions and the existing D1 `DB` binding.

```sh
npm --prefix frontend ci
npm --prefix backend ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Start the API from the backend directory so its SQLite database is created there:

```sh
cd backend
npm start
```

In another terminal:

```sh
cd frontend
npm run dev
```

The frontend runs at http://localhost:3000 and proxies `/api` to http://localhost:3001. Backend `.env` supplies optional mapping credentials and the owner access-key hash. Set `LOCAL_ORIGIN=http://localhost:3000` to the exact frontend origin (use `http://127.0.0.1:3000` if that is how you open it). Writes require that origin. Saved shops and manual entry work without them. Local startup adds missing recovery tables and backfills shop IDs without resetting data.

For a local preview of production data, use the read-only guard:

```sh
cd frontend
VITE_PROXY_TARGET=https://coffee.erikrole.com VITE_PROXY_READ_ONLY=true npm run dev
```

Never use an unguarded production proxy to test writes. Keep databases, photos, tokens, and generated exports out of Git.

## Photo delivery

Public assets on the journal's custom domains advertise a host-only 30-day HSTS policy. It starts HTTPS persistence without preloading or applying the policy to unrelated subdomains.

Visit cards use 160/320-pixel square WebP thumbnails; details and share cards use an aspect-preserving image bounded by 1600 pixels. `images.erikrole.com` serves these immutable variants from the existing coffee bucket. Uploads preserve the selected original and its database URL for recropping and recovery. Optional encoder or missing-variant failures fall back to the original.

Existing photos can be backfilled with `npm --prefix frontend run photos:backfill -- --account-id <account> --output /absolute/private/receipt.json`. This is a dry run unless `--apply` is supplied. It writes only missing `variants/v1/` objects, verifies source metadata, and never deletes or overwrites originals. It uses an existing R2 credential or Wrangler OAuth; receipts and photos stay outside Git.

## Apple Maps setup

Set `APPLE_MAPS_TOKEN` on the API to a public MapKit JS token restricted to the intended domains. `/api/maps-config` returns this browser token with `Cache-Control: no-store`. **Never put a private `.p8` signing key in this variable or in browser code.** The frontend uses Apple’s official loader and SDK 6. Saved Apple place IDs use the `apple:` prefix in the existing place-ID column; existing Google records keep their identity and coordinates.

A selected search result must resolve to exactly one place before it fills the entry. Changing a shop, city, or address clears stale place identity and coordinates. Entries without coordinates stay in the list without a fabricated pin.

Around-Madison searches require results within the metro region. Road searches include the entered city when available and keep other destinations searchable.

When no token is configured, Google Places lookup uses the existing backend `GOOGLE_MAPS_API_KEY`; map tiles use OpenStreetMap. Apple token provisioning and domain restrictions require account access and approval. See [Apple Maps on the web](https://developer.apple.com/maps/web/) and [DEPLOYMENT.md](DEPLOYMENT.md).

## Checks

```sh
npm --prefix frontend test
npm --prefix backend test
npm --prefix frontend run build
```

`frontend test` runs the Node suite in `frontend/tests/` and then Vitest over `frontend/src/**/*.test.js`. The tests cover place identity, cancellation, ambiguous results, geographic search scope, links, coordinate validation, public config, and sorting. Backend tests cover owner sessions, origin checks, throttling, shop matching, deletion/restoration, conflicting Vest updates, and score loading without owner-record changes. The GitHub workflow also checks backend, shared modules, and all Pages functions. Browser review should cover saved-shop selection, draft retention on save failure, discard confirmation, mobile layouts, maps, and light/dark themes. Mocked SDK tests do not establish live Apple authentication or rendering.

## API and data

Coffee visit CRUD is under `/api/visits`, with aggregate stats at `/api/stats`. Mapping config is available at `/api/maps-config`. Both `/api/places-autocomplete` and `/api/places-details` require an owner or contributor session and share a limit of 30 requests per IP per minute. Search terms and place IDs must be 3–200 characters. Photos use `/api/upload`. Vest endpoints are under `/api/vest`.

`NET_RANKINGS_URL` can override the backend feed. `VITE_NET_RANKINGS_URL` optionally uses a browser feed directly. Existing payload shapes include dedicated NET rankings, Big Ten `standings`, and a D1 `netRankings` map.

Fresh databases use [schema.sql](schema.sql). Existing production databases require the one-time additive [owner/shop/recovery migration](migrations/0001_owner_shops_recovery.sql), after a backup and schema inspection. Do not run the fresh schema as a migration. The owner-only `POST /api/owner/backfill` assigns internal shop IDs to existing visits; provider aliases can converge only with matching physical-location evidence. Unknown manual locations remain separate.

`GET /api/badger-games?date=YYYY-MM-DD` returns Wisconsin games on that Chicago date from uwbadgers.com's Sidearm iCal feeds (`calendar.ashx/calendar.ics?sport_id=`: 1 football, 3 men's basketball, 4 cross country, 6 men's hockey, 11 track and field), with an ESPN men's basketball fallback. It is read-only, caches upstream for an hour, and returns no games rather than an error when a feed fails.

Owner sign-in uses a generated 256-bit access key, with only its SHA-256 digest in `OWNER_KEY_HASH`. Never use a human password as this key. Use the footer’s Owner sign-in to enter the private key; a secure, HttpOnly, same-origin session lasts 12 hours. Rotating the configured hash invalidates previous sessions. Missing configuration disables writes. Every Pages API mutation and local API mutation is protected, including photo upload, visit changes, Vest saves, and owner export/restore. `GET` / `HEAD` / `OPTIONS` stay public. `POST` and `DELETE /api/owner/session` are the sign-in and sign-out exceptions. There is no shared `WRITE_KEY`. Owner export includes visits, deleted visits, shops, aliases, and Vest recovery data, and excludes credentials and sessions. Store the access key securely and never commit it.

Season reviews cover July through June and road visits only. Current seasons say “so far”; single visits do not imply a trend. Insights starts with one-visit samples and links to the records behind comparisons. Vest comparisons describe completed-game records without generated narratives or recommendations; guest browsing never saves game records. A signed-in visit only fills ESPN finals for saved, linked games that have no result yet.

Vest score loading derives the ESPN season end year from the latest saved game (2026 for 2025–26), includes regular/conference and NCAA tournament schedules, and uses Chicago calendar dates. Supplementary scores require an exact saved ESPN ID, date, and opponent match. Loading scores updates only the stats cache; owner games, revision, and recovery snapshots stay unchanged. Cached responses exclude unlinked events and other seasons.

Older immutable Pages deployments must be retired or access-restricted before owner-only editing is considered complete; their old code can still reach shared production data. All 251 older unguarded copies were retired with explicit approval on 2026-10-04; every retired API URL returned 404 and every remaining deployment rejected guest writes. Saved records remained unchanged. Wrangler shows only the first 25 deployments, so audit the complete API history. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Release branches

`main` is the integration and Cloudflare Pages production branch, verified November 1, 2026. GitHub's default branch has also been `main` since December 12, 2026. Check the current Pages setting and exact deployment source before publishing. Branch-setting changes require approval; do not assume changing GitHub's default also changes Pages.

See [ROADMAP.md](ROADMAP.md) for remaining work and dated verification, and [CHANGELOG.md](CHANGELOG.md) for change notes.

### Contributor key (add-only)

An optional second key, with only its SHA-256 digest in `CONTRIB_KEY_HASH`, signs in a session that can add visits and photos (`POST /api/visits`, `POST /api/upload`) and add Vest games (`POST /api/vest/games`), and nothing else. It can't edit or delete visits, export or restore, edit finished Vest games, or replace the game list (`PUT /api/vest/games` stays owner-only). It uses the same footer Sign in and the same throttling. It can be short and easy to type, so treat it as low-security: anyone who has it can add visits and games. Make the digest with `printf '%s' 'the-key' | shasum -a 256`. Unset `CONTRIB_KEY_HASH` to turn it off; rotating it signs contributors out.

### Logging vests

AJ works every game. The Vest dashboard lists every game of the selected season, newest first, combining ESPN finals with saved games, and shows each result and final score. A game without a saved vest shows **Log vest**, which opens a picker of vest tiles with their all-time records. One tap saves the game and the vest. Future games aren't listed. **Log it by hand** covers played games ESPN doesn't list, with a past date and a win or loss. A vest is required, because a contributor can't change a finished game later.

`POST /api/vest/games` takes one action per request:

- `{ add }`: saves one played game and its outfit, with an ID the server assigns. For a schedule game, the server ignores any result the client sends and takes the W/L and overtime from ESPN's final. If ESPN has no final, nothing is saved, and if ESPN is unreachable the request fails with 502.
- `{ log }`: sets the outfit on a saved game with no result yet. A result can only be set this way on a game with no ESPN link.
- `{ sync }`: fills in ESPN finals for saved, ESPN-linked games that are still waiting on a result. A signed-in visit sends it automatically.

Every write saves a recovery snapshot and bumps the revision, the same as `PUT`.
