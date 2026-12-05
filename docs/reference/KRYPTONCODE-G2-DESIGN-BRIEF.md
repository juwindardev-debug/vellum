# VELLUM — G2 UX/UI Design Brief for KryptonCode

**Project:** VELLUM — Private Office & Holdings Intelligence Platform  
**Phase:** G2 — UX, Visual Design & Frontend Prototype  
**Status:** Design direction approved in principle; implementation must be reviewed screen-by-screen.  
**Data:** Synthetic demonstration data only.  

## 1. Mission

Create a distinctive, production-minded enterprise interface for VELLUM. It serves principals, family-office directors, asset managers, finance controllers, operations managers, and external advisors who oversee multiple legal entities, assets, documents, obligations, approvals, and reports.

This must not look like a generic AI-generated SaaS dashboard, crypto exchange, retail fintech app, or copied competitor interface. Use the attached `vellum-g2-ui-concept.html` as a visual direction and interaction reference, not as code to paste blindly. Preserve the information hierarchy and design intent while implementing the interface properly in the project's existing stack.

Do not begin backend/database/authentication implementation in this phase. First deliver the coherent UI foundation and functional front-end prototype. Use typed synthetic fixtures and clearly label all sample figures as illustrative.

## 2. Design thesis

**Institutional calm, editorial precision, operational clarity.**

- Warm mineral / ivory canvas rather than a generic full-dark dashboard.
- Deep forest green for brand anchors and primary actions.
- Restrained champagne / bronze accents only for selected highlights.
- Graphite and muted sage for hierarchy and secondary information.
- Strong typography and whitespace, but retain sufficient information density for enterprise work.
- No gratuitous gradients, glassmorphism, neon, oversized rounded cards, random 3D, decorative blobs, or animated counters.
- Do not use emoji as interface icons. Use one consistent outline icon system.
- Avoid a wall of KPI cards. Each screen should prioritize the user's decision and next action.
- Use charts only where they communicate a real comparison or trend; do not fill the interface with decorative donut charts.

## 3. Visual tokens

Use CSS variables / Tailwind theme tokens. Suggested initial palette:

| Token | Value | Usage |
|---|---|---|
| `--vellum-bg` | `#F3F2EC` | App background |
| `--vellum-surface` | `#FFFEFA` | Primary cards and surfaces |
| `--vellum-surface-soft` | `#F8F7F2` | Secondary surfaces |
| `--vellum-ink` | `#1D2924` | Main text |
| `--vellum-muted` | `#78817A` | Secondary text |
| `--vellum-line` | `#E5E5DC` | Borders and dividers |
| `--vellum-forest` | `#294B3D` | Brand / primary actions |
| `--vellum-forest-soft` | `#3D6653` | Hover / secondary brand |
| `--vellum-sage` | `#DCE7DC` | Verified / positive states |
| `--vellum-brass` | `#AD9161` | Restrained premium accent |
| `--vellum-blue` | `#647D8B` | Informational state |
| `--vellum-danger` | `#A85E52` | Error / overdue state |

Typography:
- UI/body: Geist or Inter (self-host through `next/font`; choose one, not both).
- Editorial display: Newsreader or a restrained serif stack; use sparingly for page titles and prominent financial figures.
- Numeric values: tabular numerals; align values consistently.
- Use uppercase letter-spaced labels only for metadata and section overlines, not for long text.

Geometry and spacing:
- 4px base spacing system; common gaps 8 / 12 / 16 / 24 / 32.
- Sidebar desktop width around 248px; top bar around 68–72px.
- Card radius 10–14px; controls 6–8px. Avoid a uniform 24px radius everywhere.
- Thin borders and very restrained shadows. Prefer borders and surface contrast over floating-card effects.
- Desktop content max width around 1560px; responsive gutters 16–40px.

## 4. Product shell and navigation

Persistent app shell:
- Left sidebar with VELLUM wordmark, workspace switcher, grouped navigation, notification counts, and profile footer.
- Top bar with breadcrumb, workspace context, global search, notifications, and user menu.
- Main canvas with consistent page heading, description, contextual filters, and a restrained primary action.
- Mobile: collapsible navigation; do not simply shrink the desktop sidebar into unreadable content.

Navigation:
1. Overview
2. Asset Register
3. Entities & Ownership
4. Document Vault
5. Operations
6. Approval Center
7. Reports
8. Audit & Activity
9. Administration

## 5. Screens and interaction requirements

### A. Executive Overview
- Workspace context and reporting period selector.
- Four or fewer key metrics: reported assets, reported liabilities, net reported position, registered assets.
- Clearly distinguish approved vs unverified figures.
- One useful time-series chart for reported asset position; include currency, date range, legend, and last-updated timestamp.
- Data-integrity summary: verified, needs review, stale.
- Recently updated assets table.
- Upcoming obligations and recent activity panels.
- Every metric must link to its underlying filtered records or have an explicit non-interactive presentation.

### B. Asset Register
- Search, category/status/entity filters, sort, pagination, column visibility.
- Table columns: asset, category, owning entity, reported value, currency, valuation date, source, verification status.
- Asset details should open a side panel / detail route with metadata, ownership, valuation history, supporting documents, and audit trail.
- Never overwrite valuation history silently.

### C. Entities & Ownership
- Use a clear ownership graph with custom node design and readable relationships.
- Node contains entity name, entity type, ownership percentage and status.
- Selecting a node reveals a contextual details panel.
- Support zoom/fit and a list alternative for accessibility and narrow screens.
- Distinguish direct from indirect ownership and display effective dates.

### D. Document Vault
- Search, folder/category filters, linked entity/asset, document type, expiry, verification and access metadata.
- Row/list view with document type icon, filename, linked record, updated date, access level and status.
- Document detail panel with version history, permissions, expiry metadata, linked assets/entities, access history.
- Never expose permanent public document links in the UI.

### E. Operations
- Prioritized task/obligation list, due dates, owner, related entity/asset, status and priority.
- Calendar view can be a secondary view; do not make calendar the only way to find work.
- Use accessible status and priority labels; do not rely on color alone.

### F. Approval Center
- Pending requests with submitter, target record, proposed change, old value vs new value, supporting source, and timestamp.
- Review action opens a detail view with approve/reject and mandatory rejection reason.
- Enforce maker-checker concept in UI: a submitter must not approve their own request.
- Approval is a meaningful state transition, not a button that only changes color.

### G. Reports
- Report catalog and selected-report preview.
- Show report scope, period, currency, generation time, data freshness, and verification warnings.
- PDF/CSV actions must show realistic loading/success/error states in the prototype.
- Clearly label synthetic data and avoid implying the report represents real client wealth.

### H. Audit & Activity
- Chronological events with actor, action, target record, timestamp and result.
- Filters by user, event type, record, and date range.
- Audit history must look immutable and read-only.

### I. Administration
- Workspace profile, membership, roles, permission scopes, and security preferences.
- Do not imply a single global admin permission automatically sees every sensitive record.

## 6. Required UI states

For each major module, include:
- Default populated state.
- Loading skeleton state.
- Empty state with a useful next action.
- Error state with retry guidance.
- Permission-denied state.
- Success / confirmation feedback.
- Stale or unverified data state where applicable.

Interactions must work in the front-end prototype: navigation, search/filter demo, table sorting or pagination where implemented, opening detail panels, selecting entity nodes, approval review flow, and responsive navigation. Do not leave decorative buttons that look functional but do nothing; disable them with an explanation or wire a meaningful prototype action.

## 7. Library recommendations

Inspect the existing repository and package versions before installing. Choose compatible stable versions at implementation time; do not blindly overwrite dependencies or duplicate existing libraries.

**Core UI and styling**
- Next.js App Router + React + TypeScript (if consistent with the approved project architecture).
- Tailwind CSS for layout and theme tokens.
- shadcn/ui as a component foundation, customized to the VELLUM visual system; do not accept the default look unchanged.
- Radix UI primitives where accessible behavior is needed for menus, dialogs, popovers, and focus management.
- `lucide-react` for consistent, tree-shakable outline icons.

**Interaction and visualization**
- `motion` for restrained React transitions, layout changes, and micro-interactions. Respect `prefers-reduced-motion`.
- `@tanstack/react-table` for asset/document/report tables while keeping markup and styling fully custom.
- `recharts` for the small number of meaningful analytical charts; customize axes, tooltips, grid, labels and palette.
- `@xyflow/react` for the ownership/entity graph with custom VELLUM nodes and edges.
- `@dnd-kit/react` only if an actual sortable task board is included; do not add drag-and-drop merely for decoration.

**Forms and validation**
- `react-hook-form` + `zod` (+ `@hookform/resolvers`) for validated forms.

**Quality**
- Playwright for interaction, responsive and visual regression checks.
- Include keyboard navigation, visible focus states, semantic HTML, and WCAG 2.2 AA review.

**Do not add in this MVP without a concrete feature need:** GSAP, Three.js/R3F, Tiptap, chart libraries beyond Recharts, multiple competing animation systems, or multiple icon libraries. Motion is the primary animation choice; GSAP is only a later option for a genuinely complex marketing-site scroll narrative, not for ordinary dashboard micro-interactions.

## 8. Anti-AI-slop quality gate

Reject the screen and redesign if any of these occur:
- Generic purple/blue AI gradient as the main identity.
- Glass cards, glowing borders, blurred blobs, or gratuitous neon.
- Repeated 3-column cards with identical icon/title/description structure on every page.
- Huge dashboard headings that waste space and push useful information below the fold.
- Random decorative charts or meaningless percentage changes.
- Excessive pills, badges, rounded corners, and shadows.
- Emoji icons or inconsistent icon stroke styles.
- Fake testimonials, fake certification badges, or unsupported security claims.
- Placeholder Lorem Ipsum, meaningless menu links, or dead CTA buttons.
- Unexplained mock data presented as factual customer data.
- Motion that delays reading, distracts from data, or ignores reduced-motion preferences.

Positive quality signals:
- Clear information hierarchy and calm density.
- Accurate labels and provenance for every reported figure.
- Well-designed tables and filters, not just cards.
- Distinctive but restrained typography.
- Thoughtful empty/loading/error/permission states.
- Precise spacing, alignment, and responsive behavior.
- Consistent component behavior and reusable design tokens.

## 9. Responsive and accessibility targets

Validate at 1440px, 1280px, 1024px, 768px and 390px widths.
- No horizontal page overflow at supported widths; data tables may have an intentional contained horizontal scroll or alternate mobile list presentation.
- All controls have accessible names.
- Keyboard users can navigate sidebar, dialogs, menus, tables and graph alternatives.
- Focus is visible and focus is managed correctly in dialogs/sheets.
- Status is not communicated by color alone.
- Respect `prefers-reduced-motion`.
- Maintain readable contrast and WCAG 2.2 AA as the target.

## 10. Definition of Done for G2

1. A coherent VELLUM design-token layer exists.
2. The app shell and navigation are consistent across routes.
3. The eight principal workspace screens are implemented as a front-end prototype.
4. The six critical screens (Overview, Asset Register, Entities, Document Vault, Approval Center, Reports) receive the highest visual polish.
5. Major interactions are functional with synthetic data.
6. All UI states listed above are represented.
7. Responsive checks have been run at the target widths.
8. Accessibility checks and keyboard review have been performed.
9. Playwright smoke tests cover navigation and key flows.
10. No backend, database, real client data, external bank integration, or production security claim is introduced in this phase.

## 11. Execution protocol for KryptonCode

Work in small approved increments:
1. Inspect the repository, current framework, dependencies, scripts, and conventions. Report findings before changing anything.
2. Create the design tokens, typography setup, app shell, sidebar, top bar, buttons, statuses, tables, and form primitives.
3. Implement Overview and Asset Register. Run the app and test at desktop/mobile sizes.
4. Review visual quality against the attached concept; correct spacing, hierarchy, typography and component consistency before proceeding.
5. Implement Entities & Ownership using custom React Flow nodes.
6. Implement Document Vault and Approval Center.
7. Implement Operations, Reports, Audit and Administration.
8. Add Playwright smoke tests and responsive/accessibility checks.
9. Produce a completion report: changed files, routes, dependencies, known limitations, tests run and screenshots.

Do not attempt all screens in one giant generation. Do not silently change the product scope or visual identity. Raise conflicts or missing decisions explicitly.
