import { NextResponse } from "next/server";
import { getNeonAuth, isLiveAuthConfigured } from "@/lib/auth/neon-auth-adapter";

/**
 * Neon Auth API proxy route: /api/auth/[...path].
 * Forwards auth requests to Neon Auth via @neon/auth. Lazy so the offline build
 * never evaluates the SDK. When auth is not configured it fails closed with 503
 * (never a fabricated session).
 */
export const runtime = "nodejs";

type Ctx = { params: Promise<{ path: string[] }> };

function notConfigured() {
  return NextResponse.json(
    { error: "auth_not_configured", message: "Neon Auth is not configured. See docs/NEON-MANUAL-SETUP.md." },
    { status: 503 },
  );
}

async function dispatch(req: Request, ctx: Ctx, method: string) {
  if (!isLiveAuthConfigured()) return notConfigured();
  const h = getNeonAuth().handler();
  const fn =
    method === "GET" ? h.GET
    : method === "POST" ? h.POST
    : method === "PUT" ? h.PUT
    : method === "PATCH" ? h.PATCH
    : method === "DELETE" ? h.DELETE
    : undefined;
  if (!fn) return new NextResponse("Method Not Allowed", { status: 405 });
  return fn(req, ctx);
}

export const GET = (req: Request, ctx: Ctx) => dispatch(req, ctx, "GET");
export const POST = (req: Request, ctx: Ctx) => dispatch(req, ctx, "POST");
export const PUT = (req: Request, ctx: Ctx) => dispatch(req, ctx, "PUT");
export const PATCH = (req: Request, ctx: Ctx) => dispatch(req, ctx, "PATCH");
export const DELETE = (req: Request, ctx: Ctx) => dispatch(req, ctx, "DELETE");
