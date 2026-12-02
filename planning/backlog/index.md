---
type: index
tags: [planning, backlog]
status: active
---
# Backlog — Shuddhi-Moolam

Points-based OKF tickets. The **Architect** owns this file; **Developers** pull
the top unblocked ticket, build it via TDD, then hand off to the **Reviewer**.
Shipped tickets move to `planning/archive/`. Story points use a Fibonacci-ish
scale (1, 2, 3, 5, 8); keep any single execution batch ≤ 5 points.

## Open

| ID | Title | Points | Depends on |
|---|---|---|---|
| — | _No open tickets — backlog clear._ | — | — |

New tweaks/features get the next free id (SM-40+). Add a row here and a ticket
file, then implement dev → staging → main.

## Shipped (in production)

Everything below is live and archived in `planning/archive/` — see there for
the full ticket + implementation notes. Do **not** re-plan these.

- **Pipeline** SM-01…SM-11: Drive watch → webhook → PDF retrieval → Gemini
  extraction → year-tab routing → append; run telemetry; deploy CI; docs.
- **Dashboard** SM-12…SM-14, SM-25: app shell + auth, live file monitor,
  metrics & reprocess actions, monitor display fixes.
- **Reporting & UX** SM-18…SM-24, SM-26, SM-27: Price Review, alerts +
  quarterly report, historical/seasonal, spreads, sheet-sort, responsive UI,
  latency/cost telemetry, cost-impact, chat-cost tracking. (SM-16 superseded
  by SM-18; SM-17 schema.)
- **Extraction revamp** SM-28, SM-29: 31-component tiered registry +
  re-extraction; cost-optimized extraction (thinking cap, File API, large PDF).
- **Personalization & Guidance** SM-30…SM-33, SM-35: per-user Firestore
  preferences, guidance cards & charts, formula-based cost estimator,
  substitution savings, read-only share token (SM-36/37/38 merged).
- **Multi-tenancy & Security** SM-39…SM-42, SM-44: multi-tenant company data
  model, per-company material cost tracking, invite-based read-only sharing
  (Resend), licensing/plan entitlements gating, env-partitioned `companies`
  collections (`companies_dev` / `companies_staging` / `companies`).
- **Tonne → kg storage migration** SM-43: pipeline `toKgRecord` normalizes
  `Rs/tonne` fields to ₹/kg before Firestore & Sheet writes; dashboard
  `toCanonicalPriceRecord` removed.
- **Cost Impact & Spreads UI** SM-44…SM-53: cost impact report, spread charts,
  range controls, guidance integration, dynamic baseline dates, and
  tab-routing polish.
- **Persistent View State** SM-50: report UI controls persist in Firestore
  (`viewState[contextId][report]`) so each workspace/company keeps its own, with
  a per-context in-memory cache for race-free instant restore on switch.
- **Extraction accuracy** SM-54…SM-56, SM-58, SM-59: exact Rs/tonne figures (no
  rounding) + **temperature 0** (deterministic reads — the root fix), date-based
  two-column selection, consensus (best-of-3), configurable model, admin probe
  (A/B), history-based outlier alerts + Monitor ⚠ badge, and sortable Monitor
  columns. Text PDFs now extract deterministically + correctly; 16 MB scanned
  copies stay unreliable (feed normal-size files). See ADR-006. Also: reprocess
  now deploys (FUNCS fix) + works on appended runs + bulk-select; run-detail
  crash fixed. Consensus defaulted to 1 pass (temp 0 makes it deterministic).
- **Sheet decimal fix + manual entry** SM-57: root-caused the master Sheet
  losing tonne→kg decimals to `sortTabByDateDesc` round-tripping through
  FORMATTED_VALUE (not the model — see ADR-006 update); sort now reads
  UNFORMATTED, plus a one-time `backfillSheetFromHistory` to repair history
  from Firestore. Manual price entry ("break glass") + data-editor role
  (mvsaikishore): data-editor-gated `manualUpsert` writes both stores with a
  sticky `source:'manual'` guard in `process.ts` (auto won't overwrite; flags
  disagreements), Settings ▸ Manual entry UI, Monitor ✎ badge. Also: Manual
  entry lists existing overrides (click a row to edit).
- **Global Company·Product selector** SM-60: one header control (Company —
  My workspace / own / shared → Product) drives every report through
  `ViewContext` (`scopeKeys` + `productWeights`). Material-driven Cost Impact
  (weights read-only from the product's BOM; Custom when "All products");
  Price Review / Seasonal / Spreads auto-filter via `scopeKeys`; Guidance
  reads it as a **multi-select** (the header control is single-select
  elsewhere, multi on Guidance) and its own in-page pickers were removed.
  Subsumed an interim per-page Cost-Impact picker. Guidance baseline also
  changed 6-mo → 1-quarter. NOTE: the commits for this were mislabeled
  SM-58/59 (a numbering slip — the real SM-58/59 are the extraction
  consensus / sortable-columns items above); code comments relabelled to
  SM-60 on 2026-09-16.
- **Blended cost = cost of 1 kg of product** SM-61: blended cost changed from
  the mass-weighted average price Σ(g×p)÷Σg to Σ(g×p)÷1000, so grams added
  for melting loss raise the cost (Grey Cast Iron, 1,067.5 g: Jul 2026
  56.3 → 60.1). Shared `costPerKg` in materials.ts drives the Companies
  editor, Guidance chart + quarter baseline; substitution savings use the
  same ÷1000 basis; a commodity unpriced in a period is charged at the
  priced average, not as free. Aligns with Cost Impact's grams÷1000 weights.
  Also: Guidance baseline is Q-to-date vs prior calendar quarter; upsert
  matches unpadded date cells (stops duplicate sheet rows).
- **Pipeline outcome email notifications** SM-62: automated success + failure
  email notifications via Resend (reusing SM-41 infra, `RESEND_API_KEY`) sent to
  deduplicated Drive uploader + founders (crnarendran@gmail.com,
  mvsaikishore@gmail.com). Success email includes issue date, target tab,
  action (APPEND, UPDATE, MANUAL_OVERRIDE_KEPT), duration/cost, outliers &
  manual override diffs warnings, HTML summary table of all 16 core commodities
  (₹/kg), and direct links to Price Review, Monitor, Master Sheet. Failure email
  includes failing stage, error reason, timestamp, and direct link to Monitor
  Reprocess. Telemetry records notification outcome on `pipeline_runs/{fileId}`.
- **Google Analytics 4 & Feature Intelligence** SM-63: GA4 initialized via
  Firebase Web SDK across all environments with per-environment measurement IDs;
  virtual `page_view` tracking with consecutive duplicate suppression and
  document title synchronization on hash-based SPA routes; user plan, role,
  and workspace identification; dropdown and feature interaction instrumentation
  across company/product context, report controls, AI chat, PDF export, and settings.
- **Outcome email: price trend & change vs previous issue** SM-64: added Trend
  (▲ Up / ▼ Down / ▬ Flat / —) and Change vs prev (signed ₹/kg delta + %)
  columns to the Core Commodity Prices table in the outcome email; pure
  `computePriceChange` helper with |Δ|<0.005 flat threshold and zero-guard;
  strictly-earlier historical issue query (< docId) with graceful null fallback
  on first issue or query error; context subtitle indicating previous issue date
  or "No previous issue found"; wired across normal and manualOverrideKept paths.
- **Functions runtime upgrade off decommissioned Node.js 20** SM-65: upgraded
  Cloud Functions runtime and CI workflows to Node.js 22 (`nodejs22`) across
  `functions/package.json` (`engines.node: "22"`, `@types/node: "^22.0.0"`),
  `deploy.yml`, `sync-docs.yml`, and `copy-historical.yml`; verified full test
  suite compatibility; confirmed live staging/main functions are ACTIVE.
- **Environment isolation** SM-15: single-project env-suffixed isolation
  (`sai-shuddhi-moolam` `_dev` / `_staging` / prod Drive folders, Sheets,
  Firestore collections, Cloud Functions, and `dashboard/.env.*`) shipped;
  multi-project Firebase split declined 2026-11-28.
- **Guidance Scenario / What-If Simulator** SM-67: pure scenario engine
  (`scenario.ts`) + collapsible `WhatIfSimulator` panel on `GuidancePage` for
  ephemeral BOM gram tweaks and commodity price moves (`%`), showing blended
  cost delta, per-commodity breakdown, and recalculated swap suggestions.
- **Cloud Build fallback CI & provider-neutral wrappers** SM-68: extracted
  `deploy` and `sync-docs` logic into `scripts/ci/run.mjs` (ADC on Cloud
  Build, `try...finally` temp-key cleanup, fail-closed `APP_ENV` rewrite,
  native `fetch()` portal dispatch); wrapped `deploy.yml` and `sync-docs.yml`
  with `if: vars.CI_PROVIDER != 'cloudbuild'`; added `cloudbuild.yaml`,
  `infra/cloudbuild/triggers.yaml` (4 disabled triggers), `create-triggers.mjs`,
  and `ciWrappers.test.ts` parity tests.
- **Guidance 3-Month Forecasting with Confidence Bands** SM-69: damped Holt
  linear trend (`forecast.ts`) with rolling-origin backtest MAE/MAPE, 80%
  `sqrt(h)` confidence intervals, single-material `GuidancePage` chart band
  overlay, and monthly card summary.
- **Weekly scheduled guidance buy-window alerts** SM-70 *(completes
  `SM-34`)*: per-user opt-in + validated email + dip threshold
  (`userSettings` / `SettingsPage`), Monday cron `guidanceAlert${suffix}`
  verifying premium entitlement, SM-61 quarterly & next-month seasonal buy
  signals, and strict non-prod email pinning to `crnarendran@gmail.com`.
- **Mobile drawer & MultiSelect alignment** SM-71: viewport-safe
  `multiSelectLayoutClasses` (`align`, `fullWidth`, `mobileFullWidth`) fixing
  left-edge popover clipping in the mobile drawer (`ContextSwitcher`) and
  report toolbars (`SeasonalPage`, `SpreadsPage`), `FileMonitor` mobile filter
  popover (`left-0 sm:right-0`) + wrapping search bar, and `GuidancePage`
  mobile KPI spacing.
- **Self-contained unit tests & `verify:local`** SM-72: mocked `../firebase` in
  `dashboard/src/lib/analytics.test.ts` so `vitest` passes with zero `.env`
  files, and added root `"verify:local"` (`npm --prefix functions test &&
  npm --prefix dashboard test`) failing non-zero if either suite fails.
- **§20 Web UI Standard compliance** SM-73: unified 10-route `navigation.ts`
  registry with tooltips & role/plan gating, `Layout.tsx` fixed `lg:` sidebar +
  compact `h-14` top bar + `Escape`/scroll-locked mobile drawer + `SM-71`
  `ContextSwitcher` (retiring `SubTabs` & `SettingsSection`), `usePlan.ts`
  cold-load entitlement race fix, `title`/`aria-label`/`aria-pressed` a11y pass,
  collapsible `SettingsPage` per-report exclusions, and `min-h-dvh`/`100dvh`
  migration across the dashboard (`466cc13`).

**Backfill (SM-15 historical):** handled by regular manual ingestion — see
`planning/archive/SM-15-historical-backfill.md`.
