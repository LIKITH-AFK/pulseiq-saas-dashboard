import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Role, SessionPayload } from "@/types";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function extractCookieToken(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  const pairs = header.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getSessionFromRequest(req: Request): Promise<SessionPayload | null> {
  const token = extractCookieToken(req, SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export function unauthorizedResponse(message = "Authentication required. Please sign in.") {
  return NextResponse.json({ error: message, code: "UNAUTHORIZED" }, { status: 401 });
}

export function forbiddenResponse(
  message = "You do not have permission to perform this action."
) {
  return NextResponse.json({ error: message, code: "FORBIDDEN" }, { status: 403 });
}

export async function requireAuth(
  req: Request
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return { error: unauthorizedResponse() };
  }
  return { session };
}

export async function requireRole(
  req: Request,
  allowedRoles: Role[]
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const auth = await requireAuth(req);
  if (auth.error) return auth;
  if (!allowedRoles.includes(auth.session.role)) {
    return {
      error: forbiddenResponse(
        `Role '${auth.session.role}' cannot access this resource. Required: ${allowedRoles.join(" or ")}.`
      ),
    };
  }
  return auth;
}

export function canEditCustomers(role: Role): boolean {
  return role === "ADMIN" || role === "MEMBER";
}

export function canDeleteCustomers(role: Role): boolean {
  return role === "ADMIN";
}

export function canManageTeam(role: Role): boolean {
  return role === "ADMIN";
}
