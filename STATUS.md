# EVERWORLD — STATUS (single source of truth)

Updated: 2026-10-21 ~00:10 EDT · Build phase: MVP prototype v1 · Expenses: **$0**

## Playable location

- **Local:** `~/workspace/everworld/` — serve with `python3 -m http.server 8901` and open `http://localhost:8901/`
- **Live URL:** NONE yet — deploy pending a working network window (see Deploy).

## Technical discovery (Step 1)

- Node **v24.20.0**, npm **10.9.4**, git 2.43.0 — VERIFIED by direct run.
- `npm install three`: **FAILED** — egress outage; npm produced no `node_modules` in 120s.
- Direct CDN fetch of `three.module.min.js` (jsDelivr, 50s patient timeout): **FAILED** — 0 bytes; egress hard-dead at build time. No local Three.js copy exists anywhere on this machine (filesystem scan: none).
- **Decision:** importmap pins `three@0.160.0` on jsDelivr CDN. The service worker runtime-caches the pinned module on first load, so after one online load the game plays fully offline. Vendoring later = download the one file to `vendor/` and change one importmap line.

## What is implemented (all files present, syntax-verified)

- **World** (`src/world.js`): compact island from an analytic heightfield (mesh + physics share one function) — spawn meadow, Whisperwood forest (~85 procedural trees), Mistfall Cascade waterfall (animated streak texture + foam particles + plunge pool), Hollow Cave (rock shell, glowing crystals, 2 shards inside), Sunken Ruins (broken columns + lintel), Obelisk Terrace (stepped platform, standing stones, rotating crystal, finale light beam), shoreline/sea, clouds, flowers. Vertex-colored terrain with a procedural canvas ground texture.
- **Player** (`src/player.js`): procedural explorer character with walk-cycle limb swing; third-person orbit camera (smoothed); gravity/jump; terrain-following; island bounds.
- **Input** (`src/input.js`): WASD/arrows + mouse-drag camera + Space/E/Esc; touch virtual joystick + JUMP/USE buttons + right-side camera drag; **Gamepad API** — left stick move, right stick camera, A jump, X/B interact, Menu pause (Xbox controller in Edge on Xbox One).
- **Loop & quests** (`src/game.js`): explore → awaken Sanctuary Stone (quest 1) → collect shards (quest 2, 6 needed of 12) → XP → Level 2 "Resonance" unlock → activate Obelisk (quest 3) → finale (beam, crystal ignites, audio swell, overlay: "the wider universe awaits"). Landmarks also catalogue for +5 XP.
- **Systems:** inventory = shard balance; discovery catalog UI (12 shards + 4 landmarks with found/locked states); XP/levels; Sanctuary upgrades bought with shards (Lantern Posts 2, Crystal Garden 3, Golden Arch 4 — all visibly change the sanctuary); **localStorage save/load** (auto-save 6s + on pause/exit/unload; Continue on title; wipe in pause menu).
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
