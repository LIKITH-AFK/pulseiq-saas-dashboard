import { describe, it, expect, beforeEach } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken } from "@/lib/auth/session";
import { requireAuth, requireRole } from "@/lib/auth/guard";
import { checkRateLimit, resetRateLimitsForTest } from "@/lib/security/rate-limit";

describe("Authentication & Security Primitives", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("hashes and verifies passwords with per-user salts", () => {
    const hash1 = hashPassword("StrongPass123!");
    const hash2 = hashPassword("StrongPass123!");
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword("StrongPass123!", hash1)).toBe(true);
    expect(verifyPassword("WrongPass!", hash1)).toBe(false);
    expect(verifyPassword("StrongPass123!", "malformed-hash")).toBe(false);
  });

  it("signs, verifies, and rejects tampered or expired session tokens", async () => {
    const token = await signSessionToken({
      userId: "usr_test",
      email: "test@pulseiq.io",
      name: "Test User",
      role: "ADMIN",
      title: "Admin",
      avatarInitials: "TU",
    });

    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe("test@pulseiq.io");
    expect(verified?.role).toBe("ADMIN");

    // Tamper signature
    const tampered = token.slice(0, -3) + "xxx";
    expect(await verifySessionToken(tampered)).toBeNull();

    // Expired token
    const expired = await signSessionToken(
      {
        userId: "usr_exp",
        email: "exp@pulseiq.io",
        name: "Expired",
        role: "VIEWER",
        title: "Viewer",
        avatarInitials: "EX",
      },
      -10
    );
    expect(await verifySessionToken(expired)).toBeNull();
  });

  it("enforces 401 and 403 RBAC checks in backend route guards", async () => {
    const unauthReq = new Request("http://localhost:3000/api/customers");
    const unauthResult = await requireAuth(unauthReq);
    expect(unauthResult.error?.status).toBe(401);

    const viewerToken = await signSessionToken({
      userId: "usr_viewer",
      email: "viewer@pulseiq.io",
      name: "Viewer",
      role: "VIEWER",
      title: "Observer",
      avatarInitials: "VW",
    });
    const viewerReq = new Request("http://localhost:3000/api/customers", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${viewerToken}` },
    });
    const viewerDeleteCheck = await requireRole(viewerReq, ["ADMIN"]);
    expect(viewerDeleteCheck.error?.status).toBe(403);

    const adminToken = await signSessionToken({
      userId: "usr_admin",
      email: "admin@pulseiq.io",
      name: "Admin",
      role: "ADMIN",
      title: "VP",
      avatarInitials: "AD",
    });
    const adminReq = new Request("http://localhost:3000/api/customers", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${adminToken}` },
    });
    const adminCheck = await requireRole(adminReq, ["ADMIN"]);
    expect(adminCheck.error).toBeUndefined();
    expect(adminCheck.session?.role).toBe("ADMIN");
  });

  it("enforces sliding-window rate limits", () => {
    expect(checkRateLimit("login:127.0.0.1", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("login:127.0.0.1", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("login:127.0.0.1", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
