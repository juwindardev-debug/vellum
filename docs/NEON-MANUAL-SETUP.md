# VELLUM — Neon Manual Setup Guide (WS4.1 — current SDK)

WS4.1 refreshed the auth integration to the **current** Neon Auth SDK and prepared
all live integration code. This guide completes the **live** steps. None of these
were executed on your behalf (no Neon project/credentials existed in the build
environment), and none are claimed as done.

> **Never paste secrets into chat.** Put them only in `.env.local` (git-ignored).

## 0. SDK reality check (Phase A)

- **Use `@neon/auth` (v0.8.2)** — this is the current package. The older
  `@neondatabase/auth` is legacy/deprecated; do **not** add it.
- Install: `pnpm add @neon/auth` (already added here).
- Server entry: `createNeonAuth` from `@neon/auth/next/server`.
- Browser entry: `createAuthClient` from `@neon/auth/next`.
- Env vars (exact): **`NEON_AUTH_BASE_URL`** and **`NEON_AUTH_COOKIE_SECRET`**
  (≥ 32 chars). The old `NEON_AUTH_SECRET` name is **not** used.
- `NEON_AUTH_COOKIE_SECRET` is validated when `createNeonAuth()` runs. Our adapter
  instantiates it **lazily** (request-time), so the offline build never needs it;
  but the moment you enable live auth, set it for **both build and runtime**.
- Better Auth UI 1.7 (`@better-auth-ui/core`, `@better-auth-ui/react`) is optional
  and only needed if you want its prebuilt components. **VELLUM uses its own
  VELLUM-styled sign-in UI** (`src/components/auth/sign-in-form.tsx`) instead, so
  the default look does not override the brand.

## 1. Create the Neon project (Free)
1. Neon Console → create **one** project, region **AWS ap-southeast-1** if offered.
2. Create branches: **`development`** (use now) and **`production`** (reserve for
   WS5). Never test against `production`.
3. Copy the **pooled** connection string → `DATABASE_URL` (runtime).
4. Copy the **direct/owner** connection string → `DATABASE_MIGRATION_URL`
   (migrations only; never on Netlify, never in the frontend).

## 2. Runtime role (least privilege)
Migration `0001_security_rls.sql` creates `vellum_app` (NOBYPASSRLS, not owner).
Give it a login password and a pooled URL:
```sql
ALTER ROLE vellum_app WITH LOGIN PASSWORD 'REPLACE_STRONG_PASSWORD';
```
Build `DATABASE_URL` with `vellum_app` + the **pooler** host. Confirm
`SELECT rolbypassrls FROM pg_roles WHERE rolname='vellum_app';` → `false`.

## 3. Enable Neon Auth on the branch
1. In the Neon Console, enable **Neon Auth** on the `development` branch.
2. Note the **Auth Base URL** → `NEON_AUTH_BASE_URL`.
3. Generate a cookie secret (≥ 32 chars): `openssl rand -base64 32` →
   `NEON_AUTH_COOKIE_SECRET`.
4. Configure the branch to allow **email OTP** (and/or email+password) and add your
   app origin (`http://localhost:3000`, and later the Netlify origin) as a
   **trusted origin**.
5. The app already provides the required routes (no shadcn step needed):
   - `app/api/auth/[...path]/route.ts` → `auth.handler()`
   - `src/proxy.ts` → `auth.middleware({ loginUrl: "/auth/sign-in" })`
   - `src/lib/auth/neon-auth-adapter.ts` → `createNeonAuth({ baseUrl, cookies:{ secret } })`
   - VELLUM sign-in at `/auth/sign-in`; onboarding at `/onboarding`.

> If you *want* Better Auth UI 1.7 components instead, follow
> `packages/auth/NEXT-JS.md` (`npx shadcn add @better-auth-ui/...`) and pass
> `createAuthClient()` as `authClient`. Keep VELLUM's theme tokens so the brand is
> preserved. Not required for VELLUM.

## 4. Private Object Storage bucket
1. Enable **Neon Object Storage** for `development`; region `aws-ap-southeast-1`
   if offered. Create **one private** bucket (`vellum-documents`).
2. Create **branch-scoped** creds with least scope: `storage:read` + `storage:write`.
3. Verify browser-upload CORS only if you plan direct-to-S3 upload; otherwise the
   server-mediated flow is used. Never make the bucket public to work around CORS.

## 5. Fill `.env.local`
```bash
cp .env.example .env.local
```
Set:
```
APP_ORIGIN=http://localhost:3000
VELLUM_DEMO_MODE=false
DATABASE_URL=postgresql://vellum_app:...@ep-xxx-pooler.ap-southeast-1.../db?sslmode=require
DATABASE_MIGRATION_URL=postgresql://<owner>:...@ep-xxx.ap-southeast-1.../db?sslmode=require
NEON_AUTH_BASE_URL=https://....neon.tech/auth
NEON_AUTH_COOKIE_SECRET=$(openssl rand -base64 32)
NEON_STORAGE_ENDPOINT=https://....storage.ap-southeast-1.aws.neon.tech
NEON_STORAGE_REGION=aws-ap-southeast-1
NEON_STORAGE_BUCKET=vellum-documents
NEON_STORAGE_ACCESS_KEY_ID=...
NEON_STORAGE_SECRET_ACCESS_KEY=...
INVITE_TOKEN_SECRET=$(openssl rand -hex 32)
```
`.env.local` is git-ignored. No `NEXT_PUBLIC_` for secrets.

## 6. Apply migrations (dev branch) — with a restore point
Create a Neon branch snapshot first, then:
```bash
DATABASE_MIGRATION_URL='...' pnpm db:migrate
```
Applies, in order: `0000` (tables), `0001` (RLS + append-only audit + roles),
`0002` (`app_user_workspaces` membership bootstrap), `0003`
(`app_create_workspace` workspace bootstrap). Do **not** use `drizzle-kit push`.

## 7. Seed the synthetic demo workspace (idempotent)
```bash
DATABASE_MIGRATION_URL='...' pnpm db:seed
```
Creates workspace `00000000-0000-4000-8000-000000000001` (`is_demo=true`) with the
full WS1–WS3 dataset (deterministic ids; safe to re-run).

## 8. Verify tenant isolation / RLS (runtime role)
```bash
DATABASE_URL='postgresql://vellum_app:...' pnpm verify:rls
```
Expect all PASS (no-context→no rows, A-only, cross-tenant insert rejected, audit
UPDATE blocked).

## 9. Run the LIVE integration suite
```bash
# Uses DATABASE_URL (runtime) + DATABASE_MIGRATION_URL + NEON_STORAGE_*
pnpm test:live
```
These are the committed live tests (`tests-live/*.live.test.ts`): tenancy/RLS
negatives, transactional maker-checker + audit atomicity, private storage. Offline
they **skip with an explicit reason**; with credentials they must **pass**.

## 10. Run the app against the live backend
```bash
VELLUM_DEMO_MODE=false pnpm dev
```
Sign in via `/auth/sign-in` (email OTP or password), create a workspace at
`/onboarding`, then exercise tenant-scoped modules. Then run the standard gates:
```bash
pnpm lint && pnpm typecheck && pnpm build
pnpm test:unit && pnpm exec playwright test   # E2E against a demo build
```

## 11. What remains for WS5 (not WS4)
- Deploy to Netlify (Free) with **runtime-only** env vars (no owner/migration URL).
- Verify OpenNext adapter compatibility; set trusted origins; HTTPS.
- Optional: custom SMTP for production verification emails (no paid provider now).
