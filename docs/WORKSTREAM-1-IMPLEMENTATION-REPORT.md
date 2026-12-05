# VELLUM — Workstream 1 Implementation Report

**Workstream:** Foundation Hardening + Executive Overview + Asset Register
**Scope delivered:** Phase A (Next.js 16 migration + hardening + committed Playwright
suite + security audit), Phase B (functional Executive Overview), Phase C (Asset
Register with TanStack Table), Phase D (visual quality), Phase E (final verification).
**Not in scope (unchanged):** real backend, database, authentication, API,
deployment, or business modules beyond Overview + Asset Register.

> All figures in the app are **synthetic demonstration data**. No real client
> wealth is represented, no database/API is connected, and nothing was deployed.

---

## 1. Phase A — Foundation audit & hardening

### 1.1 Audit findings (pre-change)
- Existing stack: **Next.js 15.5.29 (App Router), React 19.1.0, TypeScript 5.9,
  Tailwind CSS v4.3.5** (CSS-first), pnpm 9.15.9, Node 22.23.3. Lint used the
  legacy `FlatCompat` shim over `eslint-config-next@15`.
- **No** async request-API usage (`params`/`searchParams`/`cookies`/`headers`),
  no `middleware`, no custom webpack config → a low-risk v16 upgrade path.
- **Latent bug found & fixed:** components used `className="eyebrow"` (~15
  usages) but `globals.css` only defined `@utility overline`. Eyebrow/overline
  labels were therefore **unstyled** in G2.1. Renamed the utility to `eyebrow`
  so all labels render correctly. This is the only visual change to the
  foundation and is a strict correctness fix (not a redesign).

### 1.2 Framework migration (verified against official docs)
Verified from `nextjs.org/docs/app/guides/upgrading/version-16` and npm metadata
before changing versions.

| Package | From | To | Rationale |
|---|---|---|---|
| next | 15.5.29 | **16.5.0** | Latest stable `latest` (Active LTS line) |
| react / react-dom | 19.1.0 | **19.3.1** | Latest stable; satisfies Next 16 peer `^19.0.0` |
| eslint-config-next | 15.5.29 | **16.5.0** | Must match framework major |
| @types/react / @types/react-dom | 19.3.3 / 19.3.0 | same (latest) | Matches React 19 |
| @types/node | 20.x | **^22.20.7** | Matches Node 22 runtime |
| @eslint/eslintrc | 3.3.7 | **removed** | No longer needed (see flat config) |

Kept at compatible versions (not force-upgraded): **Tailwind CSS 4.3.5**,
**TypeScript 5.9** (Next 16 needs ≥5.1), **ESLint 9** (`eslint-config-next@16`
requires ≥9; ESLint 10 not adopted to avoid unrelated churn).

### 1.3 v16-specific changes handled
- **Turbopack is now the default** for `next dev`/`next build` (stable). No
  webpack config exists, so builds compile cleanly with Turbopack; scripts left
  as `next dev`/`next build` (no `--turbopack` flag needed).
- **`next lint` removed** → we already run the **ESLint CLI** (`eslint`).
- **ESLint Flat Config**: `eslint-config-next@16` ships first-party flat configs.
  The old `FlatCompat` wrapper threw `Converting circular structure to JSON`.
  Rewrote `eslint.config.mjs` to the native pattern:
  `defineConfig([...nextVitals, ...nextTs, globalIgnores([...])])`.
- **Async Request APIs**: no synchronous access existed → no migration needed.
- **`middleware` → `proxy`**: no middleware file → N/A.
- **React Compiler**: left disabled (not enabled merely to complete an upgrade).
- **`next build` tsconfig auto-migration**: Next set `jsx: "react-jsx"` and added
  `.next/dev/types/**/*.ts` to `include` (mandatory changes; accepted).
- **Concurrent dev/build**: v16 uses separate output dirs; `.next/dev` added to
  ESLint/ignore lists.

### 1.4 Committed Playwright regression suite
- `@playwright/test@1.65.2` added as a devDependency; config at
  `playwright.config.ts` (Chromium via locally-installed Chrome channel; dev
  server on port 3100; `reuseExistingServer` locally; CI retries/1 worker).
- Scripts: `test:e2e` (`playwright test`), `test:e2e:ui`.
- Suites (3 files, **31 tests**): `tests/foundation.spec.ts`,
  `tests/dashboard.spec.ts`, `tests/asset-register.spec.ts`. Coverage includes
  route integrity (200/one-`h1`/main landmark/404/redirect), navigation &
  active state, keyboard skip-link, mobile drawer (focus trap / Escape / focus
  restore / close-on-navigate), responsive overflow at 1440/1280/768/390, the
  Overview sections + interactive chart filter + module links, and the full
  Asset Register feature set (list, sort, search, filters, column visibility,
  pagination, detail panel).

### 1.5 Dependency & security audit
- `pnpm audit` → **No known vulnerabilities found** (exit 0), re-run after all
  additions.
- `pnpm outdated` remaining (deliberately **not** upgraded — out of scope / not
  required): `@tanstack/react-table` 8→9 (v9 is a new API; v8 chosen for
  stability — see §4), `@types/node` 22→26 (Node 22 is the target runtime),
  `eslint` 9→10 (optional; eslint-config-next@16 supports 9), `typescript` 5→7
  (Next 16 needs ≥5.1; TS7 is a separate migration).

### 1.6 Design identity preserved
All G2.1 tokens in `src/app/globals.css` are **unchanged** (colors, typography,
spacing, radius, elevation, motion, focus ring, z-index). The only additions were
one new keyframe (`vellum-drawer-in-right` for the detail sheet). No token values
were altered except the pre-existing `eyebrow` correctness fix.

**GATE A result: PASS** — lint ✅, typecheck ✅, production build ✅, 31/31
regression tests ✅, security audit clean ✅ (see §6 for the final re-run).

---

## 2. Phase B — Executive Overview

Implemented as a real, functional dashboard fed by a typed synthetic dataset. All
12 required components are present:

1. **Executive Summary** — a generated sentence built from derived figures.
2. **Total Reported Assets** — derived total + 12-month change.
3. **Reported Liabilities** — dataset field.
4. **Net Reported Position** — derived (assets − liabilities) + change.
5. **Data Verification Summary** — verified / needs-review / stale counts,
   values, and percentages, plus approved share.
6. **Asset Allocation** — horizontal bar chart by category (magnitude
   comparison, not a decorative donut) with a % legend.
7. **Asset Valuation History** — 12-month area+line time series (approved vs.
   prior period) with a **working period filter** (3/6/12 months).
8. **Entity Overview** — per-entity reported value rollup.
9. **Pending Approvals** — read-only summary with old→new values + link to module.
10. **Upcoming Obligations** — date-box list with accessible status labels.
11. **Recent Activity** — chronological, actor/target/timestamp.
12. **Data Freshness Indicator** — slim header strip: as-at date, last reconciled,
    stale/needs-review counts, freshness dot.

Requirements met:
- **Recharts** used only for the two charts that carry analytical purpose
  (trend/compare and category magnitude). No decorative charts.
- **All numbers derive from the dataset** via `src/lib/data/selectors.ts` — none
  are hardcoded in components.
- **Reference date** ("As at 04 Dec 2026") shown in the header and freshness bar.
- **Synthetic data is explicitly labeled** everywhere (a `Demonstration data`
  badge on the freshness bar, plus footer notes "not audited / illustrative").
- **Filters/interactions work** (chart period selector).
- **States:** `loading.tsx` (skeleton), `error.tsx` (retry), empty handled by the
  data layer, and a reusable `PermissionState` component is provided for
  permission-denied views.

## 3. Phase C — Asset Register

Built with **@tanstack/react-table**. Features:
1. Asset listing (22 synthetic assets). 2. **Search** (name/category/entity/
   location). 3. **Category filter**. 4. **Entity filter**. 5. **Verification
   status filter**. 6. **Sorting** (all columns, `aria-sort` announced).
7. **Pagination** (10/20/30 rows, prev/next). 8. **Column visibility** (accessible
   dropdown; secondary columns hidden by default, toggleable). 9. **Asset detail
   side panel** (Radix Dialog sheet, right side). 10. **Valuation history**
   (append-only table, newest first). 11. **Related documents** (type, size,
   updated, access level). 12. **Empty & error states** (empty offers "Clear
   filters"; route-level `error.tsx` retries).

Asset detail panel shows **every required field**: asset identity, category,
owning entity, ownership %, reported value, currency, valuation date, valuation
source, verification status, and historical valuations — plus related documents.

**Data contracts & reusability:** `src/lib/data/types.ts` defines all domain
types. Charts (`reported-asset-chart`, `allocation-bar-chart`), the detail panel,
and the register are reusable, typed components. Data flows through a
**repository seam** (`src/lib/data/repository.ts`, async functions) so Workstream
4 can swap fixtures for Neon + Drizzle **without touching UI code**.

> No database or API is implemented. Fixtures are deterministic and structured
> for direct replacement by the G3 data layer.

## 4. Architecture decisions

- **Server Components by default**: Overview and Portfolio pages are async server
  components that call the repository and selectors, then pass a serializable
  `data` prop to a client dashboard/register. Client components are used only for
  interactivity (charts, table, panels, header hydration signal).
- **Derivation layer** (`selectors.ts`): pure functions compute KPIs, breakdowns,
  allocation, and rollups — a single source of truth for figures.
- **Chart colors** (`src/lib/chart-colors.ts`): Recharts needs literal SVG colors,
  so token-equivalent hex values live in one file (documented to mirror tokens).
- **TanStack Table v8.21.3** chosen over the newer v9.3.1: v9 introduced a
  fundamentally new feature-registration + atom-subscription API and is a recent
  major. v8 is the mature, stable, React-19-compatible line with a well-understood
  API, minimizing risk. Both satisfy the "use TanStack Table" requirement.
- **`Button` now forwards refs** (`React.forwardRef`) to support focus management.
- **Accessibility**: status never color-only; `aria-sort` on sortable headers;
  Escape-to-close + focus restoration for the column menu and the detail sheet;
  labelled filters; `role="img"` + `aria-label` on charts; skip link; reduced
  motion respected globally.

## 5. Files changed

**Created**
```
src/lib/format.ts
src/lib/chart-colors.ts
src/lib/data/types.ts
src/lib/data/fixtures.ts
src/lib/data/selectors.ts
src/lib/data/repository.ts
src/components/charts/reported-asset-chart.tsx
src/components/charts/allocation-bar-chart.tsx
src/components/overview/overview-dashboard.tsx
src/components/portfolio/asset-register.tsx
src/components/portfolio/asset-detail-panel.tsx
src/components/ui/stat.tsx
src/components/ui/synthetic-notice.tsx
src/app/(workspace)/overview/loading.tsx
src/app/(workspace)/overview/error.tsx
src/app/(workspace)/portfolio/loading.tsx
src/app/(workspace)/portfolio/error.tsx
playwright.config.ts
tests/foundation.spec.ts
tests/dashboard.spec.ts
tests/asset-register.spec.ts
docs/screenshots/ws1-*.png (11 files)
docs/WORKSTREAM-1-IMPLEMENTATION-REPORT.md (this file)
```

**Modified**
```
package.json           # next 16.5, react 19.3, deps (recharts, tanstack, radix
                       # dropdown, @playwright/test), scripts test:e2e/typecheck
pnpm-lock.yaml
eslint.config.mjs      # native flat config (defineConfig + globalIgnores)
src/app/globals.css    # eyebrow utility fix + vellum-drawer-in-right keyframe
src/app/(workspace)/overview/page.tsx   # foundation landing -> real dashboard
src/app/(workspace)/portfolio/page.tsx  # placeholder -> Asset Register
src/components/ui/states.tsx            # added PermissionState
src/components/ui/button.tsx            # forwardRef
src/components/app-shell/header.tsx     # hydration signal (data-hydrated on <html>)
.gitignore             # Playwright artifacts, .next/dev
```

## 6. Test results (actually run)

Executed in `D:\Projects\JDS-VELLUM` on the final code:

| Command | Result |
|---|---|
| `pnpm run lint` (eslint, v16 flat config) | **PASS** — 0 errors, 0 warnings |
| `pnpm run typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm run build` (Next 16.5 Turbopack) | **PASS** — 14/14 static routes generated |
| `pnpm exec playwright test` | **PASS** — **31/31** tests |
| `pnpm audit` | **No known vulnerabilities** |

Runtime verification against the production server (`next start`):
- `/overview` → 200, `/portfolio` → 200; `/dev/design-system` → **404 in
  production** (dev-only gate intact); `/` → redirects to `/overview`.
- **Charts render in production**: 2 `recharts-wrapper`, 5 bar rectangles, 2
  area/line paths; **zero console errors**.
- **Keyboard**: skip-link focused first; column menu opens via Enter, closes on
  Escape, focus restored; detail sheet opens via Enter, closes on Escape, focus
  restored to the row trigger; mobile drawer focus trap verified.
- **Responsive**: 0 horizontal overflow at 1440 / 1280 / 768 / 390 on Overview and
  Portfolio.
- **Contrast (WCAG AA, targeted pairs):** all pass — table header `muted` on
  `surface-sunken` raised to 5.02:1 (was `faint` at 4.25 → fixed); body/muted/
  faint on canvas & surface-soft, sage/brass/info/danger ink pairs all ≥ 4.5.

## 7. Screenshots (`docs/screenshots/`)

| File | View |
|---|---|
| `ws1-1440-overview.png` | Executive Overview @ 1440×900 |
| `ws1-1280-overview.png` | Overview @ 1280×800 |
| `ws1-768-overview.png` | Overview @ 768×1024 |
| `ws1-390-overview.png` | Overview @ 390×844 |
| `ws1-1440-portfolio.png` | Asset Register @ 1440×900 |
| `ws1-1280-portfolio.png` | Asset Register @ 1280×800 |
| `ws1-768-portfolio.png` | Asset Register @ 768×1024 |
| `ws1-390-portfolio.png` | Asset Register @ 390×844 |
| `ws1-1440-asset-detail.png` | Asset detail side panel @ 1440 |
| `ws1-390-asset-detail.png` | Asset detail side panel @ 390 |
| `ws1-390-portfolio-scroll.png` | Register mobile contained horizontal scroll |

## 8. Known issues & limitations

- **Synthetic data only.** No DB/API. Figures are illustrative and clearly
  labeled; they must not be read as real financials.
- **TanStack Table v8** (not v9). Documented above; upgrade to v9 is a candidate
  for a later, dedicated task (new API).
- **`react-hooks/incompatible-library` advisory** on `useReactTable` is expected
  (React Compiler skips memoizing the table; compiler is not enabled here) and is
  annotated with an explanatory `eslint-disable-next-line`.
- **E2E dev-mode speed:** first hit to each route triggers an on-demand Turbopack
  compile, so the full suite takes ~3 min in dev. A committed CI job can build
  once and test against `next start` for speed (recommended next step).
- **Fonts** self-host at build via `next/font` (network needed at build; fallbacks
  defined). Same as G2.1.
- **Formal WCAG conformance not claimed** — targeted contrast + keyboard checks
  were run, not a full audit.
- Overview chart period filter changes the visible window client-side (no refetch)
  because data is a fixed 12-month series; a server period param arrives with the
  real data layer.

## 9. Recommendation for Workstream 2

1. **Review Overview + Asset Register** against this report before proceeding.
2. **Workstream 2 candidates:** Entities & Ownership (custom React Flow graph +
   list alternative) and Document Vault (permissioned archive, signed-URL-ready
   metadata), reusing the repository seam, `states.tsx`, and the chart/table
   patterns established here.
3. **Before real data (Workstream 4):** implement the G3 data layer (Neon +
   Drizzle + Zod) behind `repository.ts`; keep server-only access and private
   storage with signed URLs. Add a committed CI Playwright job that builds once
   and tests against the production server.
4. Consider a dedicated **TanStack Table v9** upgrade task when convenient.

— **Stop after Workstream 1**, pending review. No Workstream 2 work has begun.
