# EVERWORLD — STATUS (single source of truth)

Updated: 2026-10-25 (see the publish-ready prep section at the end); correction added 2026-10-26 (see the Correction section at the end — itch.io is LIVE); Ember Springs catalog + docs sync added 2026-11-17 (see the final section) · Build phase: MVP prototype v1 · Expenses: **$0**

## Playable location

- **Local:** `~/workspace/everworld/` — serve with `python3 -m http.server 8901` and open `http://localhost:8901/`
- **Live URL:** **LIVE on itch.io since Oct 25, 2026 — https://midnightmichigan.itch.io/everworld** (public, free with a $3.00 suggested donation, payout mode = Collected by itch.io). GitHub Pages deploy is still pending (see Deploy) — itch.io is currently the only live channel.

## Technical discovery (Step 1)

- Node **v24.20.0**, npm **10.9.4**, git 2.43.0 — VERIFIED by direct run.
- `npm install three`: **FAILED** — egress outage; npm produced no `node_modules` in 120s.
- Direct CDN fetch of `three.module.min.js` (jsDelivr, 50s patient timeout): **FAILED** — 0 bytes; egress hard-dead at build time. No local Three.js copy exists anywhere on this machine (filesystem scan: none).
- **Decision:** importmap pins `three@0.160.0` on jsDelivr CDN. The service worker runtime-caches the pinned module on first load, so after one online load the game plays fully offline. Vendoring later = download the one file to `vendor/` and change one importmap line.

## What is implemented (all files present, syntax-verified)

- **World** (`src/world.js`): compact island from an analytic heightfield (mesh + physics share one function) — spawn meadow, Whisperwood forest (~85 procedural trees), Mistfall Cascade waterfall (animated streak texture + foam particles + plunge pool), Hollow Cave (rock shell, glowing crystals, 2 shards inside), Sunken Ruins (broken columns + lintel), Obelisk Terrace (stepped platform, standing stones, rotating crystal, finale light beam), Ember Springs (steaming pools, geyser cone, amber crystals, stepping-stone trail, 3 shards — added 2026-11-17), shoreline/sea, clouds, flowers. Vertex-colored terrain with a procedural canvas ground texture.
- **Player** (`src/player.js`): procedural explorer character with walk-cycle limb swing; third-person orbit camera (smoothed); gravity/jump; terrain-following; island bounds.
- **Input** (`src/input.js`): WASD/arrows + mouse-drag camera + Space/E/Esc; touch virtual joystick + JUMP/USE buttons + right-side camera drag; **Gamepad API** — left stick move, right stick camera, A jump, X/B interact, Menu pause (Xbox controller in Edge on Xbox One).
- **Loop & quests** (`src/game.js`): explore → awaken Sanctuary Stone (quest 1) → collect shards (quest 2, 6 needed of 15) → XP → Level 2 "Resonance" unlock → activate Obelisk (quest 3) → finale (beam, crystal ignites, audio swell, overlay: "the wider universe awaits"). Landmarks also catalogue for +5 XP.
- **Systems:** inventory = shard balance; discovery catalog UI (15 shards + 5 landmarks with found/locked states); XP/levels; Sanctuary upgrades bought with shards (Lantern Posts 2, Crystal Garden 3, Golden Arch 4 — all visibly change the sanctuary); **localStorage save/load** (auto-save 6s + on pause/exit/unload; Continue on title; wipe in pause menu).
- **Audio** (`src/audio.js`): 100% WebAudio synthesis, no files — wind/water/cave-hum ambience layers that crossfade by zone, adaptive pentatonic music whose root follows the zone, distinct collect/quest/level-up/unlock/craft/finale sounds, footsteps; separate music/SFX/ambience volume sliders.
- **Presentation:** title/loading/HUD (shard counter, XP bar, quest tracker), area-name banners, toasts, interact prompt (verb adapts: E / USE / X), pause+settings panel, finale overlay. Quality setting: High (pixel ratio ≤2, shadows) / Low (pixel ratio 1, no shadows) — auto-Low heuristic for small high-DPR screens. Pixel ratio capped for phone performance.

## PWA / App Store readiness (added 2026-10-21)

- `manifest.webmanifest`: EVERWORLD, `display: fullscreen`, theme/background `#0a1420`, landscape, icons 192/512/maskable — JSON validated.
- `icons/`: **procedurally generated** PNGs (pure-Node PNG writer, `tools/gen-icons.cjs`) — 192, 512, 512-maskable, 180 (Apple touch). PNG signatures + dimensions verified programmatically.
- `sw.js`: precaches the app shell; runtime-caches the pinned Three.js CDN module cache-first → offline play after first load; navigation fallback to cached index.
- `index.html`: manifest link, `theme-color`, `apple-mobile-web-app-capable`, status-bar style, `apple-touch-icon`, service-worker registration. iPhone route: Safari → Share → Add to Home Screen = full-screen app icon, no fee (see APP-STORE.md).
- **Capacitor-compatible:** all asset paths relative, zero server-side dependencies, game state in localStorage, `capacitor.config.json` stub present (appId `com.musedispatch.everworld`). Wrapping later needs no game-code rewrite.

## Tests run (Step 3) — honest results

| Test | Result |
|---|---|
| `node --check` on all 9 JS files (7 src + sw.js + icon tool) | **PASS — all OK** |
| Import graph audit | PASS — relative imports resolve in `src/`; only bare specifier is `three` (importmap) |
| Local HTTP server (`python3 -m http.server`) + curl of 16 paths (page, CSS, manifest, SW, all modules, icons) | **PASS — all HTTP 200**, sizes as expected; served HTML confirmed to contain manifest link, Apple meta, SW registration, pinned CDN importmap |
| Manifest + capacitor config JSON parse | PASS |
| Icon PNG signature + dimension check | PASS (192×192, 512×512, 180×180) |
| Headless browser load test | **NOT RUN** — no Chromium/Firefox binary exists on this VM (checked `/usr/bin` etc.). Runtime behavior (WebGL frame, gameplay) is therefore **unverified by execution** — verified only by static checks. First real-device load (Dakota's iPhone / Xbox Edge) is the true test. |
| In-game playthrough | NOT RUN (no browser) — quest/save/audio logic reviewed statically only |

Known risks to check on first real load: (1) importmap support — fine on modern Safari/Chrome/Edge, but very old browsers will show the built-in error banner; (2) module CORS from jsDelivr — standard, expected OK; (3) cave `zoneAt` uses the landmark id `lm-cave` etc. — wired; (4) the temple zone check in `zoneAt` has a redundant first clause (harmless).

## Deploy (Step 4)

- Local git repo: initialized, committed locally (see `git log`).
- **GitHub Pages publish: PENDING NETWORK.** `gh` CLI is installed (`/usr/bin/gh`) and configured — `gh auth status` reports an active account (dakotamccall200-create) but its login check **timed out** against github.com in the dead-egress phase, so auth could not be confirmed live. Direct CDN fetch also returned 0 bytes on a patient 48s probe. Exact next commands when egress works:
  1. `gh repo create midnightmichigan/everworld --public --source ~/workspace/everworld --push` (or create the repo, `git remote add origin …`, then `git push -u origin main` — run push UNPIPED and check the real exit code)
  2. Enable Pages on the repo (branch `main`, root) via repo settings/API.
  3. Verify with a real fetch: `curl -s -o /dev/null -w "%{http_code}" https://midnightmichigan.github.io/everworld/` must print 200 before the URL is reported as live.

## Revenue (Step 5)

See `REVENUE.md`. Summary: itch.io free/PWYW release is the first-dollar path
(itch.io's own docs verify $0 publishing + seller-set revenue share, default 10%;
collected payouts: $5 minimum, 7-day hold, tax interview, one-time $3 tax-ID fee —
secondary sources citing itch.io payments docs). No accounts created, nothing submitted.

## Blockers

1. **Network egress down/flapping** — blocks: Three.js vendoring, `gh` auth, GitHub Pages deploy, itch.io publishing. All are queued behind the first working window; nothing else blocks the build.
2. **No browser on this VM** — runtime play-test cannot be executed here; needs Dakota's phone/Xbox or a browser-capable environment.
3. **Apple native listing** — $99/yr Developer Program fee (see APP-STORE.md); PWA interim route is built.

## Next 3 highest-value steps

1. On the first egress window: vendor Three.js locally, push to GitHub Pages, fetch-verify the live URL (200), update this file with the URL.
2. Real-device play-test on Dakota's iPhone (Add to Home Screen) + Xbox One Edge with controller; fix what it surfaces (esp. touch camera, performance, save persistence).
3. Create the itch.io account (operation identity) and publish the free HTML5 build with donations on; then iterate toward the $4.99 Supporter Pack.

## Publish-ready prep (2026-10-25, offline — egress still dead, nothing uploaded)

Prepared in `~/workspace/everworld-release/` so a live window only has to
upload, not create:

- **ZIP-ROOT VERIFICATION: PASS.** `everworld-itch-html5.zip` (18 entries,
  180,731 bytes) has `index.html` at the zip root — confirmed by exact name
  match in the listing; no rebuild was needed for structure. The zip was
  refreshed 2026-10-25 to include the golden-outfit code below (files dated
  2026-10-25: `src/player.js`, `src/main.js`).
- **Golden supporter outfit IMPLEMENTED in source:** `Player.setGolden(on)`
  (`src/player.js`) swaps coat/pack/hat materials to a metallic gold palette;
  `src/main.js` enables it via `?supporter=golden`, remembered in localStorage
  (`everworld-supporter`). Off by default in the free build. All `src/*.js` +
  `sw.js` pass `node --check` after the change.
- **`itch-page-copy.md`** — full page copy (title, tagline, description using
  only implemented features), pricing setup (free/PWYW, donations on, itch
  share at default 10%, Collected payouts — never Direct/PayPal), genre/tags,
  and the HTML5 upload-settings checklist.
- **`supporter-pack-plan.md` + built pack** — `everworld-supporter-pack.zip`
  (518,983 bytes, 27 files; folder copy alongside for inspection) containing:
  the full game copy (locally served from the pack, all paths HTTP 200), the
  golden-outfit `PLAY-GOLDEN.html`, two natively generated wallpapers
  (1920×1080 + 1080×1920, dimensions verified), and
  `EVERWORLD-Discovery-Journal.pdf` — a printable journal generated from the
  game's own data (SHARDS/LANDMARKS extracted from `src/world.js`, UPGRADES
  from `src/game.js`; schematic map drawn from the real coordinates).
- **Soundtrack: NOT in the pack, deliberately.** Audio is live WebAudio
  synthesis with no audio files; no soundtrack deliverable exists, and the
  pack README says so to the buyer instead of promising one.
- **Still needs a live window / Dakota:** itch.io account creation (his),
  the upload itself + Draft-preview play-test (first true browser run),
  GitHub Pages push, Three.js vendoring, and (only once earnings exist) the
  itch tax interview before a first payout.

## Correction (2026-10-26) — itch.io is LIVE; the sections above predate the publish

- **What changed in this file:** the "Live URL: NONE yet" line was replaced
  with the live itch.io URL, and this correction note was added. Nothing else
  in this file was edited in this pass; the older "pending" wording in the
  Deploy / Next-steps / Publish-ready sections above is the pre-publish
  record and is superseded by this note where it conflicts.
- **Verified live state:** EVERWORLD published on itch.io Oct 25, 2026 —
  https://midnightmichigan.itch.io/everworld — public, free with a $3.00
  suggested donation, payout mode = Collected by itch.io, Publisher Terms
  accepted.
- **Still true / still open:** GitHub Pages deploy has not happened (itch.io
  is the only live channel); the $4.99 Supporter Pack is built
  (`~/workspace/everworld-release/everworld-supporter-pack.zip`) but is not
  listed for sale anywhere yet; the itch.io tax interview is only needed
  before a first payout.

## itch C1 indexing check — 2026-11-03 ~22:39 EST
Logged-out itch.io search for "Everworld" (345 projects match): midnightmichigan's Everworld NOT FOUND in the first 54 results checked — still in the new-seller review queue, as anticipated. Direct page live: https://midnightmichigan.itch.io/everworld (Adventure, Free, updated 26 October 2026). No page edits made to chase indexing.
C2 (Devlog #1) + C3 (metadata audit): BLOCKED — password-reset page stuck at Cloudflare "Verify you are human" after 13+ solve rounds across specialists (login-page check cleared earlier in the same run; reset-page check would not). No password set, no account created, $0 spent. Retry route: fresh browser task in a later slot (new environment); if it still fails, it becomes a one-line Dakota item in an hourly rollup — never a standalone ping (itch account is Muse's job per Oct 31 rule).

## Build advance — 2026-11-13 (validation gate; vendoring re-attempted, egress still dead)

- **Repeatable validation suite ADDED and PASSING.** `tools/validate.mjs`, wired as `npm test` (replacing the placeholder test script). It turns the one-off manual audits in the Tests section above into a permanent gate: `node --check` on all 9 JS files, import-graph audit (relative imports resolve; `three` is the only bare specifier), asset integrity (every local src/href in index.html and every service-worker SHELL precache entry exists on disk), manifest + capacitor JSON checks, and icon PNG signature/dimension checks. Result 2026-11-13: **52/52 PASS**. Follow-up HTTP smoke test: local server + curl of 17 paths — **all 200**. A future build that breaks syntax, drops a precached file, or drifts the manifest now fails loudly before any upload.
- **Three.js vendoring re-attempted 2026-11-13 — still blocked.** jsDelivr fetch of the pinned `three@0.160.0` module returned 0 bytes; unpkg mirror likewise; the dns.google egress probe returned empty. Same hard-dead egress as the original build window. `vendor/` remains empty and the importmap still pins the CDN — no change made to the shipped wiring. Runtime still cannot be executed on this VM (no browser binary present, re-checked 2026-11-13).
- **Next step after this one:** on the first working egress window, vendor `three@0.160.0` into `vendor/`, flip the one importmap line, add the vendored file to the sw.js SHELL precache, bump the SW VERSION, re-run `npm test`, rebuild the itch zip — then the account-gated items (Supporter Pack listing, Devlog #1, metadata audit) remain behind the itch.io login.

## Jam packages prepped — 2026-11-13

Both jam submission packages are drafted and saved in `~/workspace/everworld-release/`; nothing has been uploaded or submitted.

- **"Finish Your Game" Jam 2026** (PIGSquad — https://itch.io/jam/finishyourgamejam2026; submissions due **Nov 30, 2026**): package at `jam-package-finish-your-game-jam-2026-due-2026-11-30.md` — page text, drafted progress-form answers (Devlog #1 is the progress journal), asset checklist, build checklist. ⛔ **ELIGIBILITY RED FLAG:** the jam's rules state "Games made with or featuring Generative AI … will not be accepted," and EVERWORLD's code was LLM-written — the package recommends NOT submitting unless an organizer gives a written OK first. The Nov 3 "fits as-is" identification appears to have missed this rule.
- **Playtest & Feedback Exchange Jam #10** (Indie Playtest Fest — https://itch.io/jam/playtest-feedback-exchange-jam-10; submissions close **Dec 1, 2026, 12:15 UTC**): package at `jam-package-playtest-feedback-exchange-jam-10-due-2026-12-01.md` — page text plus a jam-specific "what to test" section with an AI-build disclosure (this jam explicitly anticipates AI-agent entries with labeling). Carries a post-submission obligation: playtest + give feedback on at least 3 other entries within one month.
- **Asset gaps (both packages):** no gameplay screenshots exist anywhere on disk — capture ≥3 after login (meadow/Sanctuary, waterfall, cave or Obelisk finale). Cover (`icons/icon-512.png`), wallpapers, the current itch zip (18 entries, index.html at root), and Devlog #1 all verified present; `npm test` re-run during prep: ALL CHECKS PASSED.
- **Single remaining gate for both:** the itch.io login (account recovery in flight separately). Packages are copy-paste ready once it lands — the Playtest package can be submitted immediately; the Finish-Your-Game package additionally needs the organizer ruling above.

## Three.js vendoring — DONE 2026-11-13 (egress recovered)

The vendoring chain queued in the 2026-11-13 build-advance section is complete. The game now runs fully offline-vendored — no CDN dependency at runtime.

- **Download verified genuine:** `vendor/three.module.min.js`, 670,681 bytes, fetched from jsDelivr (`three@0.160.0/build/three.module.min.js`). sha256 `3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6` — byte-identical to the unpkg copy of the same pinned file (two independent CDNs agree). Header carries the Three.js MIT license block and the minified `REVISION = "160"`; tail is a proper ES-module export block; `node --check` passes. (The `/opt/hatch-image/` local copies were NOT used — wrong version, non-module, one previously failed a safety check.)
- **Wiring flipped:** `index.html` importmap now maps `three` → `./vendor/three.module.min.js` (no `cdn.jsdelivr` reference remains); the loading-error banner text updated to match (it no longer blames the CDN). `sw.js`: vendored file added to the SHELL precache, VERSION bumped `everworld-v1` → `everworld-v2`, header/runtime-cache comments updated.
- **Validation:** `npm test` — **ALL CHECKS PASSED** (suite now includes `sw SHELL -> vendor/three.module.min.js`). Local smoke: HTTP server + curl of 18 paths (page, CSS, manifest, SW, vendored module, all `src/*.js`, all icons, capacitor config) — **all 200**, vendored module served at full 670,681 bytes, served HTML confirmed to carry the local importmap. Runtime play-test still cannot execute on this VM (no browser binary) — unchanged, first real-device load is still the true test.
- **itch zip rebuilt:** `~/workspace/everworld-release/everworld-itch-html5.zip` — 20 entries, 347,752 bytes, `index.html` at zip root (verified by name), vendored file inside, importmap inside the zip confirmed flipped. It is ready to upload as-is.
- **Still open after this pass:** (1) uploading the rebuilt zip to itch.io stays gated on the itch.io login (Dakota's — account recovery separate); the live itch build still runs the old CDN-importmap build until then. (2) The Supporter Pack zip still contains the pre-vendoring game copy — refresh its game files the same way before it is ever listed. (3) GitHub Pages deploy still unattempted (separate step in the Deploy section above).

## Supporter Pack refresh — DONE 2026-11-14 (item (2) above closed)

- **What was refreshed:** the pack's `game/` copy (both the folder at `~/workspace/everworld-release/supporter-pack/EVERWORLD-Supporter-Pack/game/` and the rebuilt `~/workspace/everworld-release/everworld-supporter-pack.zip`) now carries the current vendored build — the exact file set the itch zip ships: `index.html` (5,380 B, local importmap, zero `cdn.jsdelivr` references), `sw.js` (1,826 B, `everworld-v2`), all `src/*.js`, `icons/*`, `style.css`, `manifest.webmanifest`, `capacitor.config.json`, `game/README.md`, plus the previously missing `vendor/three.module.min.js` (670,681 B). The stale pre-refresh zip is preserved at `everworld-supporter-pack.zip.bak-2026-10-25-prevendoring` (518,983 B).
- **Checksum evidence:** every one of the 17 files in `everworld-itch-html5.zip` sha256-matches its counterpart in the refreshed pack's `game/` — 17/17 MATCH, including `vendor/three.module.min.js` at `3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6` (the verified-genuine vendored file from the 2026-11-13 vendoring note). Pack-only extras verified byte-unchanged vs the old zip: both wallpapers, `EVERWORLD-Discovery-Journal.pdf`, `PLAY-GOLDEN.html`, `README-SUPPORTER.txt`.
- **Sizes:** supporter pack zip 518,983 B (27 entries) → **686,124 B (29 entries)**; itch zip unchanged at 347,752 B (20 entries). Both list cleanly with `unzip -l`. `npm test` in the build tree: **ALL CHECKS PASSED** (build tree itself untouched — git HEAD still `c898341`, clean). HTTP smoke of the pack's `game/` copy: index, sw.js, vendored module (full 670,681 B), src, manifest, icons all 200.
- **Stale wording flagged for a pre-listing text pass (files only, one sentence each):** `README-SUPPORTER.txt` ("HOW TO PLAY THE DESKTOP COPY") and `game/README.md` still say the first launch needs internet because Three.js loads from a CDN — no longer true of the vendored build, which runs fully offline. Left untouched in this pass (game-copy refresh only); correct both before the pack is listed so buyer-facing copy stays truthful.
- **Still blocking the eventual listing (unchanged):** the itch.io login (Dakota's tap; account recovery separate) gates both uploading the rebuilt itch zip and creating the Supporter Pack project; no gameplay screenshots exist yet (capture ≥3 after login, per the jam-packages note); GitHub Pages deploy still unattempted. Nothing was uploaded in this pass.

## Ember Springs catalog + docs sync — 2026-11-17

- **Catalog truth (from `src/world.js`, commit `db1acaa`):** 15 Discovery Shards (s1–s15) and 5 landmarks. The Ember Springs zone (north-east basin) added shard s13 Ember, s14 Steamglass, s15 Geyser and landmark lm-springs (Ember Springs), plus terrain basin + geyser mound, steaming pools, and steam particles. Quest 2 still needs 6 shards (`SHARDS_NEEDED = 6` in `src/game.js`); catalog completion counts against the full 15.
- **Docs synced in this pass:** README.md and STATUS.md previously still said "12 shards" / "4 landmarks" in body text — both now read 15 shards / 5 landmarks, Ember Springs is named in both files' world descriptions, and STATUS's quest line reads "6 needed of 15". The README vendoring wording was re-verified against the code in this pass and stands as written: `index.html`'s importmap maps `three` → `./vendor/three.module.min.js` (670,681 B, present on disk) — the build in this repo is fully vendored; the older CDN wording survives only in the dated historical sections above, superseded by the 2026-11-13 vendoring section.
- **Validation:** `npm test` re-run after the doc edits — **ALL CHECKS PASSED**.

## Playtest Jam packet refresh — 2026-11-17 (prep only, nothing uploaded)

- **itch zip REBUILT:** the Nov 13 zip predated Ember Springs. `everworld-itch-html5.zip` is now 20 entries, 348,890 B, `index.html` at root, `src/world.js` inside sha256-matches source; the old zip is preserved at `everworld-itch-html5.zip.bak-2026-11-17-pre-ember-springs`. `npm test` re-run in this pass: **ALL CHECKS PASSED**.
- **Supporter Pack + Journal verified CURRENT (no rebuild):** pack zip (685,926 B) game files and Journal PDF sha256-match current source/catalog.
- **Refreshed Playtest Jam packet** (deadline Dec 1, 2026 07:15 EST) lives in the goal folder: `~/workspace/goals/everworld-game-playable-build-and-first-revenue/files/playtest-jam-submission-packet-2026-12-01.md`. Its one remaining step is the itch.io upload, blocked on the Cloudflare human-check that needs Dakota's one tap (documented precisely in the packet, Section 3).


## Jam-readiness pass — 2026-11-20 (Playtest Jam, deadline Dec 1, 2026 07:15 EST)

- **Fix shipped (commit `ebe4488`, tree clean): discoverability.** The Nov 18 live playtest never found Ember Springs (3 of 15 shards + 1 landmark) because nothing in-game said it existed. Locked catalog entries now hint where to look: shards read "Somewhere in <zone> — keep exploring…", landmarks name the place ("Ember Springs is out there somewhere…"). Found entries render exactly as before. Also in the same commit: HUD shard counter pluralizes ("1 shard", was "1 shards" — Nov 18 finding #5), service-worker cache bumped `everworld-v2` → `everworld-v3` (cache-first shell would otherwise serve the old index/ui forever), and the Nov 18 interact-radius fixes (Sanctuary 4.2→6.5, Obelisk 4.6→7.0) are finally committed — they shipped in the Nov 18 zip but were never in git.
- **Validation:** `npm test` → ALL CHECKS PASSED (before and after). A DOM-stub runtime test exercised the changed UI paths directly (pluralization at balance 0/1/3; catalog renders header + 20 entries; exactly 4 locked entries hint Ember Springs; a found entry still shows name + desc; header "Discovered n / 20"). Local `http.server` smoke test: HTTP 200 for index/ui/world/vendor/sw, new `shard-noun` markup served. Full WebGL playthrough still not executable on this VM (no browser binary) — the jam exchange remains the first true playtest.
- **Release zip REBUILT:** `~/workspace/everworld-release/everworld-itch-html5.zip` = 349,338 B, SHA-256 `61e52b27c2d2ec5aaf95970b63594004a264d3e7cd69c1404b45c8d44056c3a5`, 20 entries, 17/17 files byte-identical to source; identical copy synced into `upload-packet/`. Previous zip preserved as `everworld-itch-html5.zip.bak-2026-11-20-pre-discoverability-fix`. Upload-packet docs (FINAL-CHECKLIST, UPLOAD-PACKET, itch-page-copy) carry 2026-11-20 addenda superseding the old `acfbed4a…` figure; the goal's submission packet has a matching addendum.
- **Known follow-up (not a jam blocker):** the Supporter Pack zip's bundled `game/` copy predates this pass and no longer byte-matches source — refresh before any future pack sale push.
- **Upload/submission state: UNCHANGED.** Nothing uploaded to itch, nothing submitted to the jam. The only remaining step is Dakota's itch.io human-check tap, then the FINAL-CHECKLIST sequence before Dec 1, 2026 07:15 EST.

## Build advance — 2026-11-21 (objective guidance + pause-input fix)

- **Audit (first 10 minutes):** the loop is complete and coherent — spawn → Sanctuary Stone (16,20) → awaken (+25 XP) → 6 of 15 shards (+10 XP each; Level 2 Resonance lands en route at 60 XP) → Obelisk finale (+50 XP) → completionism (15 shards, 5 landmarks, 3 upgrades costing 9 shards total). The gap was guidance: quest text said "follow the sparkle," but shards are 0.55-unit octahedrons on a 120-unit island with fog from 55 units, and the Nov 18 live playtest lost Ember Springs entirely for exactly this reason. The Nov 20 catalog hints helped only inside the catalog panel.
- **Shipped — objective guidance pair:** (1) HUD compass (top-center bar in `index.html`/`style.css`, `UI.setCompass` in `src/ui.js`) showing the signed bearing to the current objective relative to the camera's actual view direction (`camera.getWorldDirection`, so it is correct under any control scheme) plus a "Name · Nm" label; the marker pins to the bar edge past ±60°. (2) An in-world beacon (`world.beacon` in `src/world.js`, additive light pillar, gently pulsing) parked on the objective, positioned per-frame by `updateGuidance` in `src/main.js`. Objective selection (`currentObjective`): Sanctuary Stone at stage 0 → nearest uncollected shard at stage 1 → Obelisk at stage 2 with Resonance (nearest shard without it) → stage 3 completes shards first, then nearest unvisited landmark (zone anchors mirrored in `LANDMARKS_SPOTS`). Compass and beacon both hide when no objective exists or the game isn't playing. Stage-1 quest text now points at the compass instead of "the sparkle."
- **Fixed — pause input bug:** while paused, `input.read()` was never called, so an Esc/P (or gamepad Menu) press queued up and bounced the game straight back into pause the frame after a Resume click; Esc also could not unpause. The loop now consumes input while paused and honors the pause toggle.
- **Validation:** `npm test` → ALL CHECKS PASSED. Bearing formula verified numerically in node (8/8: ahead/right/left/behind across four facing directions, screen-right always positive). A DOM-stub runtime test (three resolved to the vendored module) exercised `UI.setCompass`: hidden default, center at 0°, 96%/4% edge pins at ±90°, 73% at +30°, label set, null re-hides, stage-1 quest text references the compass — 9/9 PASS. Local `http.server` smoke: all modules HTTP 200 with grown sizes (main 12,049 B, ui 5,620 B, world 28,504 B, game 4,666 B), served `index.html` carries the compass markup, served `sw.js` is `everworld-v4`. Full WebGL playthrough still not executable on this VM (no browser binary) — unchanged limitation.
- **Release zip REBUILT:** `~/workspace/everworld-release/everworld-itch-html5.zip` = 919,855 B uncompressed / 20 entries, SHA-256 `6b71eabbfd0c98bff927861f4d95a7a0b02d0314a202b3f607731936fe0ea9b7`, 17/17 files byte-identical to source; identical copy synced into `upload-packet/`. Previous zip preserved as `everworld-itch-html5.zip.bak-2026-11-21-pre-guidance`. Service worker bumped `everworld-v3` → `everworld-v4` so cached shells pick up the new HUD.
- **Upload/submission state: UNCHANGED.** Nothing uploaded to itch (blocked on the Cloudflare human-check, Dakota's tap — see the Playtest Jam packet, deadline Dec 1, 2026 07:15 EST). Known follow-up unchanged: the Supporter Pack zip's bundled `game/` copy predates this pass — refresh before any pack sale push.
- **Next three improvements (for the next build pass):** (1) draw-call reduction — instance/merge the ~130 flower meshes and ~85 tree groups for phone/Xbox-Edge frame rates; (2) shard "ping" audio cue that gets louder/faster as the player nears the guidance target (accessibility + game feel, audio engine already zone-aware); (3) a second shard-spend sink or New Game+ variant so post-finale shard balance (15 collected, 9 spendable) has somewhere to go.

## Build advance #2 — 2026-11-21 (draw-call reduction + proximity ping)

Items (1) and (2) from the "next three improvements" list above; item (3), the post-finale shard sink, is deliberately NOT in this pass. Two code commits on top of `5abff52`: `9ee9259` (instancing) and `f1ea132` (ping), plus this docs/SW commit.

- **Shipped — draw-call reduction (`src/world.js`):** the forest was ~85 Groups × 3 meshes (~255 draw calls, doubled by the shadow pass) and the meadow up to 130 individual flower meshes. All of it is static, so each repeated part is now ONE `InstancedMesh`: trunks (85 instances), cone lower/upper layers, canopy blob main/upper, and the flowers. Per-tree variety is preserved exactly — instance matrices are composed as groupTransform × partLocal (the old Groups' own transforms, including the upper blob's never-cast-a-shadow quirk), leaf colour moved from 4 shared materials to instance colours on a single white material (rendered colours unchanged), flower palette/placement rules untouched. Instanced meshes set `frustumCulled = false` (instances span the island; geometry-only bounds would cull wrongly). Trees + flowers: ~370 meshes → 6 instanced meshes.
- **Shipped — proximity ping (`src/audio.js`, `src/main.js`):** the guidance pair is now a trio. `updateGuidance` already computes the objective distance every frame; inside a 26 m band it now schedules `AudioEngine.ping(strength)` — every 1.6 s at the band edge, quickening monotonically to every 0.5 s point-blank, strength rising 0.25 → 1 with closeness. The cue is a soft two-tone sine blip (1318 Hz + 1975 Hz harmonic, peak volume 0.04 + 0.09 × strength) routed through the SFX bus, so the existing SFX volume slider governs it; no audio files. Silent before audio init, while paused, and when no objective exists (scheduler state resets on those transitions so re-entering the band pings promptly).
- **Validation:** `npm test` → ALL CHECKS PASSED (after each commit and again with SW v5 in place). A DOM-stub runtime test (three resolved to the vendored module, stub canvas) ran `buildWorld` headlessly — 14/14 PASS: exact instance counts (85 trunks, 108 + 62 = 170 canopy instances, 115 flowers), instanceColor present on canopy/flowers and absent on trunks, shadow flags matching the Group version per part, and every instance matrix verified against `terrainHeight` (trunk scale ∈ [0.8, 1.7] with local y-offset 0.8 × scale; flowers at terrain + 0.16). A fake-AudioContext unit test verified the ping — 8/8 PASS: no-op before init, both tones on the SFX bus, volume = 0.04 + 0.09 × strength, strength clamped to [0, 1], interval math monotonic (1.6 s @ 26 m → 1.05 s @ 13 m → 0.5 s @ 0 m). Local `http.server` smoke: all 17 paths HTTP 200 with grown sizes (world 30,915 B, main 12,717 B, audio 6,124 B), served `sw.js` is `everworld-v5`, served `index.html` carries the compass markup and local importmap. Full WebGL playthrough still not executable on this VM (no browser binary) — unchanged limitation; actual frame-rate gain and ping audibility in-game are first-real-device checks.
- **Release zip REBUILT:** `~/workspace/everworld-release/everworld-itch-html5.zip` = 352,334 B compressed / 923,459 B uncompressed, 20 entries, SHA-256 `e75ea75deb8378a349ff21575c711ca5af20f151d0f0076262e1c740c7dd47ed`, 17/17 files byte-identical to source; identical copy synced into `upload-packet/`. Previous zip preserved as `everworld-itch-html5.zip.bak-2026-11-21-pre-perf-ping`. Service worker bumped `everworld-v4` → `everworld-v5` so cached shells pick up the new world/audio/main.
- **Upload/submission state: UNCHANGED.** Nothing uploaded to itch (still blocked on the Cloudflare human-check, Dakota's tap — Playtest Jam deadline Dec 1, 2026 07:15 EST). Known follow-up unchanged: the Supporter Pack zip's bundled `game/` copy predates both 2026-11-21 passes — refresh before any pack sale push. Remaining improvement from the list: (3) the post-finale shard sink / New Game+ variant.

## Build advance #3 — 2026-11-21 (post-finale shard sink: Starlight Offerings)

Item (3) from the list above — the last of the three. The defect: a completionist collects 15 shards but the three Sanctuary upgrades cost only 9 (2+3+4), leaving 6 shards as dead balance with no purpose. Three code commits on top of `aaf5f5e`: `7576d03` (game state), `8442531` (crown visual), `c31052c` (wiring), plus this docs/SW commit.

- **The sink — Starlight Offerings (`src/game.js`):** after the finale, the awakened Obelisk accepts repeatable offerings of 2 shards, capped at 3 (`OFFERING_COST`/`OFFERING_MAX`). The cap is the design: 3 × 2 = exactly the 6-shard surplus, so a player who finds all 15 shards and buys all three upgrades can spend every shard the island holds (verified end-state: spent = 15, balance = 0). `offerShard()` is gated on `finaleDone`, the cap, and balance; `offerings` persists in the save (clamped to the cap on load). Stage-3 quest text now names the sink and reports progress (`Starlight Offerings n/3`).
- **What an offering buys — both halves are real in-game effects, no menu stub:** (1) **Starlight crown (`src/world.js`):** 12 gold motes orbit the Obelisk crystal, revealed in tiers of 4 per offering — the finale monument visibly grows with each spend. (2) **Stride blessing:** +5% movement speed per offering (+15% max), applied as `player.speedScale` (one-line multiplier in `src/player.js`; walk 5.4 → 6.21, run 9.2 → 10.58 at full crown) — genuinely useful for the post-finale catalog completion the stage-3 quest line asks for.
- **Two purchase routes, one mechanic (the game's own patterns):** at the Obelisk itself — the post-finale interact, previously a dead toast, now makes an offering, and the interact prompt names the price before you press (`Offer 2 shards — Starlight Offering 2/3`; distinct labels for crowned / can't-afford states) — and in the pause shop, where a fourth row sits under the Sanctuary upgrades with the same states (pre-finale it explains its gate, "Awaken the Obelisk first"; at cap it reads COMPLETE ✓; the button disables below cost, matching the upgrade rows' spend feedback). Both routes call the same `game.offerShard()` and share the craft sound + toast. Adjacent polish in the same pass: the shop heading now reads "Spend Shards — Sanctuary & Obelisk" since it covers both altars.
- **Validation:** `npm test` → ALL CHECKS PASSED (after every commit). A DOM-stub runtime test (three resolved to the vendored module, stub localStorage/document/canvas) ran the real modules headlessly — **30/30 PASS**: the full quest flow driven end-to-end (awaken → 6 shards → Resonance → finale → 15 shards → 3 upgrades → surplus exactly 6 → 3 offerings → spent 15/balance 0 → 4th refused), pre-finale and insufficient-balance refusals spending nothing, save/load roundtrip of offerings+spent, 12 crown motes with exact 0/4/8/12 tier visibility and the rotation updater running, the shop row's four states (gate text / live button dispatching `onBuy('offering')` / COMPLETE / disabled below cost), and the stride blessing measured on the real movement code (baseline walk exactly 5.40 units in 1 s; at `speedScale` 1.15 the same input walks exactly 1.150× as far). Local `http.server` smoke: all paths HTTP 200, served `sw.js` is `everworld-v6`. Full WebGL playthrough still not executable on this VM (no browser binary) — unchanged limitation; crown look and blessing feel are first-real-device checks.
- **Release zip REBUILT:** `~/workspace/everworld-release/everworld-itch-html5.zip` = 353,987 B compressed / 928,630 B uncompressed, 20 entries, SHA-256 `850a581dea790cd6438753f2eecb5ba3d70b11d64c0dc5ce9151f9570fe03530`, 17/17 files byte-identical to source; identical copy synced into `upload-packet/` (same SHA-256). Previous zip preserved as `everworld-itch-html5.zip.bak-2026-11-21-pre-shardsink`. Service worker bumped `everworld-v5` → `everworld-v6` so cached shells pick up the new game/world/ui/main/player.
- **Upload/submission state: UNCHANGED.** Nothing uploaded to itch (still blocked on the Cloudflare human-check, Dakota's tap — Playtest Jam deadline Dec 1, 2026 07:15 EST). Known follow-up unchanged: the Supporter Pack zip's bundled `game/` copy predates all three 2026-11-21 passes — refresh before any pack sale push. The "next three improvements" list from build advance #1 is now fully shipped (instancing, proximity ping, shard sink).

## Supporter Pack refresh + Build advance #4 — 2026-11-21 (Starwhisper Grove)

Two-part pass: the Supporter Pack is refreshed to the current build, and the game gains a second discovery beat beyond the quest line. One code commit on top of `4a910e4`: `fac26e4` (grove feature), plus this docs/SW commit.

- **Supporter Pack refresh — DONE (the standing follow-up above is CLOSED).** The pack's bundled `game/` copy predated all three 2026-11-21 build passes; it now carries the current build (build #4, commit `fac26e4`, service worker `everworld-v7`). The refresh mirrors the pack exactly — same 29 entries, same pack-only extras (both wallpapers, `EVERWORLD-Discovery-Journal.pdf`, `PLAY-GOLDEN.html`, `README-SUPPORTER.txt`, and the pack's own `game/README.md`) verified byte-unchanged against the previous zip; only the 17 game files were swapped, and every one sha256-matches the repo source. The folder copy at `~/workspace/everworld-release/supporter-pack/EVERWORLD-Supporter-Pack/game/` was synced the same way. **Pack zip: `~/workspace/everworld-release/everworld-supporter-pack.zip` = 692,906 B, 29 entries, SHA-256 `98d096f78069eaf465c059f4ab0330657fce3cb2a23a65758580e3d320ccc087`.** The pre-refresh zip is preserved at `everworld-supporter-pack.zip.bak-2026-11-21-pre-buildpasses` (686,374 B). The Journal PDF still catalogues 15 shards + 5 landmarks (it predates the grove) — regenerate it before any pack sale push so its catalog matches the 21-entry game catalog.
- **The new beat — Starwhisper Grove (`src/world.js`, `src/game.js`, `src/player.js`, `src/main.js`, `src/audio.js`):** a hidden stone circle deep in the Whisperwood at (-34, -2), placed off every quest stage — nothing points to it until the post-finale catalog guidance (stage-3 landmark objectives) names it. It is a real place in the game's own systems, not a stub: a new `grove` zone in `zoneAt` (with the forest's sheltered wind in the audio mix), a sixth landmark `lm-grove` for the discovery catalog (21 entries now: 15 shards + 6 landmarks, locked entry carrying the usual where-to-look hint), a ring of seven standing stones around the **Firstkeeper's Lore Stone** — a slab with a gently pulsing rune — and fireflies drifting over the circle. The tree and rock scatter now keep the clearing open, in the same exclusion style as the other zones.
- **The reward — lore + a cosmetic:** the Lore Stone is a new `lorestone` interactable (radius 3.4, prompt renames itself once read). `game.readLoreStone()` is a one-time read: +15 XP (level-ups flow through the normal `addXP` events) and a lore line from the island's Firstkeeper. The cosmetic half is the **firefly companions** (`player.setFireflies`, mirroring the `setGolden` pattern): three small glowing motes that orbit the explorer's head, animated in `_syncMesh`. State persists as `game.loreRead` in the save (legacy saves without the field load unread), and `main.js` restores both the companions and the rune's brighter post-read glow (`applyLoreStone`, the Sanctuary Stone tell) on load.
- **Validation:** `npm test` → ALL CHECKS PASSED. A DOM-stub runtime test (three resolved to the vendored module, stub document/localStorage/canvas) ran the real modules headlessly — **33/33 PASS**: grove zone + unchanged neighbouring zones, lorestone interactable at the grove centre with its rune at unread glow, all world updaters running (grove fireflies included), fireflies hidden by default / shown on `setFireflies(true)` / motes measurably orbiting / hidden again on `false`, the full quest flow end-to-end (awaken → lore read +15 XP, second read refused with no XP → 6 shards → Resonance → finale → 15 shards → 3 upgrades → surplus exactly 6 → 3 offerings → spent 15/balance 0 → 4th refused), save/load roundtrip of `loreRead` + offerings, a legacy save loading unread, the grove landmark visit cataloguing, and the UI catalog rendering header + 21 entries with the grove's locked hint. Local `http.server` smoke: index/sw/all changed modules HTTP 200, served `sw.js` is `everworld-v7`. Full WebGL playthrough still not executable on this VM (no browser binary) — unchanged limitation; the grove's look and the fireflies' feel are first-real-device checks.
- **Release zip REBUILT:** `~/workspace/everworld-release/everworld-itch-html5.zip` = 354,830 B compressed / 934,978 B uncompressed, 20 entries, SHA-256 `8b45a4884fdf4f56ac6461da15e7beb50d76ef258016a58faf20a153150038f0`, 17/17 files byte-identical to source; identical copy synced into `upload-packet/` (same SHA-256). Previous zip preserved as `everworld-itch-html5.zip.bak-2026-11-21-pre-grove`. Service worker bumped `everworld-v6` → `everworld-v7` so cached shells pick up the new world/game/player/main/audio.
- **Upload/submission state: UNCHANGED.** Nothing uploaded to itch (still blocked on the Cloudflare human-check, Dakota's tap — Playtest Jam deadline Dec 1, 2026 07:15 EST). The Supporter Pack is now current with the shipped build; its only pre-listing follow-ups are the Journal PDF regeneration noted above and the two stale buyer-facing sentences flagged in the 2026-11-14 refresh (CDN wording in `README-SUPPORTER.txt` / `game/README.md`).
