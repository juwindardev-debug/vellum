# VELLUM — WORKSTREAM 2
## Entity & Document Intelligence

**Execution mode:** Consolidated workstream  
**Model guidance:** DeepSeek V4.1 Flash, HIGH reasoning by default; use MAX only for a specific unresolved blocker.  
**Project status at entry:** Workstream 1 is complete and reviewed by the product owner.  
**Scope:** Entity Directory, Entity Detail, Ownership Intelligence, Document Vault, Document Preview experience, and demo permission presentation.  
**Explicitly out of scope:** real authentication, backend APIs, database, real uploads, persistent document storage, actual access enforcement, approval engine, operations, reports, deployment.

---

## 0. Mandatory preflight — preserve the existing application

Before changing files:

1. Inspect the current repository, `package.json`, `pnpm-lock.yaml`, source conventions, existing route structure, design tokens, UI primitives, navigation configuration, data contracts, fixtures, selectors, repository seam, and Playwright setup.
2. Read these project documents if present:
   - `docs/WORKSTREAM-1-IMPLEMENTATION-REPORT.md`
   - `docs/reference/KRYPTONCODE-G2-DESIGN-BRIEF.md`
   - `docs/architecture/G3-TECHNICAL-ARCHITECTURE-DECISION.md`
   - the approved PRD for VELLUM
3. Inspect the existing `/overview` and `/portfolio` implementation. Reuse existing components, formatters, domain types, fixture conventions, status patterns, and repository seam wherever appropriate.
4. Do not rebuild or restyle Workstream 1. Do not replace existing design tokens. Do not make broad dependency upgrades.
5. Confirm the current branch and working tree. Never overwrite or discard unrelated user changes. If the working tree contains unexpected uncommitted changes, preserve them and report the finding before proceeding.
6. Do not repeat analysis that is already documented. Record only decisions or discoveries that materially affect Workstream 2.

## 1. Product intent and quality bar

VELLUM is a premium Private Office & Holdings Intelligence Platform. Its experience should feel like an institutional workspace for principals, directors, controllers, asset managers, and external advisors—not a generic fintech dashboard.

Preserve the established visual language:

- Deep forest, warm ivory, muted brass, charcoal, and existing semantic colors.
- DM Serif Display for restrained editorial moments; DM Sans for UI and data.
- Clear hierarchy, disciplined spacing, restrained borders, subtle elevation.
- High information density where it improves work, with generous whitespace where it improves comprehension.
- Purposeful motion only; respect `prefers-reduced-motion`.
- Consistent existing buttons, badges, cards, form controls, page headings, skeletons, empty/error states, and app shell.
- Do not introduce gradients, decorative glassmorphism, oversized KPI-card grids, excessive rounded cards, generic purple/blue AI aesthetics, emoji UI icons, or meaningless charts.

All records must be visibly identified as synthetic demonstration data. Never present this application as connected to real client records, legal registries, custodians, banks, or document repositories.

## 2. Workstream structure

Complete the following phases in this one workstream. Do not ask for approval between every small phase. Continue through all phases if each internal gate passes. Stop and report if a gate fails for a material reason.

### Phase A — Domain model and synthetic fixtures

Extend the existing typed data contracts and fixtures. Avoid duplicate models and avoid breaking Workstream 1 selectors or routes.

#### Entity domain

Create or extend typed models for:

- Legal entity: id, display name, legal name, entity type, registration identifier (synthetic/masked), jurisdiction, incorporation date, status, parent/relationship metadata where appropriate, primary contact label (synthetic), reported currency, and timestamps.
- Ownership relationship: id, owner party id/type, owned entity id, direct ownership percentage, effective-from/effective-to dates, relationship type, and verification status.
- Owner party: support both a legal entity and a synthetic individual/principal as an ownership party; do not incorrectly model every shareholder as a company.
- Entity activity/history: a small immutable sample of material events, clearly marked as demonstration data.

Ownership must distinguish direct from indirect holdings. Do not silently calculate or display an indirect percentage unless the calculation is deterministic and documented. If indirect ownership is calculated, show the path and method. Do not add percentages on edges in a way that implies they are additive across unrelated shareholders.

Create a coherent synthetic group with approximately 8 legal entities and a small number of synthetic owner parties. Use realistic but fictional names and jurisdictions. Include multiple entity types and at least one multi-level ownership chain so the graph demonstrates meaningful hierarchy. All registration numbers, dates, values, and people must be invented demonstration data.

#### Document domain

Create or extend typed models for:

- Document record: id, title, document category, document type, file name, extension/MIME family, size, version label, entity relation, optional asset relation, issue date, expiry date, uploaded/recorded date, last updated date, document status, classification, access-scope label, owner/recording party, source label, and synthetic-preview availability.
- Document version metadata: version id, document id, version label, recorded date, recorded-by label, change summary, and status. Keep version records append-only in the demo model.
- Document link: document-to-entity and document-to-asset relationships.
- Document category and status unions should be explicit TypeScript types, not arbitrary strings.

Create a coherent synthetic set of roughly 20–30 records across legal, ownership, property, financial, insurance, contract, and compliance categories. Include current, expiring-soon, expired, in-review, and archived examples. Link records to the entities created above and to the existing Workstream 1 asset fixtures when relevant. Ensure counts shown in UI are derived from selectors, never separately hardcoded.

#### Data architecture

- Keep the existing repository seam and async read pattern.
- Add typed read functions for entity directory, entity detail, ownership relationships, document directory, and document detail.
- Keep demo fixtures deterministic.
- Keep selectors pure and unit-testable where the repository already follows that pattern.
- Do not introduce localStorage or pretend persistence. Any interaction that changes demo-only state must be labelled as temporary/in-memory and must not claim durable saving.
- Do not connect a database, API, authentication provider, or object storage in this workstream.

### Phase B — Entity Directory and Entity Detail

Implement the Entities route as a real demonstration interface, not a placeholder.

#### Entity Directory requirements

- Search by legal/display name, entity type, jurisdiction, and registration label.
- Filters for entity type, jurisdiction, and status.
- Sorting and pagination using the existing TanStack Table v8 already installed in the project.
- Column visibility only if it is useful and consistent with the Asset Register pattern.
- Useful columns: Entity, Type, Jurisdiction, Direct Parent / Ownership Context, Status, Last Updated.
- Clear filter action and honest empty state.
- Clicking a row opens the entity detail experience.
- Preserve URL and navigation behavior where the existing app pattern supports it.

#### Entity Detail requirements

Use a well-structured detail page or side panel consistent with the Asset detail panel pattern. Include:

- Entity identity and status.
- Entity type, jurisdiction, incorporation date, masked synthetic registration reference.
- Direct owners / shareholders and direct ownership percentages.
- Owned subsidiaries and direct ownership percentages.
- A clear distinction between direct ownership and any calculated indirect ownership.
- Related assets from Workstream 1 fixtures.
- Related documents from the Workstream 2 fixtures.
- Recent entity history/activity.
- Data source and verification/freshness indicators.

All displayed figures must be derived from the same typed dataset/selectors. Never invent relationships only for the detail panel.

### Phase C — Ownership Intelligence Graph

Use React Flow (`@xyflow/react`) for the ownership graph, not a hand-built decorative diagram.

Library decision:

- Prefer the mature `@xyflow/react` 12.x stable line (pin an exact compatible version, currently expected `12.12.1`) for this workstream. The 13.x major line is very recent and introduces broad API changes; do not upgrade to it merely because it is the newest tag. If repository/package compatibility makes 12.x unsuitable, document the issue and evaluate the stable 13.x migration deliberately rather than guessing.
- Verify the exact installed package version, React peer compatibility, and relevant official migration documentation before installation.
- Import React Flow base CSS in the global stylesheet after Tailwind CSS v4 import, following the package's official setup instructions. Avoid duplicate or conflicting CSS imports.
- Keep the React Flow graph inside a client component; keep data loading and ownership calculations in server-side/reusable data layers where possible.

Graph requirements:

- Custom VELLUM-styled legal-entity and owner-party nodes; do not use default demo node styling.
- Show entity name, entity type, jurisdiction, and status in a compact readable node.
- Label each ownership edge with the direct percentage and relationship context.
- Use deterministic, readable positions and avoid overlapping nodes/edges. Do not add a layout dependency unless the actual graph complexity requires it.
- Add fit-to-view, zoom controls, pan, selected-node details, and a clear legend.
- Use subtle visual emphasis for the selected node and its ownership path; avoid animated edges and excessive motion.
- Provide a list/table alternative containing the same ownership information. The list alternative is mandatory for mobile and accessibility; do not force users to operate a large graph on a narrow screen.
- On small screens, default to the list view and offer the graph as an optional wider canvas only if it remains usable.
- The graph is read-only in this workstream. Disable node connection, editing, deletion, and drag-to-change-ownership interactions. Panning/zooming/selecting are allowed.
- Provide accessible keyboard and screen-reader support. Keep nodes and edges focusable, configure meaningful ARIA labels in Bahasa Indonesia or the application's selected UI language, and ensure the ownership list conveys equivalent information. React Flow keyboard support must not be disabled.
- Add tests for selecting a node, keyboard focus, fit view/controls where testable, and the equivalence of graph data and list data.

Do not display a graph without a clear explanation of what each edge direction and percentage means.

### Phase D — Document Vault

Implement the Documents route as a credible document-governance workspace using synthetic metadata only.

#### Document directory

- Search by title, file name, entity, asset, and category.
- Filters: category, entity, status, classification/access-scope label, expiry window.
- Sort by title, entity, recorded date, expiry date, and last updated.
- Show document title/type, linked entity, optional linked asset, status, expiry/recorded date, version, and classification/access label.
- Make overdue/expiring states clear with text labels plus icons/dots; never rely on color alone.
- Include a compact summary for total records, expiring soon, expired, in review, and archived, all derived from fixtures.
- Include useful saved-view style shortcuts only if they actually filter the current list; avoid fake controls.

#### Document detail and preview

- Selecting a row opens a detail drawer/panel or dedicated detail view consistent with existing VELLUM patterns.
- Display metadata, linked entities/assets, expiry, classification, source, version history, and access-scope description.
- Build a polished synthetic content preview for a few document types using structured sample content. Every preview must carry a visible `SAMPLE DOCUMENT / SYNTHETIC DATA` indicator.
- Do not fabricate actual binary documents, signed records, or official legal certificates.
- Do not claim that a file has been downloaded or uploaded if no file operation occurred.
- Do not install a heavy PDF viewer in this workstream just to decorate a preview. Use a native, accessible document-detail preview for synthetic sample content. Evaluate React-PDF later, when real private file storage and signed URLs are implemented in Workstream 4.

#### Upload and storage affordance

- Do not implement real file upload, storage, virus scanning, signed URL generation, or download in Workstream 2.
- If an Upload button is shown, it must open an honest explanatory dialog stating that secure upload/storage becomes available after Workstream 4 (Neon Object Storage + server-side authorization). Do not show a fake success toast.
- Prefer a clearly labelled `Storage integration planned for Workstream 4` notice over a dead or misleading button.

#### Version history

- Display a read-only version timeline/table from synthetic fixtures.
- Clearly distinguish current version from prior versions.
- Do not allow edits to a historical version.

### Phase E — Permission presentation (not enforcement)

The UI may display access classifications and intended access scopes, for example:

- Internal
- Confidential
- Restricted

It may explain intended role access for Principal, Administrator, Finance Controller, Asset Manager, External Advisor, and Auditor.

Critical limitation:

- This workstream has no authentication or server-side authorization.
- Do not claim that documents are actually protected by role-based permissions yet.
- Do not use client-side role switching as a substitute for security.
- If a role-preview control is implemented, label it `Demo preview only — not an access-control boundary` and make clear it only previews the intended experience.
- Actual access enforcement, workspace isolation, signed URLs, and audit-backed document access belong to Workstream 4.

### Phase F — Visual quality and responsive behavior

- Match all components to existing VELLUM design tokens and primitives.
- Entity and document tables should feel related to the Asset Register without being identical clones.
- Ownership graph should look like an institutional ownership map, not a generic workflow editor.
- Document Vault should feel like a curated governance archive, not a generic file manager.
- Use Lucide icons consistently.
- Use Motion only for purposeful transitions already consistent with the project; preserve reduced-motion behavior.
- Ensure empty, error, loading, no-results, and permission-information states exist where relevant.
- Ensure no dead actions. Any unavailable capability must be clearly explained.
- Responsive targets: 1440, 1280, 768, and 390 CSS pixels. No page-level horizontal overflow. A contained, explicitly labelled graph canvas may scroll/pan within its own boundary when necessary.
- Keyboard navigation, visible focus, focus restoration for dialogs/drawers, labelled filters, semantic headings, and screen-reader labels are mandatory.

### Phase G — Regression, QA, and report

Add new committed tests to the existing Playwright suite. Do not remove or weaken existing Workstream 1 tests.

Minimum test coverage:

1. Entity directory route, single H1, main landmark.
2. Entity search and filters.
3. Entity sorting/pagination if implemented.
4. Opening and closing entity detail; Escape and focus restoration.
5. Ownership graph node selection.
6. Ownership graph keyboard navigation and accessible list alternative.
7. Ownership percentage labels match the underlying relationships.
8. Document directory search and filters.
9. Document status and expiry labels.
10. Document detail preview shows synthetic-data warning.
11. Upload affordance never reports a false success and clearly says storage is deferred.
12. Document version history renders correctly.
13. Responsive checks at 1440/1280/768/390.
14. No console errors on production runtime for the new routes.
15. Existing Workstream 1 tests remain green.

Run:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm exec playwright test`
- `pnpm audit`
- Production runtime smoke tests for `/entities` and `/documents`

Capture screenshots:

- Entities directory @ 1440 and 390.
- Ownership graph @ 1440.
- Ownership list alternative @ 390.
- Entity detail @ 1440.
- Documents directory @ 1440 and 390.
- Document detail/preview @ 1440.

Create:

`docs/WORKSTREAM-2-IMPLEMENTATION-REPORT.md`

Report must include:

- Summary of modules delivered.
- Data model and fixture decisions.
- Library/version decisions and licenses.
- File changes.
- Interactions delivered vs intentionally deferred.
- Accessibility and responsive findings.
- Test commands and actual results.
- Security limitations (no real auth/storage/access enforcement).
- Screenshots and paths.
- Known issues and a recommendation for Workstream 3.

## 3. Definition of Done

Workstream 2 is complete only when:

- Entity Directory and Entity Detail are real, navigable interfaces backed by typed synthetic data.
- Ownership Graph and accessible list alternative show the same relationship dataset.
- Direct ownership percentages and relationship direction are unambiguous.
- Document Vault supports search/filter/sort and useful status/expiry views.
- Document detail includes metadata, related records, version timeline, and labelled synthetic preview.
- No UI claims that secure uploads, persistent storage, real permission enforcement, or real documents exist.
- All new and existing automated tests pass.
- Lint, typecheck, build, and audit pass.
- Responsive and accessibility checks are reported honestly.
- Implementation report and screenshots are committed under the project docs.

## 4. Strict scope boundaries

Do NOT:

- Build the Operations, Approvals, Reports, or Administration modules.
- Implement actual authentication or authorization.
- Connect Neon or Drizzle.
- Implement private object storage or signed URLs.
- Implement real upload/download.
- Add AI document extraction or AI summaries.
- Add bank/custodian integrations.
- Deploy the application.
- Replace existing Workstream 1 architecture.
- Install libraries without a concrete requirement.
- Claim formal WCAG certification or enterprise security certification.

Complete Workstream 2 in one efficient execution, use internal quality gates, avoid repeated repository analysis, and stop after the report is written. Do not begin Workstream 3.
