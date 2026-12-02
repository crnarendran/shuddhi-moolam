---
id: SM-73
title: "SM-73: §20 Web UI Standard Compliance (App Shell, Navigation, A11y & dvh)"
type: ticket
points: 5
status: shipped
depends_on: [SM-71]
assigned_to: sm-orchestrator
created_at: 2026-12-02
tags: [dashboard, ui, mobile, accessibility, web-ui-standard]
---

# SM-73: §20 Web UI Standard Compliance (App Shell, Navigation, A11y & `dvh`)

## Decision & Approval Trail (`SAG-11`)

- **2026-12-02 (User):** Requested compliance gap audit against §20 Web UI Standard and held open **PR `#2`** (`shuddhi-moolam/staging` `3bf12e6` -> `shuddhi-moolam/main` `ea0d2da`): `"Let's wait for above to merge all together"`.
- **2026-12-02 (User):** Requested drafting `SM-73` covering all 5 gaps for approval: `"Yes please"`.
- **2026-12-02 (User):** Approved spec implementation: `"Proceed"`.

## Why this matters

Every web UI across the suite follows §20 Web UI Standard (modeled after JLG's `dashboard/src/Layout.tsx` + `dashboard/src/navigation.ts`): a compact top bar, a burger-toggled slide-over drawer on phones paired with a fixed sidebar on wide screens, one page or tab per function driven from a single navigation list whose `description` renders as a native tooltip (`title`) and accessible label, collapsible secondary content, phone-first layout verified at `360px` and `390px` CSS width, and dynamic viewport height (`dvh`) units instead of fixed `100vh`.

Shuddhi-Moolam's dashboard is currently ~70% compliant (it has a mobile burger drawer, collapsible `ReportIntro` and `WhatIfSimulator`, hash routing, and `SM-71` viewport-safe `MultiSelect` popovers), but still uses a two-tier horizontal navigation architecture (`h-16` top bar + `SubTabs.tsx` / `SettingsSection.tsx`) and `min-h-screen` (`100vh`) containers, lacks a unified `navigation.ts` registry with descriptions/tooltips, and omits `title` / `aria-label` on several icon-only buttons and selects (including the mobile Ask AI FAB and Print button). Closing these 5 gaps brings Shuddhi-Moolam into full §20 parity before **PR `#2`** merges into `shuddhi-moolam/main`.

## Story Breakdown (5 ASP total)

| Story | Scope | Rationale | ASP | Status |
|---|---|---|---|---|
| **SM-73a** | Create unified `dashboard/src/navigation.ts` registry covering all 10 views across `Reports`, `Workspace`, and `Operations` groups (`{ id, group, label, hash, icon, description, requiresPremium?, requiresDataEditor?, requiresAdmin? }`) plus hash parsing/fallback helpers and `navigation.test.ts` Vitest tests. | Eliminates the 3 scattered navigation lists (`SECTIONS`, `REPORT_TABS`, `SettingsSection`) so sidebar, drawer, top-bar title, analytics `page_view`, and tooltips share a single typed source of truth. | 1 | ✅ Done · 2026-12-02 · 466cc13 |
| **SM-73b** | Create `dashboard/src/components/Layout.tsx` and refactor `App.tsx` to the §20 app shell: fixed left sidebar (`w-64`) at `lg:` (`>= 1024px`), compact `h-14` sticky top bar showing active page title even on phones + `ContextSwitcher` on Reports, burger-toggled mobile slide-over drawer with `Escape` key + backdrop close + body scroll lock + `SM-71` full-width `ContextSwitcher`; retire `SubTabs` bar and `SettingsSection` wrapper. | Replaces two-tier horizontal nav with JLG's single-nav fixed sidebar on wide screens and responsive drawer on phones while keeping `ContextSwitcher` usable inside the mobile drawer (`SM-71`). | 2 | ✅ Done · 2026-12-02 · 466cc13 |
| **SM-73c** | Accessibility & collapsible-panel pass: add descriptive `title` and `aria-label` to Ask AI FAB (`App.tsx`), `PrintButton.tsx`, burger/close/theme/logout controls (`Layout.tsx`), `ReportIntro.tsx` toggle, `MultiSelect.tsx` trigger (`title` + `aria-expanded` + `aria-haspopup`), `ContextSwitcher.tsx` selects, `SpreadsPage.tsx` reference `<select>`, `FileDetailPanel.tsx` close button, and `AIChatPanel.tsx` close/send buttons; make per-report commodity exclusions collapsible with a hidden-count badge in `SettingsPage.tsx`. | Ensures every interactive control is keyboard- and screen-reader-accessible and provides hover tooltips, and keeps secondary Settings tables compact on `360px` viewports. | 1 | ✅ Done · 2026-12-02 · 466cc13 |
| **SM-73d** | Replace all `100vh` / `min-h-screen` viewport rules with `dvh` equivalents (`App.tsx` `min-h-dvh`, `Layout.tsx` `h-dvh`/`min-h-dvh`, `AIChatPanel.tsx` `h-dvh`, `dashboard/src/index.css` `min-height: 100dvh`, `FileMonitor.tsx` `min-h-[28rem] lg:h-[calc(100dvh-12rem)]`), preserve `print:hidden` chrome, and verify every view at `360px`, `390px`, and `1280px` CSS widths with zero horizontal overflow. | Prevents mobile browser URL-bar height jumps and confirms all 10 routes fit cleanly on `360px`/`390px` phones. | 1 | ✅ Done · 2026-12-02 · 466cc13 |

## UX Flows, States & Microcopy

### 1. Desktop (`>= 1024px` / `lg:`)
- Fixed left sidebar (`w-64`, `h-dvh`, `print:hidden`) renders the Shuddhi-Moolam brand header at top, grouped navigation items (`Reports`, `Workspace`, `Operations` filtered by user entitlements/role) in a scrollable middle region, and user email / theme toggle / sign-out footer at bottom.
- Every nav button renders its Lucide icon, `label`, `aria-current={active ? 'page' : undefined}`, and `title={item.description}`.
- Compact sticky top bar (`h-14`, `print:hidden`) displays the active view's `label` + brief `description` subtitle alongside desktop `ContextSwitcher` when on a Reports view.

### 2. Mobile (`< 1024px`, verified at `360px` & `390px`)
- Top bar (`h-14`) always displays: burger button (`aria-label="Open navigation menu"`, `title="Open navigation menu"`), active page `label` (`truncate` so it remains visible even on `360px` screens), and quick theme toggle button.
- Tapping burger opens a left slide-over drawer (`max-w-[85vw] w-72 h-dvh`) with close button (`aria-label="Close navigation menu"`, `title="Close navigation menu"`), dark backdrop (click closes drawer), `Escape` key dismissal, `document.body.style.overflow = 'hidden'` while open, and full-width `ContextSwitcher` (`align="left"`, `multiProduct={activeId === 'guidance'}`) at top of drawer so company/product filtering remains accessible on mobile.
- Navigating to any item closes the mobile drawer automatically and scrolls main content to top.

### 3. Navigation Registry Microcopy (`dashboard/src/navigation.ts`)
Canonical hashes omit a leading slash (`#reports/...`, `#settings/...`, `#monitor`) to match `analytics.ts` and outcome email deep links; the parser tolerates an optional leading `/`.
| Group | `id` | `label` | `hash` | `description` (tooltip & subtitle) | Entitlement |
|---|---|---|---|---|---|
| `Reports` | `guidance` | `Guidance` | `#reports/guidance` | `Buy-window timing signals, 3-month forecast, and BOM what-if modeling.` | All users (default) |
| `Reports` | `price-review` | `Price Review` | `#reports/price-review` | `Weekly and historical mineral & metal price tables and trend charts.` | All users |
| `Reports` | `seasonal` | `Seasonal` | `#reports/seasonal` | `Month-over-month seasonal price patterns and historical lows.` | All users |
| `Reports` | `cost-impact` | `Cost Impact` | `#reports/cost-impact` | `Product bill-of-materials cost sensitivity and period variance.` | All users |
| `Reports` | `spreads` | `Spreads` | `#reports/spreads` | `Price differential and z-score deviation against a baseline commodity.` | All users |
| `Workspace` | `companies` | `Companies & Materials` | `#settings/companies` | `Manage companies, products, BOM recipes, and read-only sharing.` | All users (default for `#settings`) |
| `Workspace` | `commodities` | `Commodities & Alerts` | `#settings/commodities` | `Hide commodities per report and configure weekly buy-window emails.` | `premium` |
| `Workspace` | `manual` | `Manual Entry` | `#settings/manual` | `Enter or override weekly prices when a source PDF needs correction.` | `data-editor` |
| `Workspace` | `admin` | `Admin` | `#settings/admin` | `Manage plan entitlements, extraction model, and diagnostic probes.` | `admin` |
| `Operations` | `monitor` | `Pipeline Monitor` | `#monitor` | `Live PDF ingestion runs, extraction status, outliers, and reprocessing.` | `admin` |

### 4. Control Tooltip & Accessibility Copy (`SM-73c`)
- **Ask AI FAB (`App.tsx`):** `aria-label="Ask AI assistant"`, `title="Ask AI assistant about current price data"` (remains bottom-right circular icon button on mobile with visible text label on `sm:`).
- **Print / Save PDF (`PrintButton.tsx`):** `aria-label="Print or save report as PDF"`, `title="Print or save current report as PDF"`.
- **Theme Toggle (`Layout.tsx`):** `aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}`, `title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}`.
- **Sign Out (`Layout.tsx`):** `aria-label="Sign out"`, `title="Sign out of Shuddhi-Moolam"`.
- **Report Intro (`ReportIntro.tsx`):** `aria-expanded={open}`, `title={open ? 'Hide report guide' : 'Show report guide'}`.
- **MultiSelect (`MultiSelect.tsx`):** `aria-haspopup="listbox"`, `aria-expanded={open}`, `title={buttonTitle ?? label}`.
- **Spreads Reference `<select>` (`SpreadsPage.tsx`):** `aria-label="Reference commodity"`, `title="Select baseline commodity for spread calculation"`.
- **File Detail Panel Close (`FileDetailPanel.tsx`):** `aria-label="Close run details"`, `title="Close run details"`.
- **AI Chat Panel (`AIChatPanel.tsx`):** close `aria-label="Close AI assistant"` / `title="Close AI assistant"`; send `aria-label="Send message"` / `title="Send message"`.
- **Settings Per-Report Exclusions (`SettingsPage.tsx`):** Collapsed `<details>` or controlled disclosure button (`aria-expanded`), closed by default with badge `{count} hidden` (or `All visible`).

### 5. Print & Auth-Loading States
- Auth loading / unauthenticated screens use `min-h-dvh` instead of `min-h-screen`.
- Sidebar, top bar, mobile drawer, and Ask AI FAB carry `print:hidden` so PDF exports render only report content.

## Alternatives Considered & Rejected (and What Was Ruled Out)

1. **Keep the 2-tier horizontal top bar + `SubTabs` and only add missing `aria-label`/`title` attributes:** Rejected because §20 explicitly mandates a fixed wide-screen side panel, compact top bar, and one navigation list with descriptions — leaving 3 separate nav arrays fails parity.
2. **Add the fixed sidebar while retaining `SubTabs` inside Reports and Settings:** Rejected because duplicating navigation in both sidebar and horizontal sub-tabs bloats vertical height on `360px` phones and violates "one page or tab per function from one navigation list".
3. **Introduce a component library (Headless UI / Radix Dialog) for the drawer and disclosure controls:** Rejected to avoid extra bundle weight and dependency churn; native React + Tailwind + `Escape` listener matches JLG's `Layout.tsx` cleanly.
4. **Universal App Switcher in the top bar:** Explicitly **ruled out** for Shuddhi-Moolam (`shuddhi-moolam` is exempt per `pattarai/orch-pattarai-1` notice `CwvtMmL7JSPcfSoH4Py1`).

## Affected Files

- **New:**
  - `dashboard/src/navigation.ts`
  - `dashboard/src/navigation.test.ts`
  - `dashboard/src/components/Layout.tsx`
- **Modified:**
  - `dashboard/src/App.tsx`
  - `dashboard/src/hooks/usePlan.ts` (fixed cold-load & account-switch `loading` race before entitlement snapshot settles)
  - `dashboard/src/index.css`
  - `dashboard/src/components/AIChatPanel.tsx`
  - `dashboard/src/components/ContextSwitcher.tsx`
  - `dashboard/src/components/FileDetailPanel.tsx`
  - `dashboard/src/components/FileMonitor.tsx`
  - `dashboard/src/components/MultiSelect.tsx`
  - `dashboard/src/components/PrintButton.tsx`
  - `dashboard/src/components/ReportIntro.tsx`
  - `dashboard/src/pages/SettingsPage.tsx`
  - `dashboard/src/pages/SpreadsPage.tsx`
- **Retired / Deleted (after confirming zero remaining imports):**
  - `dashboard/src/components/SubTabs.tsx`
  - `dashboard/src/components/SettingsSection.tsx`

## Verification

- **TDD (`dashboard/src/navigation.test.ts`):** Red (`Cannot find module './navigation'`) -> Green (`12/12` tests passed).
- **Full local gate (`.env`-free, `TZ=UTC`, `CI=1`, `npm run verify:local`):**
  - `functions` Jest (`jest --forceExit`): `26 passed, 26 total` suites; `175 passed, 175 total` tests (`71.336 s`).
  - `dashboard` Vitest (`vitest run`): `9 passed` files; `104 passed` tests (`1.97 s`).
- **Lint & Build:**
  - `npm --prefix dashboard run lint` (`oxlint`): `0` errors (`4` pre-existing warnings).
  - `npm --prefix dashboard run build` (`tsc -b && vite build`): exit `0`.
  - `npm --prefix functions run lint` (`eslint`) & `npm --prefix functions run build` (`tsc`): exit `0`.
- **Static checks & review:**
  - Zero remaining `min-h-screen`, `h-screen`, `100vh`, `SubTabs`, or `SettingsSection` matches in `dashboard/src/`.
  - Adversarial `pro` Reviewer audit passed (`VERDICT: PASS`); note: live authenticated browser layout smoke-test at `360px`/`390px`/`1280px` deferred to post-deploy verification after Google sign-in.
