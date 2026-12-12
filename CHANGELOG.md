# Change notes

## 2026-12-12 — One system for Coffee and Vests

Coffee and Vests now read as two sections of one app instead of two separate sites.

- **Shared masthead.** Both modes have the same header: the vibes & grinds wordmark, a Coffee / Vests switch, and the light/dark button. The switch replaces the footer as the main way between the two; the footer link stays. On coffee.erikrole.com and vests.erikrole.com the switch loads the other site and the thumb slides in from the side you came from. On previews and localhost it changes in place, with the header holding still while the page changes under it.
- **One ground, two inks.** Vests now sits on the journal's paper, cards, borders and text colors in light and dark. Only the accent changes: burnt orange for Coffee, cardinal for Vests. The red record band, the scoreboard numerals and the condensed headings are unchanged. Vest body text and controls use Inter, and Vest cards share the journal's rounded corners.
- **Shared motion.** Hero numbers count up on arrival (stops and averages, wins and losses). Both tab strips have one underline that slides between tabs. The first rows of the journal and the games list rise in. Buttons press in when tapped. The light/dark icon spins in, and the cup in the switch steams. All of it is off with reduced motion.
- **Shared pieces.** One footer, one loading mark (a steaming cup), and sign-in, toasts and dialogs that take the mode's accent. The page title and browser bar color follow the mode.
- **Coffee hero.** The large heading is now "Coffee journal", since the wordmark moved to the masthead.
- **Game to coffee.** In a game's popup, "Coffee that day" links to that stop in the journal.

Not changed: data, API, sign-in and who can write.

Follow-up the same day:

- **Switching stays in place on coffee.erikrole.com.** The Vests side of the switch now opens `coffee.erikrole.com/?app=vest` without a page load, so the header holds still and the page changes under it. vests.erikrole.com still opens Vests directly, and its Coffee link goes to coffee.erikrole.com.
- **Coffee to vest.** A visit made on the day of a logged game shows the vest AJ wore and the result, linking to Vests.
- **Drawn icons.** The browser tab icon and the coffee mark in the games list are drawn cups instead of the ☕ emoji.
- **Toasts** appear below the masthead so they no longer cover the light/dark button.
- **Cleanup.** Removed 26 unused header and footer CSS rules and four stale root files (`INSTRUCTIONS`, `PLAN.md`, `PLAN.basketball-calendar-sync.md`, `VEST_TRACKER_IDEAS.md`). Updated backend dependencies with `npm audit fix`.

Later the same day, the work that had been sitting on the old default branch landed on `main`:

- **Recent orders.** The add-visit form shows AJ's last four orders as chips under the Order field. Tapping one fills it in.
- **Sign-in.** The access key field has a Show / Hide button and no longer autocorrects.
- **Add-visit on a phone.** A long game suggestion no longer pushes the form off the right edge, and the date field shrinks to fit.
- **Lighter first load.** The Vest screen, sign-in panel, shortcuts list and photo tools load when opened, and the map library sits in its own file. Switching to Vests fetches the screen first, so the change lands on the page and not on a loader.
- **Tests.** 92 new unit tests for the journal and Vest math run with the existing suites, and the backend gained handler and edge-case tests.
- **Removed.** Unused badge panel, shop card and helper code, and the unused chart library.
- **License.** The MIT license file is now on `main`.

Not changed: data, API routes, sign-in and who can write.

## 2026-11-30 — Redrawn vest icons

The garment icons are redrawn as one consistent set, each with its own outline: a button vest with a V-neck and armholes, a zip vest with a stand collar, a quilted puffer, a crew-neck pullover with ribbed trim, a collared polo, and a suit jacket with notched lapels. Each keeps its color from the name, adds a soft highlight, and drops fine detail at small sizes. Dark garments get a lighter rim so they show in dark mode. Garments whose names mention Bucky, Badgers or a W get a plain cream dot on the chest. No team logo is drawn or imitated.

## 2026-11-30 — Vest redesign: game-day program

The Vest page now reads like a team page in a sports app, with the vests as the players. References came from FotMob, the NBA, Apple Sports, Fixtured, the Premier League, Alta, Whering, WHOOP and Tonal on Mobbin.

- **Header band.** The season record sits in a Wisconsin red band joined to the masthead, with Home, Road and Neutral records and a streak. Because AJ works every game, the record counts every ESPN final, logged or not. A last-game card shows the final as large split numerals with the vest AJ wore, or a Log vest button. A "Next tip" line shows the next game on the schedule. On wide screens the card sits beside the record.
- **Tabs.** Games, Closet, Stats, Box scores and NET replace the long single scroll. The open tab is kept in the URL.
- **Games.** Results are listed with the date in a column on the left, the opponent, a round W/L marker and the final score, and the vest (or + Log vest) underneath. The vest filter bar and the form guide sit above the list.
- **Closet.** A grid of every vest worn, filterable by Vests, Suits and Tops. Each tile shows this season's record, the all-time record, the last five results and a Best record or Most worn badge. Tapping a vest opens its popup, with an all-time view for vests not worn this season.
- **Stats.** Highlights, coffee days, the margin chart, halftime splits, the vest comparison and vest records.
- Round W/L markers are used for results throughout. The old scoreboard and next-game card were removed.

## 2026-11-30 — Vest design pass: chips, filter, highlights, comparison, share card

- **Vest chips.** Each vest now has a small garment icon (vest, zip-up, puffer, pullover, polo or suit) in a color taken from its name. The chip appears in the game list, picker, filter, charts, records and popups. Pink, light gray and dark gray now get their own colors, and black chips get an outline so they show in dark mode.
- **Vest filter bar.** A row of vest buttons with their records sits under the tabs. One tap filters the record, scoreboard and game list, and highlights that vest's games in the season line.
- **Season line.** Each game's W/L square has a bar in that vest's color underneath, and tapping a game opens it.
- **Margin chart.** Average margins now run left and right from a zero line, with game counts. Vests with only one or two games are faded. It can be sorted by most worn or by margin.
- **Game popup.** It now shows the final score, halftime score, venue, TV, attendance and that day's coffee stop. Neutral-site games are labeled as neutral in the game list and popups.
- **Vest popup.** It shows this season's record and the all-time record, a season-by-season breakdown, and buttons to filter, compare or share.
- **Season highlights.** Factual plaques for longest vest streak, biggest win, closest win, vests worn and most ranked wins. Each one opens its game or vest. These replace the collapsed Storylines tab.
- **Tale of the tape.** Two vests side by side, starting with the two most worn: record, win %, margin, points scored and allowed, home/away/neutral, ranked record and best win run. The stronger number in each row is marked.
- **Logging.** After a tap, the stamp shows the vest's new record. The vest worn most recently is marked "Worn last game". A search box appears once there are more than 10 vests. When other games still need a vest, a "Next" button steps to the next one.
- **Share card.** A 1080×1350 PNG for a vest: color swatch, record, win bar, best run, average margin and biggest wins. It opens the phone's share sheet where available and downloads otherwise.
- **Fixes.** Two Vest colors had no dark-mode values, which made some popup and Storylines text unreadable. The scoreboard now shows a home record. The vest popup's game list and the Game Stats tab now stay within the selected season.

Uploading real photos of each vest is not included. It would need a new table and storage path, so it waits for approval.

## 2026-11-30 — Season log and vest picker

AJ works every game, so the dashboard now lists every game of the season, newest first, with ESPN's result and final score. Each game shows the vest AJ wore, or a **Log vest** button if it isn't logged yet. The header counts how many games still need a vest. **Log vest** opens a picker with a tile for each vest, showing a color swatch, all-time record, win bar, current streak, and a "Best record" or "Most worn" badge. Tapping a tile logs it, and a short stamp animation confirms the vest and result (shortened with reduced motion). New vests can be added from the picker, and games ESPN doesn't list can still be logged by hand. The old add-a-game sheet and the recent-games timeline are replaced.

## 2026-11-30 — Vest page refocused on vests worn

The Vest page is AJ's log of which vest he wore at each Badgers game he worked, plus the stats built from it. The ESPN schedule list, the schedule-driven "Next tip" card, and the empty coffee and NET notes are gone from the dashboard. The ESPN schedule is now only the source to log from. The main action reads "Log a game you worked", the sheet asks "Which game did you work?" and then which vest, and logged games are listed as "Games worked".

## 2026-11-30 — Adding Vest games from ESPN finals

Contributors could not add Vest games at all: the add button was hidden for anyone without the owner key, with no explanation. Both keys can now add games. **Add a game** lists the season's ESPN finals that aren't saved yet; tap one and pick the outfit. A season menu lets you add past seasons. Results always come from ESPN: the server looks up the final when a game is added, and fills in finals for saved games that are still waiting on one. Future games can't be added, and manual W/L taps only appear on games ESPN doesn't list. Hand entry is still available for played games ESPN misses. Signed-out visitors now see "Sign in to add a game" instead of nothing. Also fixed the sheet header collapsing on small screens and two low-contrast labels in dark mode.

The ESPN parsing was checked against saved records and uwbadgers.com. All 35 saved 2025–26 games match ESPN's date, result and overtime. The one difference is BYU, which is saved as neutral (an approved correction) while ESPN lists it as away. All 32 ESPN games for 2026–27 match uwbadgers.com on date, opponent and result.

## 2026-11-01 — Smaller photos from the image CDN

Journal assets also start a host-only 30-day HSTS policy for the custom domains, with no preload or subdomain expansion.

Cards now load responsive square WebP thumbnails and details/share cards use a bounded display image from `images.erikrole.com`, with a one-year immutable cache policy. Uploads retain the exact original for recropping and add optional browser-generated variants. Missing variants and encoder failures preserve the original-image path. All 32 existing originals were retained while 96 variants were added; no visit records were changed.

## 2026-10-30 — Share a visit to Instagram

The visit's "Share image" action is now "Share to Instagram". The share card comes in Post (1080×1350) and Story (1080×1920) sizes; the Story keeps the text clear of Instagram's reply bar. A ready-made caption (shop, city, scores, order, game, note, hashtags with a city tag) is shown with a Copy button. On a phone, Share to Instagram copies the caption and opens the share sheet with the image, since Instagram ignores text shared alongside an image; on a computer it saves the image and copies the caption. Nothing is stored. Checked at 375px in dark and light against read-only production data; the phone share sheet itself needs a check on a real device.

## 2026-10-15 — Share card uses the visit photo

The share card fell back to the placeholder cup because the R2 photo host sends no CORS headers, so the canvas couldn't read the image. Cross-origin photos now load through a same-origin `GET /api/photo?url=…` stream that only fetches the configured `R2_PUBLIC_URL` host (other hosts, plain http and look-alike hosts return 400). No bucket or Cloudflare setting changed; adding CORS to the bucket would be the alternative. Checked with the real happy coffee photo against a local backend.

## 2026-10-15 — Note over the photo; steam removed

In the visit detail, the note no longer sits as a separate block under a photo. The photo stays untouched by default with a small frosted "Note" pill in its corner; tapping it opens the note on a blurred glass panel over the lower part of the photo (max 55% of its height, scrollable), and "Hide note" closes it. Visits without a photo keep the Notes block. The animated steam next to the stop count is removed: it floated between the numeral and its label and read as a rendering glitch.

## 2026-10-15 — Color system pass

Filled accent controls used white text on the accent (3.3:1 light, 2.5:1 dark). They now use `--accent-fill` with `--on-accent`. Recurring literals became tokens (`--on-solid`, `--cream`, `--scrim`, the Vest red), and cream/accent alpha literals became `color-mix()` so they follow the theme. Hex and `rgba()` literals outside the token block fell from 129 to 82; the rest are listed in `DESIGN_SYSTEM.md`. Vest checked in light and dark, journal Insights in light.

## 2026-10-15 — Design system audit

Audited the design language (see `DESIGN_SYSTEM.md`) and fixed what was objectively wrong: light-theme text and rating colours that missed WCAG contrast, an accent colour used as text, radius tokens missing in dark mode, unused Tailwind palettes, and one-off easings/radii/font stacks. Added shared scales (type, space, radius, motion, layers), a global reduced-motion safety net, and tests that keep light/dark parity and contrast from regressing. Slight visible changes: light-theme secondary text and accent text are a little darker, and the mid/good rating colours are a touch deeper.

## 2026-10-15 — Livelier visit detail

The visit detail ratings now count up, with a fill bar that shows each score against its maximum, and each score shows where the visit ranks in the journal ("#7 of 34 · +0.5 vs avg"). Highlight chips appear when earned: best stop yet, best cup or vibe yet, top 3 stop, first stop in a state, best in a city. Ranks need at least three visits, and everything is computed from saved visits (`visitStanding.js`). Animations honor reduced motion.

## 2026-10-15 — More coffee fun

Built on the animated stats: a save celebration card (stop number, confetti at 18+ out of 20, milestone note at 25/50/75/100/150/200 stops, new-badge callout or a "next badge" hint); flip-open awards (best cup, best vibe, most visited, furthest from Madison, biggest comeback); a 50-state passport grid; a counts-only personality line; best coffee by sport and game-day stats from the saved sport field; a road-trip replay on the Map tab with a running straight-line mile counter; a "Share season wrapped" image; and a bit of steam by the stop count. Everything is computed from saved visits (`funExtras.js`, `funStats.js`), nothing is stored or generated, and animations honor reduced motion. Checked on read-only production data and a local test database at desktop and 375px in dark and light.

## 2026-10-15 — Coffee by the numbers

The Insights tab opens with an animated "Coffee by the numbers" section: count-up tiles (stops, shops, cities, states, straight-line road miles, perfect 10 cups), a few facts (farthest cup from Madison, go-to order, busiest month) and animated bars for stops by sport, average coffee rating by weekday and how the cups rated. Everything is computed from saved visits (`frontend/src/utils/funStats.js`); nothing is stored or invented. Animations start when the section scrolls into view and are off under reduced motion. Hand-typed shops without coordinates are left out of the distance stats. Verified on read-only production data at desktop and 375px mobile.

## 2026-10-14 — Game-day suggestions in Add visit

Picking a date in a new road-trip visit now looks up Wisconsin games that day and offers a one-tap fill for sport, opponent and the game's city. It reads Sidearm's public iCal feeds on uwbadgers.com (football, men's basketball, men's hockey, men's track and field, cross country) through `GET /api/badger-games?date=YYYY-MM-DD`, and falls back to ESPN for men's basketball when that feed is down. Typed values are never overwritten, Madison games don't fill the city (that would flip the visit to a home stop), and a failed lookup just shows no suggestion. Visits still have no home/away field; the suggestion shows at, vs or neutral but only saves sport, opponent and city. The men's track feed still shows the 2025–26 season, so it matches no 2026–27 dates yet. Nothing writes to the database and no Cloudflare settings changed.

## 2026-10-04 — Verified data cleanup and score safeguards

With approval and a fresh private database backup, repaired Madison Chocolate Company's Odana Road branch and Yaw Farm using exact Apple place IDs and coordinates. All 34 visits across 33 stable shops are now mapped. Corrected Finca's municipality to Fitchburg, cleared a leftover home opponent, repaired seven track meet labels, corrected Pike Place Coffee, and standardized order capitalization and whitespace without rewriting personal notes. Linked all 35 Vest games to exact ESPN events and corrected BYU to neutral-site using Wisconsin's official schedule. The versioned owner save retains the original games in a recovery snapshot (revision 1). Ratings, dates, photos, and internal IDs were preserved. The owner confirmed the three black garment labels describe distinct items.

Score loading now derives the correct season from saved games, includes NCAA tournament events, parses ESPN's structured scores, and uses Chicago game dates. Public reads cache supplementary scores only; they cannot rewrite saved game links or change owner revisions. Cached responses exclude other seasons and unlinked events. Around-Madison Apple autocomplete now requires the metro region; road searches retain entered city context.

The ESPN stats screen now uses the existing readable Vest surfaces, leads with final scores and expandable box scores, preserves neutral-site and overtime labels, includes one-game outfit samples, and replaces generated-style labels with factual descriptions. Missing halftime scores are excluded instead of appearing as zero; available halftime records report their coverage. Box scores keep Wisconsin and opponent turnovers in their proper columns, and changing the selected game cannot show a previous game's delayed response.

Verification: 17 frontend and 8 isolated SQLite tests pass, frontend build and backend/shared/Pages syntax checks pass. The actual ESPN schedules produced all 35 expected scores in an isolated database; saved results agree and game records remain unchanged. Authenticated production read-back confirms the planned corrections, stable IDs, and retained snapshot. Live code verification follows deployment. Seven photos and 17 personal notes remain blank rather than invented.

## 2026-10-04 — Whole-site flows and owner editing

The journal now has full shop histories, shareable URLs and browser Back, clearer sorting, sample-aware comparisons, and factual road-season summaries. Return visits start with fresh event context and ratings; track/cross country labels use events rather than head-to-head matchups. The compact warm-paper UI includes narrow-screen and dark treatments, and missing locations have an owner repair flow.

Owner sign-in protects server-side changes, including uploads and Vest saves. Visits move to a recoverable deleted list; a private export includes all journal/recovery records. Stable internal shop IDs reconcile provider aliases only with physical-location evidence. Vest saves validate the complete list, reject stale revisions, preserve ESPN IDs, and create recoverable snapshots. Public browsing never saves games. Generated hype, outfit recommendations, misleading confidence percentages, and the hidden logo mode switch are removed. Outfit summaries show actual completed-game records and games worn.

Verification: 15 frontend and 5 isolated SQLite API tests pass, production frontend build passes. Local owner return-save, deletion/restoration, history/Back, comparisons, season labels, mobile and dark rendering reviewed. Vest saves/restoration and draft retention after session expiry passed. Isolated photo upload and image read-back passed; the native picker could not be automated. Production data backed up; additive migration applied. Production release: https://305b1af5.vibes-and-grinds.pages.dev, source `c75bb59b4cd9e7ead59c45079addf8f92d853b66`, serving https://coffee.erikrole.com. GitHub CI `37251590037` passed. Every original field and ID in the 34 coffee visits and 35 games matches the private backup. Live guest-write denial, owner sign-in/backfill/export, Apple map/autofill, shop links/Back, active/completed seasons, and mobile dark UI passed. With explicit approval, all 251 older unguarded deployments were retired: the original 25, then 226 discovered through a complete paginated inventory. Every retired `/api/visits` URL returns 404. Only protected production/previews remain, and every remaining deployment plus production/main aliases rejects guest writes. An authenticated export confirms all journal/shop/alias/game/recovery fields remain unchanged (34 visits, 33 shops, 35 games, Vest revision 0). Handoff CI `37255032376` passed. Fresh local verification passed all 20 tests, frontend build, and backend/shared/Pages syntax checks.

## 2026-10-04 — Journal UI and maps

Released: compact journal counts and average ratings; clearer add/edit/return flows; saved-shop autofill; optional trip/photo details; precise ratings including zero; draft retention and discard confirmation; immediate filtering and corrected newest/best sorting.

Apple Maps links now work for all entries. MapKit JS search and maps activate when a domain-restricted `APPLE_MAPS_TOKEN` is configured. Google Places search and repaired OpenStreetMap tiles remain the fallback. Apple place IDs are namespaced without a database migration; manual location edits clear stale coordinates.

Verification: frontend tests and build, API syntax checks, and browser review. Successful create/edit persistence passed in an isolated SQLite database. A production domain-restricted Apple Maps token was created and configured with approval; live map rendering, dark mode, and exact business selection/address autofill passed on `coffee.erikrole.com` without changing journal data. Photo upload remains a separate acceptance step. See ROADMAP for remaining work. Production release: https://5d79808d.vibes-and-grinds.pages.dev, source `834fdb3ba02ff9bf97f4d1ce32c4fb11e6a08f81`, serving https://coffee.erikrole.com. Final map polish groups nearby markers and limits autocomplete to businesses. GitHub CI run `37247353845` passed, including all 12 tests, frontend build, and 14 API syntax checks. Live Apple rendering and exact Colectivo Williamson Street autofill passed on the custom domain. Mobile layout, dark/light themes, saved-shop keyboard selection, draft retention, and local create/edit persistence were reviewed. Apple cluster-click zoom was not automated because the SDK uses a closed shadow root; grouped markers rendered successfully. Existing dependency audit findings and photo-upload acceptance remain follow-ups.
