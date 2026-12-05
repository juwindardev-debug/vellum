# VELLUM — Workstream 2 Implementation Report

**Workstream:** Entity & Document Intelligence
**Scope delivered:** Entity Directory, Entity Detail, Ownership Intelligence Graph
(React Flow) + accessible list alternative, Document Vault, Document Detail &
synthetic preview, Version History & document governance UI, and demo permission
presentation.
**Explicitly NOT implemented:** real authentication/authorization, backend APIs,
database, real uploads, persistent storage, access enforcement, approval engine,
operations, reports, deployment. All records are **synthetic demonstration data**.

---

## 1. Summary of modules delivered

| Module | Delivered |
|---|---|
| **Entity Directory** (`/entities` → Directory) | Search (name/legal name/type/jurisdiction/registration), type + jurisdiction + status filters, sortable columns, pagination, column visibility, honest empty state, row → detail. |
| **Entity Detail** | Side sheet: identity/status, type, jurisdiction, incorporation date, masked registration, direct owners + percentages, effective ownership **with path**, owned subsidiaries, related assets (WS1), related documents (WS2), entity history, source/freshness. |
| **Ownership Intelligence Graph** (`/entities` → Ownership → Graph) | React Flow with custom VELLUM nodes/edges, direct-% edge labels, fit-to-view/zoom/pan, selected-node contextual panel + path emphasis, legend, read-only. |
| **Accessible Ownership List** (Ownership → List) | Semantic table conveying the same 11 relationships; **default view on mobile**. |
| **Document Vault** (`/documents`) | Search (title/file/entity/asset/category), category/entity/status/classification/expiry-window filters, sortable columns, summary tiles, working saved-views, expiry/status labels (text + icon), row → detail. |
| **Document Detail & Preview** | Metadata, linked entity/asset, expiry banner, classification + access scope, **read-only version history**, and a native **SAMPLE DOCUMENT / SYNTHETIC DATA** preview for 5 document types. |
| **Upload affordance** | Honest explanatory dialog — states storage arrives in Workstream 4; never reports a fake success. |
| **Permission presentation** | Classification + intended access-scope labels, intended role-access reference, and an explicit `Demo preview only — not an access-control boundary` notice. |

## 2. Data model & fixture decisions

**Extended `src/lib/data/types.ts`** (WS1 contracts preserved):
- `Entity` enriched with `legalName`, `registrationRef` (masked), `incorporationDate`, `primaryContact`, `currency`, `updatedAt`. `ownershipPercent` is now documented as the **direct** edge stake (not a roll-up).
- New: `OwnerParty` (individual), `OwnershipRelationship` (direct edges: owner party, owned entity, `directPercent`, `relationshipType`, effective dates, verification), `EntityHistoryEvent`.
- Document domain: `DocumentRecord`, `DocumentVersion` (append-only), explicit unions for `DocumentCategory`, `DocumentStatus`, `DocumentClassification`, `DocumentPreviewKind`.

**Fixtures (`src/lib/data/fixtures.ts`, deterministic):**
- **8 legal entities** across 2 jurisdictions with a genuine **multi-level chain**: Principal (individual) → Aurelia Capital → {Property, Industrial, Ventures} → {Meridian, Senayan, Hospitality, North Quay}. Two synthetic individual owner parties (principal + a family-office co-investor holding minority positions).
- **11 ownership relationships** (direct only). Indirect/effective ownership is **derived**, never stored as a misleading additive number.
- **24 document records** across Legal/Ownership/Property/Financial/Insurance/Contract/Compliance, spanning current / expiring-soon / expired / in-review / archived, linked to entities and (where relevant) WS1 assets. Version history generated per record.

**Ownership rules (documented in `src/lib/data/ownership.ts`):**
- Edge percentages are **direct** and are **never summed across unrelated shareholders**.
- **Effective ownership** = product of direct percentages along the path from the principal (DFS), returning the path so the UI shows exactly how it was derived. Unrelated shareholders do not affect it.

**Derivation & seam:**
- `ownership.ts` (effective-ownership map, direct owners/subsidiaries, graph + list builders with deterministic node positions), `entities.ts` (entity rows, options, related assets/docs), `documents.ts` (status/expiry meta, summary counts, classification meta, role-access reference). All pure.
- `repository.ts` extended with async read functions: `getEntities`, `getEntityById`, `getOwnerParties`, `getOwnershipRelationships`, `getEntityHistory`, `getDocuments`, `getDocumentById` — the same seam that Workstream 4 will back with Neon + Drizzle.

**Counts are derived** from selectors (directory totals, document summary tiles, saved-view counts) — never hardcoded in components.

## 3. Library / version decisions & licenses

| Package | Version | License | Why |
|---|---|---|---|
| **@xyflow/react** | **12.12.1** (pinned) | MIT | Ownership graph. Chose the mature **12.x** stable line per the brief; the 13.x major is very recent with broad API changes. Verified React peer `>=17` (compatible with React 19.3). |
| @tanstack/react-table | 8.21.3 (existing) | MIT | Reused for Entity Directory & Document Vault via a shared `DataTable`. |
| recharts | 3.11.3 (existing) | MIT | Not used in WS2 (no new charts needed). |
| @radix-ui/react-dialog | existing | MIT | Underlies the shared `Sheet` (detail panels) and the upload dialog. |

**React Flow CSS:** imported once in `src/app/globals.css` right after `@import "tailwindcss"` (`@import "@xyflow/react/dist/style.css";`), per official setup. No duplicate/conflicting imports. React Flow lives entirely in a client component; all data + ownership math stay in the server/reusable data layer.

No other libraries were added.

## 4. File changes

**Created — data layer**
```
src/lib/data/ownership.ts      # effective ownership, graph + list builders, labels
src/lib/data/entities.ts       # entity rows/options, related assets/docs
src/lib/data/documents.ts      # status/expiry meta, summary, classification, roles
```
**Created — UI primitives (reusable)**
```
src/components/ui/data-table.tsx   # TanStack v8 shell: sort/paginate/columns/empty
src/components/ui/sheet.tsx        # accessible right-side Radix Dialog panel
src/components/ui/segmented.tsx    # accessible view toggle (aria-pressed)
```
**Created — Entities & Ownership**
```
src/components/entities/entity-directory.tsx
src/components/entities/entity-detail-panel.tsx
src/components/entities/ownership-node.tsx
src/components/entities/ownership-edge.tsx
src/components/entities/ownership-graph.tsx
src/components/entities/ownership-list.tsx
src/components/entities/entities-workspace.tsx
```
**Created — Documents**
```
src/components/documents/document-directory.tsx
src/components/documents/document-detail-panel.tsx
src/components/documents/document-preview.tsx
src/components/documents/upload-dialog.tsx
src/components/documents/documents-workspace.tsx
```
**Created — routes / states**
```
src/app/(workspace)/entities/loading.tsx, error.tsx
src/app/(workspace)/documents/loading.tsx, error.tsx
```
**Created — tests & artifacts**
```
tests/entities.spec.ts
tests/documents.spec.ts
tests/ws2-responsive.spec.ts
docs/screenshots/ws2-*.png (8)
docs/WORKSTREAM-2-IMPLEMENTATION-REPORT.md (this file)
```
**Modified**
```
src/lib/data/types.ts        # entity enrichment + ownership/document contracts
src/lib/data/fixtures.ts     # 8 entities, owner parties, ownership, history, 24 docs
src/lib/data/repository.ts   # WS2 read functions
src/app/globals.css          # React Flow base CSS import
src/app/(workspace)/entities/page.tsx    # placeholder -> real workspace
src/app/(workspace)/documents/page.tsx   # placeholder -> real vault
playwright.config.ts         # local retries=1, workers=2 (headless-Chrome launch stability)
package.json / pnpm-lock.yaml  # @xyflow/react@12.12.1
```
Workstream 1 components, tokens, selectors and routes were **not** rebuilt or restyled.

## 5. Interactions delivered vs. intentionally deferred

**Delivered (functional, synthetic data):** directory search/filter/sort/pagination/column-visibility; row → detail sheet (Escape + focus restoration); graph node selection + path emphasis + zoom/fit/pan; graph↔list switch; document search/filter/saved-views/status+expiry labels; document detail with version history + synthetic preview; upload explanatory dialog.

**Intentionally deferred (clearly labelled, never faked):** real upload/download (dialog says Workstream 4, "No file was uploaded"); persistent storage; signed URLs; authentication/authorization and any real access enforcement ("Demo preview only — not an access-control boundary"); editing historical versions (read-only); real PDF rendering (native synthetic preview only).

## 6. Accessibility & responsive findings

- **Responsive:** 0 page-level horizontal overflow on `/entities` and `/documents` at **1440 / 1280 / 768 / 390** (automated). The ownership graph is a contained canvas (fits, no page overflow); on mobile the **list alternative is the default** and the graph is opt-in.
- **Keyboard:** nodes are focusable/keyboard-navigable (React Flow keyboard support not disabled); graph → list switch, filters, and sortable headers are operable; detail sheets trap focus, close on Escape, and **restore focus to the triggering control** (fixed a real focus-restoration bug via stable `data-focus-return` re-query, since table re-renders re-create trigger nodes).
- **Screen readers:** semantic tables (list alternative has a `<caption>`), `aria-pressed` on segmented/saved-view toggles, `aria-sort` on sortable headers, `role="group"` + descriptive `aria-label` on the graph, labelled filters, single `h1` per page, `main` landmark.
- **Status not colour-only:** every status/expiry/classification uses a text label (+ dot/icon).
- **Contrast (targeted pairs, AA):** graph labels 11.84/5.17, principal-on-forest 13.19, edge % 8.11, preview body 7.83, brass ribbon 4.92, danger banner 5.86 — all pass. (Not a formal full audit.)
- **Reduced motion:** inherited global `prefers-reduced-motion` guard; React Flow/panel motion is subtle and disabled under reduced motion.
- **Graph equivalence:** automated test asserts graph edge % labels **equal** the accessible list percentages (11 each).

## 7. Test commands & actual results (all run on final code)

| Command | Result |
|---|---|
| `pnpm run lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm run typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm run build` (Next 16.5 Turbopack) | **PASS** — 14/14 static routes |
| `pnpm exec playwright test` | **PASS — 51/51** (WS1 31 + WS2 20) |
| `pnpm audit` | **No known vulnerabilities found** |
| Prod runtime smoke (`next start`) | `/entities` 200, `/documents` 200, `/overview` 200, `/portfolio` 200, `/dev/design-system` **404** (dev-only gate intact); **0 console errors** on WS2 routes |

**New WS2 test coverage (20 tests):** entity directory route/single-H1/main landmark; search; type+jurisdiction filters; sorting; entity-detail open/close + Escape + focus restore; graph node count + edge-% labels + controls + legend; node selection contextual panel; graph↔list percentage equivalence; node keyboard focus + list caption; document directory route; search; saved views + status filters; status/expiry text labels; document detail synthetic warning + version history + role access + read-only; upload affordance (no false success, states Workstream 4); plus responsive overflow on WS2 routes at all four widths and mobile-defaults-to-list.

> Note: this Windows dev environment intermittently crashed headless Chrome at launch under parallel load (a machine/resource condition, not app logic). Mitigated by local `retries: 1` + `workers: 2`; the final run is 51/51 green. WS1 tests were not weakened.

## 8. Security limitations (explicit)

- **No authentication or authorization.** Classifications (Internal/Confidential/Restricted) and access scopes are **labels of intent**, not enforced controls. The UI states `Demo preview only — not an access-control boundary`.
- **No real documents or binaries.** Previews are structured synthetic samples marked `SAMPLE DOCUMENT / SYNTHETIC DATA`; nothing is downloadable, and the upload dialog states no file is uploaded.
- **No storage / signed URLs / object store.** Deferred to Workstream 4 (Neon Object Storage + server-side authorization), as labelled throughout.
- **No database/API.** All data is deterministic fixtures behind the repository seam. No secrets, no external calls.

## 9. Screenshots (`docs/screenshots/`)

| File | View |
|---|---|
| `ws2-1440-entities-directory.png` | Entities directory @ 1440 |
| `ws2-390-entities-directory.png` | Entities directory @ 390 |
| `ws2-1440-ownership-graph.png` | Ownership graph (selected node + path) @ 1440 |
| `ws2-390-ownership-list.png` | Ownership list alternative @ 390 |
| `ws2-1440-entity-detail.png` | Entity detail sheet @ 1440 |
| `ws2-1440-documents-directory.png` | Documents vault @ 1440 |
| `ws2-390-documents-directory.png` | Documents vault @ 390 |
| `ws2-1440-document-detail.png` | Document detail + synthetic preview @ 1440 |

## 10. Known issues & recommendation for Workstream 3

**Known issues / limitations**
- Graph node positions are hand-tuned deterministic coordinates (no layout dependency); adequate for 10 nodes, but a larger structure would warrant a layout pass.
- Effective ownership uses a single strongest path (DFS keeps the highest percentage path) — sufficient and documented for the demo; multi-path attribution is a future enhancement.
- Headless-Chrome launch flakiness on this Windows machine (see §7) — environmental; CI should build once and test against `next start`.
- Formal WCAG conformance not claimed (targeted contrast + keyboard checks only).

**Recommendation for Workstream 3**
1. Review Entity + Document modules screen-by-screen against this report before proceeding.
2. Proceed to **Workstream 3** (e.g. Operations / Approval Center / Reports per the roadmap), reusing `DataTable`, `Sheet`, `SegmentedControl`, the repository seam, and the status/synthetic-notice patterns established here.
3. Keep the deferred security items (auth, signed URLs, storage, real permissions) for **Workstream 4**, where the repository seam is swapped for Neon + Drizzle and object storage; the document metadata contracts already align with that target schema.

— **Stop after Workstream 2**, pending review. No Workstream 3 work has begun.
