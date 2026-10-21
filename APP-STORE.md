# APP STORE PATH — EVERWORLD

Goal (Dakota, 2026-10-21): EVERWORLD on the Apple App Store too. This file records
the honest route, the blockers, and what to prepare. Facts are marked
VERIFIED (with source) or UNVERIFIED (from general knowledge — re-check before acting).

## The interim $0 route (BUILT NOW)

EVERWORLD in this repo is a full PWA:

- `manifest.webmanifest` — name EVERWORLD, fullscreen display, theme/background `#0a1420`, icons 192/512 + maskable.
- `icons/` — procedurally generated PNGs (192, 512, 512-maskable, 180 Apple touch icon).
- `sw.js` — service worker: precaches the app shell; runtime-caches the pinned Three.js CDN module. After the first online load, the game plays fully offline.
- iOS meta tags in `index.html` (`apple-mobile-web-app-capable`, status bar, `apple-touch-icon`).

**On Dakota's iPhone:** open the game URL in Safari → Share → **Add to Home Screen**.
Result: an EVERWORLD icon on the home screen, launches full-screen with no browser
chrome, works offline after first load. No Apple account, no fee, no review wait.
VERIFIED as a platform capability: Apple documents Add to Home Screen / web app
behavior for Safari on iOS (UNVERIFIED tonight — egress was down during the build;
re-check against current Apple docs before quoting externally).

Limitations vs. a native listing: not discoverable in the App Store, no in-app
purchases through Apple, no push notifications (limited on iOS web apps), storage
can be evicted by iOS if unused for a long period.

## The native route (LATER PHASE — do not start until unblocked)

1. **Wrap, don't rewrite.** The codebase is kept Capacitor-compatible (all asset
   paths relative, no server dependencies, state in localStorage, `capacitor.config.json`
   stub present). Steps when the time comes:
   `npm i @capacitor/core @capacitor/cli` → `npx cap init` → `npx cap add ios` →
   sync → build. The game code itself should need no changes.
2. **Build without a Mac.** Options (all UNVERIFIED tonight — pricing/terms change):
   - Capacitor's Ionic Appflow cloud builds (paid tiers exist).
   - GitHub Actions `macos` runners + Fastlane to compile/sign/upload (common $0–low-cost CI route).
   - Codemagic / similar cloud iOS builders (free tiers have existed).
   A real Xcode/macOS environment is required *somewhere* in the chain — that is an
   Apple platform constraint, not a choice.
3. **App Store Connect submission:** create the app record, upload the build,
   complete metadata (screenshots, description, privacy questionnaire, age rating),
   submit for App Review, respond to any rejections, release.

## The blocker

- **Apple Developer Program: $99/year.** VERIFIED as the long-standing published
  price (developer.apple.com/programs — re-verify at purchase time; UNVERIFIED
  tonight due to the egress outage). This is a *recurring yearly* fee.
- Against Dakota's rules this fee is the gate: it exceeds his **$10 all-time
  ceiling**, so it can only be funded (a) from EVERWORLD's own earned revenue
  (his reinvestment rule: money Muse earns may be spent), or (b) by his explicit
  per-item spend approval. Never from his pocket unprompted, never pre-paid in hope.
- Enrollment also requires an Apple ID with two-factor authentication and, at
  payout/tax time, legal-name and banking/tax details for the *account holder*.
  The developer account should be **Dakota's own** (he is the seller of record) —
  that step will need him at a system surface (Apple ID sign-in / 2FA), the same
  class of surface as a Secure Vault password set.

## What will be needed when it unblocks

1. $99 available from game revenue (or his explicit approval).
2. Dakota's Apple ID signed in at the enrollment surface (his tap, ~10 minutes).
3. A cloud-build route chosen and tested (GitHub Actions + Fastlane is the
   current best $0 candidate — UNVERIFIED).
4. Store metadata pack: screenshots from the real game, description, support URL,
   privacy policy page (the game collects nothing and works offline — the policy
   can honestly say so), age-rating answers.
5. Monetization decision for the native build: free + supporter IAP vs. paid.
   Apple takes a commission on IAP (standard 30%, Small Business Program 15% —
   UNVERIFIED tonight; re-check current terms).

## Xbox note (same pattern)

The game already plays in the Xbox One Edge browser with controller support
(Gamepad API). A native Xbox Store release is a separate later phase via
Microsoft's developer programs (fees/certification) — never promised, same
funding rule as Apple.

---
*Status: PWA layer built and locally verified 2026-10-21. Native phase: NOT started, blocked as above.*
