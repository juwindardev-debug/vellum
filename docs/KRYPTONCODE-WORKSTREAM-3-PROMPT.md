# VELLUM — WORKSTREAM 3
## Operations & Governance

**Execution mode:** Consolidated workstream  
**Current baseline:** Workstream 1 + Workstream 2 completed  
**Target:** Next.js 16.5.0, React 19.3.1, TypeScript strict, Tailwind CSS v4, pnpm  
**Deployment target:** GitHub + Netlify + Neon, free-tier-first; deployment remains out of scope for this workstream  
**AI coding model recommendation:** DeepSeek V4.1 Flash, HIGH reasoning; use MAX only for a clearly identified difficult blocker.

---

# 0. Mission and outcome

Build the VELLUM Operations & Governance workspace by completing the following product areas in one coordinated implementation:

1. Operations — tasks, operational follow-ups, and obligations.
2. Approval Center — review queues, approval details, and a clear demo-only decision interaction.
3. Reports — report catalogue, report detail, filters, and useful exports from synthetic data.
4. Audit & Activity — searchable, filterable, read-only activity history.
5. Administration — workspace profile, member directory, role/permission reference, and configuration presentation.

This is a portfolio-grade, functional front-end workstream backed by deterministic synthetic fixtures and the existing repository seam. It is **not** the real backend/security implementation. Real authentication, authorization enforcement, persistence, notification delivery, document storage, and durable approval/audit records belong to Workstream 4.

The goal is a coherent institutional operations experience—not five disconnected CRUD screens.

# 1. Mandatory preflight — inspect once, then implement

Before editing code:

1. Read `docs/WORKSTREAM-1-IMPLEMENTATION-REPORT.md` and `docs/WORKSTREAM-2-IMPLEMENTATION-REPORT.md`.
2. Read `docs/architecture/G3-TECHNICAL-ARCHITECTURE-DECISION.md` and the original VELLUM design brief.
3. Inspect current source, package versions, navigation configuration, domain types, repository functions, selectors, fixtures, UI primitives, and all existing Playwright tests.
4. Confirm the current branch and working tree. Do not overwrite or discard user changes.
5. Identify existing patterns to reuse: `DataTable`, `Sheet`, `SegmentedControl`, buttons, badges/status pills, cards, form controls, `SyntheticNotice`, route loading/error states, formatters, and repository functions.
6. Make a concise internal implementation map and proceed. Do not repeatedly re-read unchanged documentation or re-audit the same files during the workstream.

Do not rebuild WS1 or WS2. Preserve all existing behavior and design tokens.

# 2. Product and visual standards

Maintain the established VELLUM identity:

- Institutional luxury; restrained, editorial, precise.
- Deep forest, warm ivory, graphite, muted brass.
- DM Serif Display for selected editorial headings; DM Sans for interface and data.
- Existing global design tokens are the single source of truth.
- High information density where it helps operations, with strong hierarchy and generous whitespace where it improves comprehension.
- Purposeful, restrained Motion only; honor `prefers-reduced-motion`.
- Consistent table, panel, filter, status, empty, loading, error, and permission patterns.

Avoid generic AI dashboard patterns:

- Do not turn every item into a card.
- Do not add decorative charts or meaningless KPI tiles.
- Do not use ornamental gradients, excessive glassmorphism, giant empty hero sections, or arbitrary animation.
- Do not add dead buttons, fake menus, fake real-time indicators, or nonfunctional filters.
- Do not invent business meaning for fields or report figures.
- Do not duplicate design tokens or create one-off styles where a shared component is appropriate.

Every status must use text plus an icon/dot or another non-color-only cue. Use semantic landmarks, a single meaningful `h1` per route, visible focus, labelled controls, keyboard-operable interactions, and accessible dialog focus management.

# 3. Workstream architecture rules

- Keep Server Components as the default. Use Client Components only for real interactions.
- Use the existing typed domain layer and repository seam. Extend them without breaking WS1/WS2 contracts.
- Put calculation and filtering logic in pure selectors under `src/lib/data/` (or the established equivalent), not inside large UI components.
- Keep synthetic fixtures deterministic and centralized.
- Avoid hardcoded counts or totals in presentation components. Derive summaries from fixture records using selectors.
- Use existing TanStack Table v8. Do not upgrade to v9 in this workstream.
- Reuse existing Recharts only when a chart has a clear analytical purpose. Do not add a charting library.
- Do not introduce a calendar package, date library, state-management library, or other dependency unless a specific requirement cannot be met cleanly with existing dependencies and native platform APIs. Explain any proposed new dependency before installing it.
- Keep data contracts suitable for later Neon + Drizzle implementation. Do not import database code into UI components.
- Do not add real API calls, external services, paid services, or secrets.

# 4. Synthetic-data and security boundary — non-negotiable

Every record and action in this workstream is a demonstration only.

Display a clear, persistent indication such as `DEMONSTRATION DATA` on relevant workspace pages and exported reports.

The UI must clearly distinguish:

- A control that genuinely works locally with in-memory demo state.
- A capability that is only a visual/structural preview.
- A capability that requires Workstream 4 backend implementation.

For any local demo action (for example, changing a task status or selecting approve/reject):

- State visibly that the action is a demo and is not persisted.
- It may update the current client view so the interaction can be demonstrated.
- Do not claim that a real approval, authorization, notification, assignment, or audit write occurred.
- Do not imply that refreshing or opening another session will retain the change.

For permissions, role assignments, invitations, and security settings:

- Show intended roles and permission design only.
- Do not claim access is enforced.
- Include a clear `Demo preview only — not an access-control boundary` notice where appropriate.
- Do not create fake user invitations or pretend to send emails.

For audit:

- Show seeded synthetic events as a read-only demonstration timeline.
- Do not claim that current UI interactions create durable audit records.
- Clearly state that immutable server-side audit persistence is planned for Workstream 4.

# 5. Module A — Operations

Build the real Operations workspace at the existing `/operations` route.

## 5.1 Operations overview

Provide a concise operational overview based on selectors:

- Open tasks.
- Overdue tasks.
- Tasks due soon.
- Open obligations.
- Overdue obligations.
- Obligations due within a configurable period.
- Workload by responsible person or team (only if the fixture data supports it).
- Recently updated operational items.

Do not add KPI cards solely to fill space. Prioritize actionable lists and clear next steps.

## 5.2 Task register

Create a useful task register with:

- Search across task title, description, related entity, related asset, and assignee.
- Filters for status, priority, category, entity, assignee, and due-date range where data supports them.
- Sorting, pagination, and column visibility using existing table patterns.
- Statuses such as Not started, In progress, Blocked, Completed, and Cancelled.
- Priority levels with accessible text labels.
- Due date, owner/assignee, related entity/asset, and last updated.
- Task detail sheet with context, description, related records, dates, comments/activity sample, and status.
- Clear empty, no-results, loading, and error states.

Provide a small, meaningful status interaction for demonstration (for example, changing a task status). Mark the action as ephemeral, local demo state, and not persisted. Do not implement assignment emails or notifications.

## 5.3 Obligations register

Track operational obligations and deadlines, such as:

- Contract renewal.
- Insurance renewal.
- License / permit expiry.
- Property or asset maintenance.
- Periodic document review.
- Other non-tax-specific operational obligations.

Do not implement tax calculations, legal interpretations, or automatic compliance conclusions.

Each obligation should carry, where applicable:

- ID and title.
- Category/type.
- Related entity and optional asset/document.
- Responsible person/team.
- Due date and reminder lead time.
- Status and priority.
- Source/evidence reference.
- Last updated.

Offer useful views: All, Due soon, Overdue, Completed. Filters and counts must derive from data.

A calendar-like monthly view is optional only if it can be implemented accessibly without introducing a heavy dependency. A well-designed due-date register is preferred over a decorative calendar.

## 5.4 Operational rules

- Overdue = due date is before the defined reference date and status is not Completed/Cancelled.
- Due soon = due date is within the chosen window and status is still open.
- Completed and Cancelled items must not appear in overdue counts.
- A displayed relative status must be derived from a single documented reference date, not the visitor's machine time, so deterministic screenshots/tests are stable.
- Keep original due dates and show changes in demo history if date editing is demonstrated.

# 6. Module B — Approval Center

Build the existing `/approvals` route as an executive-grade review queue.

## 6.1 Approval queue

Include:

- Pending, approved, rejected, and returned/request-changes views if supported by the model.
- Search by request, entity, requester, or change type.
- Filters for status, type, entity, requester, priority, and age.
- Sorting and pagination.
- Age / submitted date and decision deadline when applicable.
- Clear empty and no-result states.

Seed realistic synthetic requests such as:

- Asset valuation update.
- Ownership record amendment.
- Entity profile update.
- Document classification/metadata change.
- Obligation date change.

Do not introduce real financial transaction approvals or movement of funds.

## 6.2 Approval detail

Show:

- Request ID and status.
- Requester and submitted date.
- Related entity/asset/document.
- Change type and reason.
- Before / proposed values in a clear comparison.
- Supporting references.
- Reviewer guidance / comments sample.
- Decision history from synthetic fixtures.
- Explicit demo-only decision notice.

## 6.3 Demo decision interaction

Approve, reject, or request changes may update an in-memory demo state only.

Before a decision, require an appropriate confirmation step and a reason/comment where relevant. After the local interaction:

- Present `Demo decision recorded in this session only — not persisted`.
- Update the current queue/detail view consistently.
- Do not claim an immutable audit event was written.
- Do not claim notification was sent.
- Do not claim the user is genuinely authorized to approve.

Make clear that real maker-checker authorization, concurrency control, durable approvals, and immutable records require Workstream 4.

# 7. Module C — Reports

Build `/reports` as a report catalogue and reporting workspace.

## 7.1 Report catalogue

Include a curated set of useful report types using the existing WS1/WS2/WS3 synthetic data:

1. Consolidated Asset Summary.
2. Entity & Ownership Structure.
3. Asset Valuation Register.
4. Document Governance Status.
5. Operational Tasks & Obligations.
6. Approval Activity Summary.
7. Audit Activity Summary.

Each report definition should contain:

- Report title and purpose.
- Data coverage/source.
- Available date/reference period if applicable.
- Available filters.
- Last generated (clearly synthetic or seeded metadata; do not pretend a live scheduled job ran).
- Freshness/data limitations.

## 7.2 Report detail and generation

- Allow users to select supported filters and generate a report from existing selectors/repository data.
- Report totals must be derived from source records.
- Clearly label values as demonstration data.
- Display as-of/reference date, generation time, applied filters, and included data scope.
- Show warnings for unverified or stale records when relevant.
- Provide useful table/summary views instead of a page full of charts.

## 7.3 Export

Implement CSV export using native browser APIs if practical and safe, without adding a dependency.

CSV must:

- Contain only the records in the selected scope/filter.
- Include report name, demonstration-only disclosure, reference/as-of date, and column headers.
- Escape commas, quotes, and newlines correctly.
- Use deterministic, safe filenames.
- Avoid exporting fields that are not displayed/authorized in the current demo scope.

A print-friendly report view may be included. Do not add a PDF library unless required and approved; PDF can be deferred. Do not present a fake download button.

# 8. Module D — Audit & Activity

Build `/audit` as a read-only synthetic audit explorer.

## 8.1 Audit event model

Use typed fields such as:

- Event ID.
- Timestamp.
- Actor/display identity.
- Action/category.
- Target type and target ID/name.
- Related entity/workspace.
- Summary.
- Result/status where appropriate.
- Source or context metadata when available.

Do not include actual secrets, credentials, document contents, or unnecessary sensitive personal information in event payloads.

## 8.2 Explorer experience

- Search by actor, action, target, and event summary.
- Filter by event category, actor, target type, status, and date range as supported.
- Sort newest/oldest.
- Paginate or use a sensible bounded list.
- Event detail view showing the synthetic event metadata.
- Clear read-only and demo-only indicators.
- Export filtered synthetic events to CSV only if implemented consistently with Reports.

Do not make audit events editable or deletable. Do not claim this client-side history is immutable or security-grade. State that durable server-side audit logging will be implemented in Workstream 4.

# 9. Module E — Administration

Build `/administration` as a polished workspace administration view, with honest demo boundaries.

Include:

1. Workspace profile / organization identity.
2. Members directory using synthetic member records.
3. Role catalogue (Principal, Workspace Admin, Finance Controller, Asset Manager, Operations Manager, Advisor, Auditor as relevant).
4. Role-permission matrix across Overview, Assets, Entities, Documents, Operations, Approvals, Reports, Audit, and Administration.
5. Integration status panel showing planned/unconfigured integrations honestly.
6. Environment / workspace metadata suitable for a demo.
7. Security posture checklist that differentiates implemented UI controls from backend controls still pending.

Rules:

- Role matrix is a design reference only; no real authorization exists in this workstream.
- Do not implement fake invite, deactivate, password-reset, MFA-enrollment, or permission-save operations.
- Controls that require backend must open a clear explanation that implementation is planned for Workstream 4, rather than showing false success.
- Do not expose secrets or internal connection details.

# 10. Navigation and cross-module consistency

- Integrate the modules into existing navigation without duplicating or renaming established routes.
- Ensure active navigation state and breadcrumbs are correct.
- Link related records where appropriate: task → entity/asset/document; obligation → entity/document; approval → source record; report → source module; audit event → target record.
- Avoid dead links. When a linked target does not exist, provide a clear unavailable/archived state.
- Reuse common filters, data-table, sheet, badge, notice, and state primitives.
- Ensure consistent date, currency, percentage, and status formatting using existing formatters where possible.

# 11. Data and selector implementation

Extend the domain model with suitable typed interfaces, for example:

- `OperationalTask`
- `OperationalObligation`
- `ApprovalRequest`
- `ApprovalDecision` / `ApprovalHistoryEntry`
- `ReportDefinition` / `ReportRunPreview`
- `AuditEvent`
- `WorkspaceMember`
- `WorkspaceRole`
- `PermissionMatrixEntry`

Use names consistent with existing source conventions; these names are examples, not a requirement to duplicate existing concepts.

Fixtures should be realistic but not excessive. Aim for enough variety to demonstrate all states and filters:

- Around 25–35 operational tasks.
- Around 15–20 obligations.
- Around 12–18 approval requests across statuses and change types.
- Around 40–60 synthetic audit events.
- Around 6–10 workspace members with distinct roles.

All references to entities, assets, and documents must point to valid existing fixture records. Validate referential integrity in tests or selectors.

Use one deterministic `asOfDate`/reference timestamp in fixtures/config so status counts and screenshots do not drift by machine clock. Keep all calculations pure and unit-testable where practical.

Extend the existing async repository interface for read operations. For local demo interactions, keep state isolated in the relevant client component and mark it ephemeral. Do not pretend local state is persisted by the repository.

# 12. Required states and UX completeness

Every module must have intentional:

- Loading state.
- Error state with a real retry behavior where applicable.
- Empty state.
- No-results state after filters.
- Demo/permission limitation state where relevant.
- Disabled or unavailable state for backend-dependent controls.

Do not add controls that appear enabled but do nothing. If a control is intentionally unavailable, explain why in context.

# 13. Responsive and accessibility requirements

Test at 1440, 1280, 768, and 390 CSS pixels.

- No page-level horizontal overflow.
- Tables may use a deliberately contained horizontal scroller only where necessary; it must not force the entire page wider.
- Filters must collapse gracefully on small screens.
- Detail sheets must fit mobile viewports.
- Ownership/asset/document related record links must remain keyboard-operable.
- Every dialog/sheet must trap focus, close on Escape when appropriate, and restore focus to the opener.
- Use semantic table captions or accessible names.
- Sortable columns must expose sort state.
- Status is never color-only.
- Respect reduced motion.
- Aim for WCAG 2.2 AA patterns; do not claim formal conformance without a complete audit.

# 14. Automated testing and final quality gates

Preserve all existing 51 tests. Do not delete, weaken, skip, or loosen WS1/WS2 assertions just to make the suite pass.

Add focused Playwright tests for:

**Operations**
- Route and heading integrity.
- Task search/filter/sort/pagination.
- Task detail open/close and focus restoration.
- Demo status interaction is visibly marked non-persistent.
- Obligation due/overdue/complete counts and filters.

**Approvals**
- Queue filters and details.
- Before/proposed comparison.
- Confirmation and demo-only decision interaction.
- No false persistence/notification claim.

**Reports**
- Report selection and filters.
- Values derived from data.
- CSV export contents, quoting/escaping, and demo disclosure.

**Audit**
- Search/filter/sort and read-only detail.

**Administration**
- Role matrix accessible and demo-only notice visible.
- Backend-dependent controls do not show false success.

**Responsive/accessibility**
- No page overflow at 1440/1280/768/390.
- Mobile navigation regression.
- Keyboard interaction and focus restoration for all new dialogs/sheets.
- Single `h1` and main landmark per route.

Run all final checks against the final code, not an earlier intermediate state:

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm build`
4. `pnpm exec playwright test`
5. `pnpm audit`
6. Production runtime smoke tests against `next start`.

If a command fails, diagnose and fix the underlying cause. Do not report a pass unless it was actually executed. Record environment-related failures transparently.

# 15. Screenshots and report

Create screenshots under `docs/screenshots/` using the existing naming convention, with `ws3-` prefix. Include at least:

- Operations overview desktop and mobile.
- Task register desktop and mobile.
- Obligation register or view desktop.
- Approval queue desktop.
- Approval detail with demo notice.
- Reports catalogue/detail and one export confirmation/view.
- Audit explorer desktop.
- Administration role matrix desktop and mobile.

Create `docs/WORKSTREAM-3-IMPLEMENTATION-REPORT.md` including:

1. Executive summary.
2. Preflight findings.
3. Features delivered per module.
4. Domain types, fixtures, selectors, and repository changes.
5. Interactions that work vs. deferred backend capabilities.
6. Dependency changes and reasons.
7. Accessibility/responsive findings.
8. Commands run and exact results.
9. Screenshots and paths.
10. Known issues and technical debt.
11. Recommended Workstream 4 implementation order.

Update README only where necessary. Do not rewrite unrelated documentation.

# 16. Workstream completion and stop condition

Workstream 3 is complete only when:

- All five modules are coherent and usable with synthetic data.
- Cross-module references resolve correctly.
- No fake backend/security/persistence claims exist.
- All 51 existing tests still pass and new tests pass.
- Lint, typecheck, build, audit, and production smoke pass.
- Responsive and keyboard checks pass at the specified viewports.
- Screenshots and implementation report are present.

After completing the report, **STOP**. Do not start Workstream 4, configure Neon, add authentication, create storage buckets, deploy, or create external accounts. Wait for review.

---

## Execution instruction

Execute this workstream as one coordinated batch to reduce repeated context loading and token usage. Plan the module boundaries once, reuse existing components and data patterns, then implement and test the complete scope. Do not create one new analysis cycle or prompt per small feature. However, preserve the internal quality gates: if a foundational regression appears, fix it before proceeding with dependent modules.

Do not sacrifice correctness, accessibility, security honesty, or visual quality to save credits. Use HIGH reasoning by default; escalate to MAX only when a specific difficult blocker cannot be resolved efficiently otherwise.
