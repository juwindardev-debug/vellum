"use client";

import { createAuthClient } from "@neon/auth/next";

/**
 * Browser auth client (@neon/auth). Calls `/api/auth` on the current origin.
 * Instantiated in a client module only — never executed at build time.
 */
export const authClient = createAuthClient();
