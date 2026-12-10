# REVENUE — EVERWORLD earliest-dollar path

Research date: 2026-10-21. Rule: a sale is not revenue, and revenue is not money
received, until a payout is confirmed. No accounts were created and nothing was
submitted during this research.

## Recommended first channel: itch.io (free release, pay-what-you-want)

| Fact | Status | Source |
|---|---|---|
| Account + publishing cost $0 up front; no approval queue/votes needed to publish | **VERIFIED** | itch.io "About" docs (fetched 2026-10-21): "It's never necessary to get votes, likes, or follows to get your content approved" |
| Pricing model is pay-what-you-want above a seller-set minimum; minimum may be $0 (free, fans may tip) | **VERIFIED** | itch.io "About" docs, fetched 2026-10-21 |
| Open revenue sharing: seller chooses itch.io's cut, 0%–100%; **default 10%** | **VERIFIED** (model, from itch.io's own docs; the 10% default figure corroborated by Wikipedia + two 2026 guides) | itch.io "About" docs; en.wikipedia.org/wiki/itchio |
| HTML5 (browser) games are uploaded as a zip and run in-browser on the game page | **VERIFIED** | 2026 launch guide + portal guide, both describing itch.io HTML5 docs |
| Important nuance: browser/HTML5 projects monetize via **donations/tips**; to *charge for access*, the project kind must be set to Downloadable | **VERIFIED (secondary)** | portalready.world itch.io portal guide, citing itch.io HTML5 docs — re-check in the upload UI at publish time |
| Payment processing ≈ **2.9% + $0.30** per transaction on top of itch.io's cut | **VERIFIED (secondary)** | Two independent guides citing itch.io payments docs |
| Two payout modes: **Direct** (each payment straight to your own PayPal/Stripe — no itch.io threshold) vs **Collected by itch.io** (itch.io is merchant of record; you request payouts) | **VERIFIED (secondary)** | 2026 launch guide + portal guide, citing itch.io payments docs |
| Collected mode: funds available **7 days** after purchase; **minimum payout $5.00 USD**; payout review ≥7 days (typically 10–14); paid via PayPal or Payoneer | **VERIFIED (secondary)** | portalready.world, citing itch.io payments docs — the primary payments page itself was not fetched tonight (direct egress down); re-verify before first payout request |
| Collected mode carries a **one-time $3 tax identity verification fee** | **VERIFIED (secondary)** | 2026 launch guide, citing itch.io payments docs |
| A **tax interview** (identity/tax forms) is required before collected payouts are released | **VERIFIED (secondary)** | portal guide, citing itch.io payments docs. This is a Dakota-at-a-system-surface step when the first payout is requested — nothing to file before there are earnings |

## Supporter pack — how it would work

- The free HTML5 build stays the funnel. A **Supporter Pack** is sold as a separate
  downloadable project (or paid reward on the same page): e.g., the desktop-download
  build, a hi-res art/wallpaper set, the synthesized soundtrack as audio files, and
  a "Supporter" golden skin unlocked in-game. Deliver exactly what is promised.
- Suggested price: **$4.99** PWYW floor (UNVERIFIED pricing judgment — a starting
  point, not data). At the itch.io default 10% + ~2.9%/$0.30 processing, a $4.99
  sale nets roughly **$4.05** before any taxes (arithmetic from the verified fee
  figures above).
- Earnings reality check (VERIFIED, secondary): a 2026 itch.io revenue analysis
  cited in the monetization guide found ~80% of paid games earn $0–$50/month and
  most games earn under $100 in their lifetime. Plan for the first dollar, not a salary.

## Later channels (notes only — not started)

- **GitHub Pages** (this repo's planned deploy) = free hosting for the web build, no monetization.
- **Apple App Store** — see `APP-STORE.md` ($99/yr gate; fund only from game revenue or explicit approval).
- **Xbox** — native store is a later phase (developer program/certification); the web build already plays in the Xbox One Edge browser.
- **Ad portals (Poki/CrazyGames etc.)** — revenue-share on plays; curated/invite elements; revisit only after the game has real traffic. Figures seen tonight (Poki 50%, CrazyGames €100 minimum) are **UNVERIFIED** for our purposes until read in their own docs.

## Next revenue actions (in order)

1. Deploy the web build (GitHub Pages) — pending network window (see STATUS.md).
2. Create the itch.io account under the operation identity and publish the free
   HTML5 build (donations on). *(Account creation not done tonight — research only, per brief.)*
3. After real plays/feedback, ship the downloadable Supporter Pack at $4.99.
4. Bank any proceeds per Dakota's payout rails; only a confirmed payout counts,
   and only confirmed game revenue may fund the $99 Apple fee.

## Shipped revenue surface (2026-12-10)

The itch.io page above went live Oct 25, 2026 (https://midnightmichigan.itch.io/everworld,
free with pay-what-you-want donations, Collected payouts — see STATUS.md), and the
GitHub Pages build is live at https://midnightmichigan.github.io/everworld/. As of
2026-12-10 the web build itself carries the funnel: "Support EVERWORLD on itch.io"
links on the title screen, pause panel, and finale overlay, plus progress-aware
share mechanics (native share sheet, X, Facebook, Reddit, copy-link) and OG/Twitter
share-card meta. Remaining blockers for actual cash: traffic to the game, and the
itch.io tax interview before any collected payout can be released (only needed once
earnings exist). A Supporter Pack listing still needs the itch.io login.

---
*Expenses so far: $0. Revenue so far: $0. Nothing promised, nothing counted early.*
