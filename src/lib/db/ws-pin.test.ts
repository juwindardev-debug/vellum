import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ws from "ws";

/**
 * WS5-INC-01 regression guard.
 *
 * Incident: the `___netlify-server-handler` function crashed with an UNCAUGHT
 * `TypeError: b.mask is not a function` on the Neon DB WebSocket keepalive. Root
 * cause: `ws@8.23.1`'s buffer-util uses Node's `http.websocketMask` fast-path and
 * reassigns `module.exports.mask` after export — a pattern that mis-bundles in the
 * Netlify Lambda runtime, leaving `mask` undefined so `sender.send()` throws.
 *
 * The fix pins `ws` to 8.18.0 (pure-JS masking, no `http.websocketMask`). These
 * assertions fail loudly if a future `^` range bump reintroduces the fragile path.
 */
describe("ws runtime integrity (WS5-INC-01 regression)", () => {
  it("ws is pinned to an exact version in dependencies and overrides (no caret)", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    expect(pkg.dependencies.ws).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.pnpm.overrides.ws).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.dependencies.ws).toBe(pkg.pnpm.overrides.ws);
  });

  it("installed ws buffer-util does NOT reference http.websocketMask (unbundlable fast-path)", () => {
    const src = readFileSync(join(process.cwd(), "node_modules", "ws", "lib", "buffer-util.js"), "utf8");
    expect(src).not.toContain("websocketMask");
    expect(src).not.toContain("websocketUnmask");
    // A masking implementation must still be exported.
    expect(src).toMatch(/mask\s*:/);
  });

  it("ws module loads (buffer-util evaluates) without throwing", () => {
    // Importing `ws` loads buffer-util transitively; a broken export would throw here.
    expect(ws).toBeTruthy();
    expect(typeof ws).toBe("function");
  });

  it("netlify.toml forces WS_NO_BUFFER_UTIL=1 (the actual WS5-INC-02 fix)", () => {
    // The optional `bufferutil` native fast-path in ws's buffer-util does not
    // survive Netlify/OpenNext bundling (module.exports.mask calls a bundled
    // bufferutil module that lacks `mask` → `b.mask is not a function` on DB
    // WebSocket sends). WS_NO_BUFFER_UTIL=1 forces ws's pure-JS masking. This
    // must remain set in the deployed function environment.
    const toml = readFileSync(join(process.cwd(), "netlify.toml"), "utf8");
    expect(toml).toMatch(/WS_NO_BUFFER_UTIL\s*=\s*["']?1["']?/);
  });
});
