# VELLUM — Workstream 3 Implementation Report

**Workstream:** Operations & Governance
**Scope delivered:** Operations, Approval Center, Reports, Audit & Activity, and
Administration — five coherent modules built on the WS1/WS2 foundation.
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict ·
Tailwind CSS v4 · pnpm. **No new dependencies added.**
**Boundary:** Deterministic synthetic fixtures behind the existing repository
seam. Real auth, authorization enforcement, persistence, notifications, storage,
durable approvals and immutable audit remain **Workstream 4**. Nothing was
deployed; no external accounts or services were created.

---

## 1. Executive summary

Workstream 3 turns the VELLUM shell into an institutional **operations &
governance workspace**. All five previously-placeholder routes are now real,
usable interfaces backed by typed synthetic data and pure selectors:

- **Operations** — a derived summary strip, recently-updated and workload panels,
  a filterable/sortable **task register** with detail sheet and an honest
  in-memory status demo, plus an **obligations register** with derived
  due/overdue/completed views.
- **Approval Center** — a status-tabbed review queue with a before/proposed
  comparison and a **demo-only decision** flow (confirmation + reason, clearly
  non-persistent).
- **Reports** — a 7-report catalogue that **generates** reports from live
  selectors, with derived totals, freshness warnings, applied-filter scope, and
  safe **CSV export** (native, no dependency) including a demonstration
  disclosure.
- **Audit & Activity** — a read-only, searchable/filterable/sortable/paginated
  event explorer with a detail sheet and CSV export.
- **Administration** — workspace profile, members, role catalogue, a
  role–permission **matrix** (design reference only), integration status, and a
  security-posture checklist that separates UI controls from pending backend
  controls; backend-dependent actions open honest "planned for Workstream 4"
  dialogs.

All relative statuses derive from a **single deterministic reference date**
(`asOf = 2026-12-04`), so counts and screenshots never drift with the machine
clock. No fake backend, security, persistence or notification claims exist.

## 2. Preflight findings

- Read `WORKSTREAM-1` and `WORKSTREAM-2` reports, the G3 architecture decision,
  and the design brief. Inspected navigation config, domain types, repository,
  selectors, fixtures, UI primitives (`DataTable`, `Sheet`, `SegmentedControl`,
  badges, cards, form controls, `SyntheticNotice`, states), formatters, and the
  existing Playwright suite.
- **Reused patterns:** `DataTable` (TanStack v8 shell), `Sheet` (Radix dialog
  panel), `SegmentedControl`, `StatusPill`, `SummaryStrip` (new shared helper),
  `DemoNote` (new shared helper), `DeferredDialog` (new shared helper),
  `useFocusReturn` (new shared hook), route `loading.tsx`/`error.tsx` states.
- **Existing WS1 consumers of the legacy summary types were preserved:** the
  Overview's Pending approvals / Upcoming obligations / Recent activity panels
  keep using the untouched `ApprovalRequest` / `Obligation` / `ActivityEvent`
  arrays. WS3 introduces **separate, richer** types (`OperationalTask`,
  `OperationalObligation`, `ApprovalItem`, `AuditEvent`, …) without altering WS1
  behaviour. This keeps all 51 prior tests valid.
- **Working tree:** no unexpected uncommitted changes (repo is not a git
  checkout in this environment; no user edits overwritten).

## 3. Features delivered per module

### Module A — Operations (`/operations`)
- **Overview:** summary strip (open/overdue/due-soon tasks; open/overdue/due-soon
  obligations) all derived from selectors; "Recently updated" list (tasks +
  obligations, newest first) and "Open workload" by assignee. No filler KPI cards.
- **Task register:** search (title/description/entity/assignee/category), filters
  (status, priority, category, assignee, due bucket), sort, pagination, column
  visibility via `DataTable`; statuses Not started / In progress / Blocked /
  Completed / Cancelled; priority labels; due + relative due label; entity; last
  updated; empty/no-results state.
- **Task detail sheet:** description, assignee/category/dates, related
  entity/asset/document, activity/comments sample, and a **demo status change**
  that updates the view only and shows *"Demo status change recorded in this
  session only — not persisted."*
- **Obligations register:** views All / Due soon / Overdue / Completed with
  **derived counts**; category + priority filters; related records; reminder lead
  time; source/evidence reference; read-only obligation detail sheet.
- **Operational rules:** overdue = due < reference AND open; due soon = due within
  the window AND open; completed/cancelled never counted as overdue; all relative
  to the single reference date.

### Module B — Approval Center (`/approvals`)
- **Queue:** status views (Pending / Approved / Rejected / Returned / All) with
  counts; search; filters (change type, requester, priority); age + submitted date
  + decision deadline; before→proposed preview; empty/no-results state.
- **Detail:** request ID/status, requester/submitted/age/deadline, related
  entity/asset/document, reason, **before/proposed comparison table**, supporting
  references, reviewer guidance, decision history.
- **Demo decision:** Approve / Reject / Request changes open a **confirmation
  step**; reject/return **require a reason**; after confirming, the view updates
  in-session and shows *"Demo decision recorded in this session only — not
  persisted. No audit event or notification was created."* Real maker-checker
  authorization is explicitly deferred to Workstream 4.

### Module C — Reports (`/reports`)
- **Catalogue:** 7 report definitions (Consolidated Asset Summary, Entity &
  Ownership Structure, Asset Valuation Register, Document Governance Status,
  Operational Tasks & Obligations, Approval Activity Summary, Audit Activity
  Summary) each with purpose, coverage, filters, seeded "last generated" and
  limitations.
- **Detail & generation:** select filters → **Generate report** builds rows from
  selectors (totals derived from source records), shows as-of date, generation
  time, applied filters, scope, and freshness/verification warnings, presented as
  a data table (not a wall of charts).
- **CSV export:** native `Blob` download; header block includes report name, a
  **DEMONSTRATION DATA** disclosure, as-of date, generation time, scope and
  filters; RFC-safe escaping of commas/quotes/newlines; deterministic safe
  filename; only in-scope columns exported. A **CSV preview** panel is shown
  before download. PDF export is deferred (no PDF library added).

### Module D — Audit & Activity (`/audit`)
- **Explorer:** search (actor/action/target/summary), filters (category, actor,
  result), sort newest/oldest, pagination (15/page), and an event detail sheet.
- **Detail:** timestamp, actor+role, target type/id/name, related entity, context,
  result; **read-only** notice and "immutable server-side audit persistence
  planned for Workstream 4."
- **Export:** filtered events to CSV with the same demonstration disclosure.
- Events are seeded synthetic data; no edit/delete; not security-grade.

### Module E — Administration (`/administration`)
- **Workspace profile** (identity, legal name, workspace ID, region, plan,
  currency, data residency).
- **Members directory** (8 synthetic members with roles/status/MFA/last active).
- **Role catalogue** (7 roles: Principal, Workspace Admin, Finance Controller,
  Asset Manager, Operations Manager, Advisor, Auditor) with member counts.
- **Role–permission matrix** (7 roles × 9 modules) with an accessible `<caption>`,
  sticky role column, and a `Design reference · not enforced` badge.
- **Integrations panel** (planned / not-configured, honest).
- **Security posture checklist** separating `UI implemented` from
  `Pending backend`.
- **Honest controls:** Invite member and Edit configuration open a
  `DeferredDialog` stating the capability is planned for Workstream 4 and **no
  change was made** — never a false success.

## 4. Domain types, fixtures, selectors, repository

**Types (`src/lib/data/types.ts`, appended — WS1/WS2 untouched):**
`OperationalTask`, `ItemActivityEntry`, `TaskStatus`, `Priority`,
`OperationalObligation` (+ `ObligationLifecycle`), `ApprovalItem`,
`ApprovalChange`, `ApprovalHistoryEntry`, `ApprovalStatus`, `ApprovalChangeType`,
`ReportDefinition`, `ReportResult`, `ReportColumn`, `ReportId`, `AuditEvent`,
`AuditCategory`, `AuditResult`, `WorkspaceMember`, `WorkspaceRole`,
`PermissionMatrixEntry`, `PermissionLevel`, `PermissionModule`,
`WorkspaceProfile`, `IntegrationStatus`, `SecurityChecklistItem`. The
`WorkspaceDataset` interface gained the WS3 collections.

**Fixtures (`src/lib/data/fixtures-ws3.ts`, deterministic, referentially valid):**
30 tasks · 18 obligations · 15 approval items (6 pending, 4 approved, 3 rejected,
2 returned) · 50 audit events · 8 members · 7 roles · full 63-cell permission
matrix · workspace profile · 5 integrations · 7 security checks · 7 report
definitions. `REF = "2026-12-04"` is the single reference date. All entity/asset/
document references point to valid WS1/WS2 ids.

**Selectors (pure):**
- `operations.ts` — `getTaskDueBucket`, `getObligationRelativeStatus`,
  `getOperationsSummary`, `getRecentlyUpdatedItems`, `getWorkloadByAssignee`,
  option lists, `*_META`/`*_OPTIONS`.
- `approvals.ts` — `getApprovalSummary`, `getApprovalAgeDays`, `isPastDeadline`,
  change types/requesters, status meta.
- `reports.ts` — `generateReport`, `getReportFilters`, `reportToCsv`,
  `reportCsvFilename`, `getReportDefinition`.
- `audit.ts` — category/result meta, option lists, actors/target types.
- `administration.ts` — `getPermissionMatrix`, `getMemberSummary`, level meta,
  module list.

**Repository (`src/lib/data/repository.ts`):** added async `getTasks`,
`getOperationalObligations`, `getApprovalItems`, `getAuditEvents` — the same seam
Workstream 4 will back with Neon + Drizzle. Local demo interactions (task status,
approval decision) live in client component state and are never routed through the
repository (no false persistence).

## 5. Interactions that work vs. deferred

**Work locally (in-memory, marked non-persistent):** task search/filter/sort/
pagination/columns; task detail + demo status change; obligation views/filters/
detail; approval queue filters/detail; approval demo decision (confirm + reason);
report filter/generate/CSV preview/download; audit search/filter/sort/paginate/
detail/CSV; administration matrix/members/integrations viewing.

**Deferred (honest, explained in-UI — no false success):** durable task/approval
persistence; real maker-checker authorization & concurrency control; notifications/
email; immutable server-side audit; authentication & enforced RBAC; workspace
configuration save; member invitation; PDF export; document storage/signed URLs.
Each backend-dependent control opens a clear "planned for Workstream 4" message.

## 6. Dependency changes and reasons

**None.** No package was added, removed, or upgraded for Workstream 3. All UI was
built with existing dependencies (React, Next, TanStack Table v8, Radix Dialog,
lucide-react, Tailwind v4) and native browser APIs (`Blob`, `URL.createObjectURL`
for CSV). The CSV exporter and all date math use existing formatters / native
`Date` — no date or CSV library was introduced.

## 7. Accessibility & responsive findings

- **Responsive:** 0 page-level horizontal overflow on all five routes at
  **1440 / 1280 / 768 / 390** (automated). Wide tables use contained
  `overflow-x-auto` scrollers (min-width guarded), never widening the page. Status
  view toggle groups are wrapped in a horizontally scrollable container so they
  never overflow on 390px.
- **Keyboard/focus:** every new detail sheet/dialog traps focus, closes on
  Escape, and **restores focus to its opener** (via the shared `useFocusReturn`
  hook using a stable `data-focus-return` re-query that survives table re-renders).
- **Semantics:** single `h1` + `main#main-content` per route; table `<caption>`s
  and `<th scope>`; `aria-sort`-style sortable affordances in `DataTable`;
  `aria-pressed` on segmented/saved-view toggles; labelled filter `<select>`s;
  status never colour-only (text + dot/icon).
- **Motion:** inherits the global `prefers-reduced-motion` guard.
- **Demo honesty in a11y text:** demo notes use `role="status"`; deferred dialogs
  state "No change was made."

## 8. Commands run and exact results (final code)

| Command | Result |
|---|---|
| `pnpm run lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm run typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm run build` (Next 16.5 Turbopack) | **PASS** — 14/14 static routes |
| `pnpm exec playwright test` | **PASS — 75/75** (WS1 31 + WS2 20 + WS3 24) |
| `pnpm audit` | **No known vulnerabilities found** |
| Prod runtime (`next start`) | `/operations` `/approvals` `/reports` `/audit` `/administration` `/overview` → **200**; `/dev/design-system` → **404** (dev-only gate intact); **0 console errors** |

**New WS3 test coverage (24):** Operations route/summary; task search+filter+sort;
task detail open/close + focus restore + demo non-persistence; obligation
due/overdue/completed counts+filters; Approvals route/views; before-proposed
comparison; demo decision confirmation + non-persistence + focus restore; reject
requires reason; Reports catalogue/generation/derived totals; CSV disclosure +
headers + rows; filter scoping; Audit route/read-only; search+filter; read-only
detail + focus restore; sort toggle; Administration matrix accessibility +
demo-only notice; deferred dialog (no false success); members/integrations; plus
WS3 responsive overflow (4 viewports), single-`h1`/main-landmark, and mobile-nav
regression. Existing WS1/WS2 tests were not modified or weakened.

> Environment note: headless Chrome intermittently crashes at launch under
> parallel load on this Windows dev machine (machine condition, not app logic).
> The suite uses `retries: 1` + `workers: 2`; the final run is 75/75 green.

## 9. Screenshots (`docs/screenshots/`, `ws3-` prefix)

| File | View |
|---|---|
| `ws3-1440-operations.png` | Operations overview @ 1440 |
| `ws3-390-operations.png` | Operations overview @ 390 |
| `ws3-1440-task-register.png` | Task register @ 1440 |
| `ws3-390-task-register.png` | Task register @ 390 |
| `ws3-1440-obligations.png` | Obligations register @ 1440 |
| `ws3-1440-approvals-queue.png` | Approval queue @ 1440 |
| `ws3-1440-approval-detail.png` | Approval detail with demo decision notice @ 1440 |
| `ws3-1440-reports-catalogue.png` | Reports catalogue @ 1440 |
| `ws3-1440-reports-generated-csv.png` | Generated report + CSV preview @ 1440 |
| `ws3-1440-audit-explorer.png` | Audit explorer @ 1440 |
| `ws3-1440-administration.png` | Administration (role matrix) @ 1440 |
| `ws3-390-administration.png` | Administration @ 390 |

## 10. Known issues & technical debt

- **Headless-Chrome launch flakiness** on this Windows machine (see §8) — CI
  should build once and test against `next start`.
- **Effective-status interaction detail:** a demo approval decision moves the item
  out of the "Pending" tab (correct product behaviour); tests open from the "All"
  view to verify focus restoration.
- **Reference-date coupling:** relative statuses are intentionally pinned to the
  dataset `asOf`; wiring to a live clock is a Workstream 4 concern (must stay
  server-authoritative).
- **No unit-test runner** for selectors yet (they are pure and would be trivial to
  cover); current assurance is via Playwright + typecheck. Adding Vitest is a
  future, optional improvement.
- **Reports CSV** is generated client-side from synthetic data; server-side
  generation with signed, audited export belongs to Workstream 4.
- Formal WCAG conformance not claimed — targeted contrast + keyboard + overflow
  checks performed, not a full audit.

## 11. Recommended Workstream 4 implementation order

1. **Data layer first:** Neon PostgreSQL + Drizzle behind `repository.ts`; map
   every fixture type to a schema; keep the async read signatures identical so UI
   is unchanged.
2. **Auth & RBAC:** real authentication + server-side authorization; turn the
   Administration matrix into enforced policy; wire member invitation.
3. **Durable operations & approvals:** persist task/obligation state and
   approval decisions with maker-checker + concurrency control; replace demo
   in-memory interactions with server actions.
4. **Immutable audit:** server-side append-only audit log; emit events from the
   above mutations; replace seeded events with real reads.
5. **Documents & storage:** Neon Object Storage + signed URLs for the Document
   Vault (from WS2), enabling real previews/downloads and PDF generation.
6. **Reports & notifications:** server-generated reports + CSV/PDF with audit
   trail; notification/email delivery.

— **Stop after Workstream 3.** No Workstream 4 work (Neon, auth, storage,
deployment, accounts) has begun, pending review.
