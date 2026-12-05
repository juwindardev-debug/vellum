# VELLUM — Private Office & Holdings Intelligence Platform

A **private-office / holdings intelligence platform**. Through **G2.1 + Workstreams
1–4**, the app delivers the full design system and shell, **Executive Overview**,
**Asset Register**, **Entity Directory & Detail**, **Ownership Intelligence Graph**
(+ accessible list), **Document Vault**, **Operations**, **Approval Center**,
**Reports** (CSV export), **Audit & Activity**, and **Administration**.

**WS4 added a real, tenant-isolated backend:** Drizzle + Neon PostgreSQL schema
(23 tables, composite-FK tenant integrity), checked-in SQL migrations with **RLS +
append-only audit guards + least-privilege roles**, a **custom RBAC** policy with a
single server-authoritative authorization path, **multi-path effective ownership**,
transactional maker-checker approvals, a private **Object Storage** boundary, and
Zod validation. The repository seam switches between **fixtures** (explicit demo/
tests) and **database** (production), and **fails closed** in production without a
database. Live Neon auth/RLS/storage integration is gated on manual setup
(`docs/NEON-MANUAL-SETUP.md`); no deployment has occurred.

> All figures are **illustrative synthetic data** — not real client wealth. The
> synthetic demo workspace is clearly labelled; real workspaces carry no demo badge.

## Stack

- **Next.js 16.5** (App Router, Turbopack) + **React 19.3** + **TypeScript** (strict)
- **Tailwind CSS v4** (CSS-first configuration — `src/app/globals.css`)
- **Recharts 3** (Overview charts), **@tanstack/react-table 8** (Asset Register,
  Entity Directory, Document Vault), **@xyflow/react 12** (ownership graph)
- **lucide-react** icons, **class-variance-authority**, **clsx** +
  **tailwind-merge**, **@radix-ui/react-dialog** (drawers/panels/dialogs)
- **Playwright** regression suite (`tests/`)
- Fonts: **DM Sans** (UI/body) + **DM Serif Display** (editorial display) via
  `next/font/google` (self-hosted at build time)

Package manager: **pnpm** (see `pnpm-lock.yaml`).

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Quality gates:

```bash
pnpm lint         # ESLint (flat config: next/core-web-vitals + next/typescript)
pnpm typecheck    # tsc --noEmit
pnpm build        # production build (Next 16 / Turbopack)
pnpm start        # serve the production build
pnpm test:e2e     # Playwright regression suite (31 tests)
```

## Structure

```text
src/
  app/
    (workspace)/            # shared application shell for all module routes
      overview/              # functional Executive Overview (+ loading/error)
      portfolio/             # functional Asset Register (+ loading/error)
      entities/              # Entity Directory + Ownership graph/list (+ loading/error)
      documents/             # Document Vault + detail/preview (+ loading/error)
      operations/            # Tasks & obligations + detail/demo status (+ loading/error)
      approvals/             # Approval Center queue + demo decision (+ loading/error)
      reports/               # Report catalogue + generation + CSV export (+ loading/error)
      audit/                 # Audit & Activity explorer (+ loading/error)
      administration/        # Workspace, members, roles, permission matrix (+ loading/error)
    dev/design-system/       # development-only visual QA route (404 in prod)
    globals.css              # authoritative design-token layer + React Flow CSS
  components/
    app-shell/ navigation/ overview/ portfolio/ charts/ documents/
    entities/ operations/ approvals/ reports/ audit/ administration/
    ui/                      # Button, Card, DataTable, Sheet, Segmented, Stat, SummaryStrip,
                             # DemoNote, DeferredDialog, states, ...
  config/navigation.ts       # navigation configuration (single source of truth)
  lib/
    data/                    # types, fixtures (+ fixtures-ws3), selectors, repository seam,
                             # ownership, entities, documents, operations, approvals,
                             # reports (+ CSV), audit, administration
    use-focus-return.ts  format.ts  chart-colors.ts  utils.ts
tests/                       # Playwright regression specs (foundation + WS1 + WS2 + WS3)
docs/                        # reference, prompts, architecture, reports, screenshots
```

## Data layer

All UI figures derive from `src/lib/data/`:
- `types.ts` — typed domain contracts (Asset, Entity, OwnershipRelationship,
  OwnerParty, DocumentRecord, OperationalTask, OperationalObligation, ApprovalItem,
  ReportResult, AuditEvent, WorkspaceMember, PermissionMatrixEntry, etc.).
- `fixtures.ts` + `fixtures-ws3.ts` — deterministic synthetic dataset (replace in
  Workstream 4).
- `selectors.ts` / `ownership.ts` / `entities.ts` / `documents.ts` /
  `operations.ts` / `approvals.ts` / `reports.ts` / `audit.ts` /
  `administration.ts` — pure
  derivations (KPIs, effective ownership with path, directory rows, doc summary,
  operations summaries, approval/audit/admin derivations, report generation + CSV).
- `repository.ts` — async seam; swap fixtures for Neon + Drizzle here with no UI
  changes.

## Design foundation

- **Tokens** — one authoritative layer in `src/app/globals.css`: brand/semantic
  colors, typography scale & roles, spacing, borders, radius, elevation, focus
  ring, motion, container width, z-index layers.
- **Typography** — DM Serif Display for editorial page titles; DM Sans for all
  interface text and data. Tabular numerals for financial figures.
- **Shell** — fixed desktop sidebar (248px) + sticky header; accessible mobile
  drawer with focus trapping, Escape-to-close, and focus restoration.

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `aside`), a single `h1` per page.
- Visible focus rings; skip-to-content link; focus management in drawers/panels.
- Status is never conveyed by color alone (dot + text label); `aria-sort` on
  sortable headers; charts have `role="img"` + `aria-label`.
- `prefers-reduced-motion` respected globally.
- Targeted at **WCAG 2.2 AA** (targeted contrast + keyboard checks run; formal
  conformance has **not** been audited).

## Scope notes

- **No** dead buttons, fake search/notification controls, invented metrics, or
  fabricated operational data. Synthetic data is explicitly labeled.
- The design-system preview lives at `/dev/design-system` (unavailable in prod).
- No database/API/auth/deployment is implemented. Future deployment (G3) targets
  a Rp0/month free-tier architecture (GitHub, Netlify, Neon, Drizzle, Zod) — see
  `docs/architecture/G3-TECHNICAL-ARCHITECTURE-DECISION.md`.
- Implementation history: `docs/G2.1-IMPLEMENTATION-REPORT.md`,
  `docs/WORKSTREAM-1-IMPLEMENTATION-REPORT.md`,
  `docs/WORKSTREAM-2-IMPLEMENTATION-REPORT.md`,
  `docs/WORKSTREAM-3-IMPLEMENTATION-REPORT.md`,
  `docs/WORKSTREAM-4-IMPLEMENTATION-REPORT.md`,
  `docs/WORKSTREAM-4.1-LIVE-INTEGRATION-REPORT.md`.
- Backend docs: `docs/architecture/WS4-BACKEND-ARCHITECTURE.md`,
  `WS4-DATA-MODEL.md`, `WS4-SECURITY-MODEL.md`, and `docs/NEON-MANUAL-SETUP.md`.
- Backend scripts: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed`,
  `pnpm verify:rls`; unit tests via `pnpm test:unit`.

