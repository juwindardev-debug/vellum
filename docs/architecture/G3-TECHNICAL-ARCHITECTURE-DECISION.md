# VELLUM — Technical Architecture Decision (Recorded for G3)

**Status:** DECIDED (recorded) — captured during G2.1, **not yet implemented**
**Applies to:** G3 Technical Architecture and subsequent implementation phases
**Scope note:** This document does **not** change the scope of G2.1. G2.1 remains a
design foundation + application shell only. No database, authentication, storage,
API layer, or deployment work is introduced during G2.1.

---

## 1. Decision summary

The VELLUM platform targets **Rp0/month** operation using free tiers only.

| Concern | Decision |
|---|---|
| Source repository | **GitHub Free** |
| Hosting (Next.js) | **Netlify Free** |
| Primary database | **Neon Free (PostgreSQL)** |
| Private document storage | **Neon Object Storage** (private bucket + signed URLs) |
| ORM / DB access | **Drizzle ORM** (server-side only) |
| Validation | **Zod** |
| Explicitly NOT used | Supabase (database or storage), any paid service |

## 2. Constraints and rules

1. **No paid services.** Every managed dependency must stay within a free tier.
2. **No Supabase** as database or storage.
3. **No deployment-only dependencies.** Do not add packages solely to satisfy a
   hosting provider.
4. **No Cloudflare Workers / vinext** at this time.
5. **No permanent Netlify lock-in.** The application architecture must remain
   host-agnostic and runnable locally; hosting is a deployment target, not an
   architectural dependency.
6. **Local-first runnability.** The full app must remain runnable on a developer
   machine using environment variables only.
7. **Credentials via environment variables.** All secrets and connection strings
   come from `.env*` files (never committed). Provide `.env.example` templates.
8. **Never commit `.env` or secrets.** `.gitignore` must exclude all `.env*`
   variants except the example templates.
9. **Server-side data access only.** The database is never accessed from the
   browser; all queries run on the server (Server Components / server actions /
   route handlers).
10. **Private documents.** Stored in a private bucket; the UI must only expose
    short-lived, secure signed URLs. No permanent public links.
11. **Separate staging and production configuration** (distinct environment
    variable sets / Neon branches / Netlify contexts).
12. **Document free-tier consumption estimates and limits** for each service.

## 3. Target data model (informational — for G3, not created in G2.1)

```text
VELLUM
├── Neon PostgreSQL
│   ├── Users
│   ├── Entities
│   ├── Assets
│   ├── Valuations
│   ├── Documents Metadata
│   ├── Approvals
│   └── Audit Logs
└── Neon Object Storage
    ├── Legal Documents
    ├── Property Documents
    ├── Contracts
    ├── Financial Reports
    └── Supporting Files
```

Notes for G3:
- Relational data (records, metadata, relationships, audit trail) lives in Neon
  PostgreSQL, accessed through Drizzle with Zod-validated boundaries.
- Binary documents live in Neon Object Storage; the database stores only document
  **metadata** (type, linked entity/asset, expiry, verification, access level),
  never permanent public URLs.
- The `Valuations` history is append-only (never overwrite prior valuations),
  consistent with the G2 design brief.

## 4. Free-tier consumption estimates & limits (to validate in G3)

> Figures below are the published *typical* free-tier envelopes and must be
> re-verified against each provider's current terms during G3. They are planning
> estimates, not guarantees.

| Service | Free tier (approx.) | VELLUM planning assumption |
|---|---|---|
| GitHub Free | Unlimited public/private repos, generous Actions minutes | Source + CI within free minutes |
| Netlify Free | ~100 GB bandwidth/mo, ~300 build-min/mo | UI hosting + small Next.js runtime usage |
| Neon Free | ~0.5 GB storage, autosuspend compute, project/branch limits | Demo-scale synthetic data fits comfortably |
| Neon Object Storage | Limited storage/egress on free tier | Small demo document set; signed URLs only |

Cost guardrails for G3:
- Prefer serverless/on-demand compute that can scale to zero (Neon autosuspend).
- Keep synthetic demonstration data volumes small.
- Cache read paths where cheap; avoid no-op polling.
- Monitor usage dashboards against documented limits.

## 5. Environment strategy (staging vs production)

- **Local:** `.env.local` for developer machine.
- **Staging:** separate Neon branch/database + separate Netlify deploy context +
  separate object-storage credentials.
- **Production:** isolated Neon branch/database + isolated storage bucket.
- All connection strings, keys, and bucket names provided exclusively via
  environment variables; templates tracked as `.env.example` (no real secrets).

## 6. What happens now (G2.1)

- No database, storage, auth, Drizzle, Zod, or deployment is added in G2.1.
- No service accounts are created and no deployment is performed on the user's behalf.
- This record is the input for the **G3 Technical Architecture** phase.
