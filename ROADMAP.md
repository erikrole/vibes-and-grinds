# Roadmap

## December 12, 2026 — One system for Coffee and Vests

Shared masthead with a Coffee / Vests switch, Vests on the journal's paper tokens with a cardinal accent, shared count-up, tab underline, row entrance, press feedback, loader and footer. Checks: 86 frontend tests, 38 backend tests, the build, and syntax checks. Local browser review against read-only production data: both modes at desktop and iPhone SE widths, light and dark, the in-place switch, and the Closet tab. Not exercised: sign-in, toasts, the save celebration and the vest-log stamp in the new accent (the read-only preview blocks writes), and the cross-host switch between coffee.* and vests.* (it only exists in production). Shipped from `f3cc609` to https://984f9e86.vibes-and-grinds.pages.dev, https://coffee.erikrole.com and https://vests.erikrole.com (git-built Pages production on `main`); hosted CI run `48983907239` passed. Live checks with no writes: both hosts serve the new build, 42 visits, 44 games at revision 10, and guest `POST` to `/api/visits` and `/api/vest/games` returns 403. Follow-up the same day: in-place switching on coffee.* (`?app=vest`), the visit-to-vest link, drawn cup icons, toast position, dead CSS and stale root docs removed, backend `npm audit fix`. Sign-in, the save celebration, the vest-log stamp and toasts were exercised locally on an empty scratch database, never production. Shipped from `1525ea9` to https://85fadbb3.vibes-and-grinds.pages.dev; hosted CI run `48985658603` passed. Live browser checks with no writes: the switch changes mode in place on coffee.erikrole.com, vests.erikrole.com links back to coffee.*, a game-day visit shows the vest worn, 42 visits and 44 games at revision 10 unchanged, guest `POST` returns 403.

## Implemented in the whole-site update

- Vest games are added from ESPN finals by owner or contributor sessions through the narrow `POST /api/vest/games`, which handles adds, outfit logs and ESPN result sync. Finished-game edits and deletions stay owner-only.

- Immutable CDN photo variants, responsive card thumbnails, and optional browser-generated WebP uploads with original-image fallback and preserved recropping sources.

## November 30, 2026 — Vest season log, picker, and design pass

Shipped `48367e1` (season log and vest picker, deployed directly to https://a5a4800e.vibes-and-grinds.pages.dev after Cloudflare's Functions publishing failed for git builds) and `ddc2155` (design pass, https://ea3ed202.vibes-and-grinds.pages.dev, CI run `46546357302`). Checks: 85 frontend tests, 38 backend tests, the build, and syntax checks. Live checks with no writes: 42 games at revision 8, and guest `POST`/`PUT` return 401. Local browser review used a scratch copy of the production games, at desktop and iPhone SE widths in light and dark mode. Still open: optional vest photo uploads, which need approval for a new table and storage path; and an "All seasons" option in the season menu.

## November 30, 2026 — Vest games from ESPN finals

Shipped from `a8b0c1fdceac73da1cc1b0f7dea8a50f951e1f49` to https://ab098200.vibes-and-grinds.pages.dev and https://coffee.erikrole.com (git-built Pages production on `main`). Hosted CI run `46533793144` passed. Checks: 77 frontend tests, 38 backend tests, the build, and the required syntax checks. Live checks with no writes: 35 games at revision 1, the same as before the release. Guest `POST` and `PUT` to `/api/vest/games` return 401. The new schedule fields and add-sheet UI are being served. Local browser review covered contributor schedule and hand-entry adds, owner add/edit/delete in the same tab, iPhone SE width, and dark mode. Contributor adds have not been run live, because that needs AJ's key and would create a production game.

## November 1, 2026 — Cloudflare photo optimization

Backfilled 96 variants for 32 originals, with unchanged original sizes and ETags. The 160-pixel set is 177,022 bytes against 105,909,400 bytes of originals. CDN probes returned WebP, a one-year immutable cache policy, and MISS then HIT. Browser checks cover original-byte preservation, 160/320 square and 1600-bounded encoding, missing-variant fallback, and a narrow dark detail view. Frontend 73 tests, backend 31 tests, build and required syntax checks pass. The photo feature shipped from `073936d73fba44690ed014e65c2d121733bb2b73` to https://c0a052ec.vibes-and-grinds.pages.dev and https://coffee.erikrole.com; hosted CI run `41370659427` passed. Production branch is `main` and production browser checks confirmed CDN variants.

- Compact journal, clear sorting/filtering, warm light/dark themes, and restrained motion.
- Shareable entry, shop, view, and season URLs with browser Back and full shop histories.
- Stable internal shop IDs and evidence-based Apple/Google provider aliases; chain branches stay separate.
- Return visits reset event context and ratings. Meets use event labels; around-Madison visits omit game context.
- Comparisons include single visits, display sample counts, and open their source entries.
- Factual July–June road-season reviews distinguish active and completed seasons, actual new shops, and single samples.
- Server-enforced owner editing, private export, recoverable visits, and versioned/conflict-safe Vest saves.
- Explicit Vest footer navigation. Guest browsing never saves games; a signed-in visit only fills ESPN finals for saved games still waiting on a result. Generated hype and outfit recommendations removed.
- Missing locations have an owner repair flow; pins represent shops rather than duplicate visits.
- Fun extras: save celebration, awards, state passport, trip replay, season wrapped card, game-day stats.
- Share to Instagram: Post and Story share cards with a ready-made caption copied for pasting.
- Insights opens with animated, journal-derived fun stats (counts, miles, weekday and rating bars).
- Add visit offers Wisconsin games for the picked date (Sidearm iCal, ESPN fallback for men's basketball). Open: a home/away field, and track once the 2026–27 feed publishes.

## Historical verification — October 4, 2026

The release URLs, record counts and live checks below are dated evidence, not a current production inventory or attestation.

- Apple Maps was enabled with approval and restricted to `coffee.erikrole.com`; verify it on that domain after each affected release.
- Frontend and isolated SQLite API regression tests pass. Local review covers owner sign-in, return save, deletion/restoration, shop history/Back, comparison counts, current/completed seasons, narrow dark layout, Vest game save/snapshot restore, and draft retention through owner-session expiry.
- Production released at https://305b1af5.vibes-and-grinds.pages.dev (source `c75bb59b4cd9e7ead59c45079addf8f92d853b66`), serving https://coffee.erikrole.com. GitHub CI run `37251590037` passed. Every original field and ID matches the private backup: 34 coffee visits, 35 Vest games, no deleted original rows; all visits have stable shop IDs.
- Live checks passed: guest mutations rejected on visit CRUD/upload/Vest/backfill; owner sign-in/backfill/export; Apple rendering and exact Williamson Street autofill; shop history/Back; factual active/completed seasons; mobile dark journal.
- With explicit approval, all 251 older unguarded Pages deployments were retired on 2026-10-04 (the first 25, then 226 found through pagination). All 251 `/api/visits` URLs return 404. A complete inventory leaves only the protected production release and protected previews; every remaining deployment and production/main alias rejects guest writes. Every journal/shop/alias/game/recovery field matches the pre-retirement export: 34 visits, 33 shops, 35 games, Vest revision 0.
- Wrangler lists only the first 25 deployments: always inspect every Cloudflare API page when auditing deployment history. Handoff CI `37255032376` passed; the production source at that verification was `c75bb59`.
- Native photo-picker automation is unavailable in the current in-app browser; isolated upload and image read-back passed; manual picker acceptance remains distinct.
- Approved data cleanup on 2026-10-04 mapped the two missing locations against exact Apple place pages. All 34 visits across 33 shops now have coordinates. Corrected Finca's municipality, seven meet labels, home event context, Pike Place spelling, and formatting. All 35 games have exact ESPN links; BYU is neutral-site. Stable IDs, ratings, dates, photos, and personal note wording were preserved. Vest revision is now 1 with the original game list retained in a recovery snapshot.
- Score-loading safeguards, factual score summaries, and Madison-scoped Apple search pass 17 frontend and 8 isolated SQLite tests plus the build and syntax checks. Both ESPN schedule types produced all 35 actual scores in an isolated copy; results agree and saved games remain unchanged. Live verification of the new code follows deployment.
- Seven missing photos and 17 empty notes remain optional personal additions. Black Vest, Black Zipup Vest, and Black Pullover are distinct garments, confirmed by the owner; keep their labels separate.

## Follow-up maintenance

- PRs #91–#103 and the MIT license from the former default branch reached `main` on 2026-12-12 through #106, with #94, #107 and #108. Where both lines changed the same code, `main`'s design and session-guarded Places routes were kept. Not ported from the tracker line: its Vest dashboard edits (NET cache retry, arrow-key tab navigation). #102 was closed as superseded by #108.
- `CLAUDE.md` now points at the `verify` skill from #107. Its driver uses headless Chrome and its quoted test counts are from November; update or drop it before relying on it.
- On 2026-12-12, 20 stale remote branches were deleted after a verified bundle backup at `~/Code Support/backups/recovery/vibes-and-grinds-branches-2026-12-12/`. The last six PR branches, including the former default, followed the same day (`pr-branches.bundle` in that folder). `main` is the only remote branch.

- Review existing dependency audit findings separately.
- `main` is the integration and Pages production branch, verified 2026-11-01. Inspect the setting and exact deployment source before publishing. Branch or binding changes require explicit infrastructure approval; every release must preserve the server-enforced owner-session gate.
