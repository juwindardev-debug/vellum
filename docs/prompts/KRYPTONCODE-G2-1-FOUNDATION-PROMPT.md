# VELLUM — KryptonCode Execution Brief
## G2.1: Design Foundation + Application Shell

**Project:** VELLUM — Private Office & Holdings Intelligence Platform  
**Phase:** G2.1  
**Scope:** Design tokens, typography, foundational UI primitives, responsive application shell, sidebar navigation, header, and temporary route states.  
**Out of scope:** Business modules, real dashboard analytics, database, authentication, API integration, asset CRUD, document upload, approvals, reporting logic, and AI features.

---

## Copy the references into the workspace first

Place the two supplied reference files in:

```text
<project-root>/docs/reference/
├── vellum-g2-ui-concept.html
└── KRYPTONCODE-G2-DESIGN-BRIEF.md
```

Read both files before implementation. Treat the design brief as the written requirements and the HTML concept as a visual direction reference. The concept is not production code and must not be copied blindly. Extract the visual principles and implement them cleanly in the existing application architecture.

---

# MASTER PROMPT — G2.1

You are acting as a senior product designer and senior frontend engineer working on VELLUM for Juwantara Digital Studio (JDS). Build only G2.1: a production-minded design foundation and application shell. Do not implement the business modules yet.

## 1. Mandatory preflight — inspect before changing anything

1. Inspect the entire existing workspace, including package.json, lockfile, framework configuration, routing, styling, source structure, and existing components.
2. Read `docs/reference/KRYPTONCODE-G2-DESIGN-BRIEF.md` and inspect `docs/reference/vellum-g2-ui-concept.html`.
3. Identify the existing package manager from the lockfile. Do not introduce a different package manager.
4. Identify whether the project already uses Next.js App Router, TypeScript, and Tailwind CSS. If the repository is empty, scaffold the agreed stack using the current stable official tooling. If a project already exists, preserve its architecture and adapt without destructive migration.
5. Do not overwrite, delete, rename, or replace existing application files without first understanding their purpose.
6. Before implementation, provide a concise preflight report: detected stack, current structure, reference files found, implementation plan, dependencies to add, and any blockers. Then proceed with the scoped implementation; do not ask for approval for routine non-destructive work.

If either reference file is missing, do not claim to have read it. Continue only with the requirements in this prompt and clearly report the missing reference.

## 2. Product and visual direction

VELLUM is a premium private-office and holdings intelligence workspace. It is intended for principals, family-office directors, holding-company executives, controllers, asset managers, advisors, and auditors.

The interface must communicate:
- discretion and trust;
- operational clarity;
- financial and administrative precision;
- mature enterprise software quality;
- understated premium design rather than conspicuous luxury.

Visual direction: **Institutional Quiet Luxury / Editorial Enterprise**.

Use a light, warm interface as the default. Do not make the full application dark by default. A separate dark executive presentation mode may be considered in a later phase, not in G2.1.

### Palette direction

Create semantic CSS variables and reusable tokens. Start from this palette, adjusting slightly only when contrast or hierarchy requires it:

- Deep forest: `#1D342B`
- Forest hover: `#29483B`
- Warm ivory page background: `#F5F4EF`
- Main surface: `#FFFEFB`
- Secondary surface: `#F0EFE8`
- Primary text: `#202923`
- Secondary text: `#68736B`
- Subtle border: `#E4E2D9`
- Muted bronze accent: `#A88E67`
- Success: accessible muted green
- Warning: accessible muted amber
- Danger: accessible restrained red
- Info: accessible muted blue-gray

Do not use bronze for large blocks or ordinary body text. Reserve it for small accents and selected details. Semantic states must remain distinguishable without color alone.

### Typography

Use a refined editorial serif only for selected page titles or high-level brand moments, paired with a highly legible sans-serif for all interface text and data. Prefer `DM Sans` for interface/body and `DM Serif Display` for restrained display headings, with resilient fallbacks. Use tabular numerals for financial figures. Do not use serif typography for dense tables, forms, navigation, or labels.

If using remotely fetched fonts creates a build or deployment dependency risk, use a reliable local/system fallback and document the decision. Do not add arbitrary font packages.

### Layout principles

- Clear information hierarchy and deliberate whitespace.
- Consistent spacing scale and predictable alignment.
- Thin, subtle borders rather than excessive shadows.
- Small, controlled corner radii; avoid making every element a rounded card.
- Use cards only when they represent a meaningful grouped unit.
- Keep data-oriented surfaces calm and readable.
- Avoid ornamental gradients, glassmorphism, glowing borders, excessive blur, oversized decorative blobs, and decorative chart placeholders.
- Avoid generic AI dashboard composition where every section is a row of identical cards.

## 3. Design foundation to implement

Create a maintainable token layer for:

1. Brand and semantic colors.
2. Typography scale and font roles.
3. Spacing scale.
4. Border colors and widths.
5. Radius scale.
6. Elevation/shadow levels.
7. Focus ring.
8. Motion duration and easing tokens.
9. Container widths and responsive breakpoints.
10. Z-index layers for app shell elements.

Use the styling conventions of the existing Tailwind version. If Tailwind v4 is present or selected, use its current CSS-first configuration conventions. Do not blindly introduce an obsolete Tailwind v3 configuration pattern. Keep design tokens in one authoritative place and avoid scattered hard-coded colors.

Set up the base styling for:
- body and heading typography;
- default background and text;
- selection and focus styles;
- consistent interactive states;
- accessible scrollbar treatment only where needed;
- reduced-motion preference.

## 4. Library policy

Use libraries selectively. Do not install packages merely because they appear in a recommended stack.

For G2.1, use only what the shell actually needs:
- Next.js App Router + React + TypeScript, if not already present;
- Tailwind CSS, using the version compatible with the existing project;
- shadcn/ui for selected composable primitives, not as the whole visual identity;
- Radix primitives through shadcn/ui where appropriate;
- `lucide-react` for consistent line icons;
- Motion for React only if a purposeful shell transition is needed and reduced-motion is respected.

Do not install Recharts, TanStack Table, React Flow, Tiptap, React Hook Form, or other module-specific packages in this phase. They belong to later stages when their modules are implemented.

Use current official installation instructions compatible with the detected stack and package manager. Do not invent commands or pin unverified package versions. Preserve the lockfile integrity.

## 5. Application shell

Build a responsive private workspace shell with:

### Sidebar

Brand lockup: VELLUM.  
Descriptor: PRIVATE OFFICE WORKSPACE.

Primary navigation, in this order:
1. Overview
2. Portfolio
3. Entities
4. Documents
5. Operations
6. Approval Center
7. Reports

Secondary navigation:
- Audit & Activity
- Administration

Requirements:
- Use real links and real route navigation.
- Clearly distinguish active, hover, focus, and disabled states.
- Use restrained Lucide icons with consistent stroke weight and sizing.
- Sidebar should support compact/collapsed desktop behavior only if it can be implemented cleanly.
- On mobile, use a proper accessible drawer/sheet pattern with close behavior and keyboard support.
- Do not add fake nav items, placeholder badges, or meaningless notification counters.

### Header / top bar

Include only controls that have a real behavior in this phase:
- breadcrumb or current section title;
- current workspace label, shown as a static label unless a real workspace selector is implemented;
- user/profile area only if an actual interaction is provided.

Do not add dead search boxes, dead notification buttons, fake avatar menus, or buttons that do nothing. If a control is not functional yet, render it as non-interactive text or omit it.

### Content area

Create the shell content frame with:
- consistent page max-width behavior;
- title and optional description slots;
- predictable content spacing;
- responsive gutters;
- sensible empty/loading/error boundaries for future pages.

Do not build the final Overview dashboard in this phase. Create a restrained workspace landing/placeholder state that signals the foundation is ready without pretending that analytics or business data are connected.

### Route placeholders

Create navigable routes for the items in the sidebar. Each route should render a consistent, polished placeholder page with:
- correct page title;
- one-sentence explanation of the module;
- a subtle `Planned for a later phase` or equivalent state;
- no fabricated operational data;
- no dead action buttons.

The Overview route can be the shell landing page. Do not implement actual CRUD, charts, data tables, uploads, approvals, or reports yet.

## 6. Internal design system preview

Create a development-only design preview page or route (for example `/dev/design-system`) showing:
- color tokens and semantic states;
- typography specimens;
- spacing samples;
- buttons in relevant states;
- form controls in relevant states;
- badges/status labels;
- separators, surfaces, and focus rings.

This is a visual QA tool, not a customer-facing feature. Ensure it is not exposed as a prominent production navigation item. If route protection by build environment is supported cleanly, restrict it to development; otherwise document the deployment restriction.

## 7. Responsive and accessibility requirements

Test at these viewport sizes:
- Desktop: 1440 × 900
- Laptop: 1280 × 800
- Tablet: 768 × 1024
- Mobile: 390 × 844

Requirements:
- no horizontal page overflow;
- keyboard-accessible navigation;
- visible focus styles;
- semantic landmarks and heading order;
- adequate contrast for text and controls;
- accessible names for icon-only controls;
- reduced-motion support;
- mobile navigation must be operable by keyboard and screen reader;
- touch targets should be comfortably usable.

Use WCAG 2.2 AA as the design target. Do not claim formal conformance without a proper audit.

## 8. Anti-AI-slop quality gate

Reject the implementation if it contains any of the following:
- generic purple/blue gradient SaaS theme;
- glassmorphism used as decoration;
- excessive pill-shaped controls;
- every section rendered as identical cards;
- random charts or invented metrics;
- decorative animation without purpose;
- emoji in place of interface icons;
- arbitrary stock imagery;
- inconsistent icon sizes or stroke weights;
- lorem ipsum;
- dead buttons or fake interactions;
- excessive shadows or overly rounded containers;
- visual imitation of Addepar, Asset Vantage, Asora, or any single competitor.

The result must have an original visual identity derived from the VELLUM brief.

## 9. Code quality and architecture

- Use TypeScript strictly; avoid `any` unless justified and documented.
- Keep components small and responsibility-focused.
- Separate navigation configuration from rendering.
- Use reusable layout primitives where they reduce inconsistency.
- Keep server components by default; add client components only for actual interaction.
- Do not introduce global client-side state without a real need.
- Do not introduce a database, authentication, or API layer in G2.1.
- Use semantic HTML.
- Avoid duplicate CSS and one-off styling hacks.
- Keep naming consistent and code readable.

Suggested structure (adapt to existing project conventions):

```text
src/
  app/
    (workspace)/
      layout.tsx
      overview/page.tsx
      portfolio/page.tsx
      entities/page.tsx
      documents/page.tsx
      operations/page.tsx
      approvals/page.tsx
      reports/page.tsx
      audit/page.tsx
      administration/page.tsx
    dev/design-system/page.tsx
    globals.css
  components/
    app-shell/
    navigation/
    ui/
  config/
    navigation.ts
  lib/
    utils.ts
```

Do not force this exact structure if the existing repository has a coherent alternative.

## 10. Verification — must actually run

After implementation:
1. Run lint.
2. Run TypeScript type-check.
3. Run production build.
4. Start the app and inspect every route.
5. Test navigation and mobile drawer behavior.
6. Capture screenshots at the four viewport sizes listed above, if browser tooling is available.
7. Inspect the screenshots for spacing, hierarchy, contrast, overflow, and responsive defects.
8. Fix issues found; do not merely list them.

Do not claim a test passed if it was not run. If a command fails, report the actual error and whether it is caused by the environment or implementation.

## 11. Deliverables and completion report

At the end, provide:
- summary of what was implemented;
- files created/modified;
- detected and installed dependencies, including why each was needed;
- routes verified;
- commands run and real results;
- screenshots and their file paths, if generated;
- known issues and deferred scope;
- recommendation for G2.2/G2.3 next steps.

Do not start G2.3 or any business module. Stop after G2.1 is complete and verified.

**Definition of Done:** A coherent VELLUM design foundation and responsive, navigable application shell exist; the design tokens are centralized; module routes are honest placeholders; the app builds successfully; and the visual result meets the anti-AI-slop quality gate.
