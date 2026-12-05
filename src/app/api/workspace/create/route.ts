import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDataMode } from "@/lib/config/data-mode";
import { isLiveAuthConfigured } from "@/lib/auth/neon-auth-adapter";
import { getSessionUser, ACTIVE_WORKSPACE_COOKIE } from "@/lib/auth/server";

/**
 * Create a workspace for the authenticated user (onboarding).
 * Honest: requires a live verified session + Neon DB. When the live backend is
 * not configured it returns 503 with guidance — never a fake success.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  if (getDataMode() !== "database" || !isLiveAuthConfigured()) {
    return NextResponse.json(
      {
        message:
          "Workspace creation requires the live backend (Neon DB + Neon Auth). " +
          "See docs/NEON-MANUAL-SETUP.md.",
      },
      { status: 503 },
    );
  }
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Not authenticated." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { kind?: string; name?: string };
  const isSample = body.kind === "sample";
  const name = (body.name && body.name.trim()) || (isSample ? "Sample Workspace" : "New Workspace");

  const { getDb } = await import("@/db/client");
  const db = getDb();
  const res = (await db.execute(
    sql`select app_create_workspace(${user.userId}, ${name}, ${isSample}) as id`,
  )) as unknown as { rows: { id: string }[] };
  const workspaceId = res.rows?.[0]?.id;
  if (!workspaceId) {
    return NextResponse.json({ message: "Workspace creation failed." }, { status: 500 });
  }

  const response = NextResponse.json({ workspaceId, seeded: false });
  response.cookies.set(ACTIVE_WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
