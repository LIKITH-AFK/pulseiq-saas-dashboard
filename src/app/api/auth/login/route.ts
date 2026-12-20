import { NextResponse } from "next/server";
import { loginSchema, zodFieldErrors } from "@/lib/validation/schemas";
import { findUserByEmail, sanitizeUser } from "@/lib/db/store";
import { verifyPassword } from "@/lib/auth/password";
import { buildSessionCookieOptions, signSessionToken } from "@/lib/auth/session";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "login"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const user = findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid email or password.", code: "INVALID_CREDENTIALS" },
      { status: 401 }
    );
  }

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
    avatarInitials: user.avatarInitials,
  });

  const res = NextResponse.json({ user: sanitizeUser(user) });
  const cookieOpts = buildSessionCookieOptions(undefined, req);
  res.cookies.set(cookieOpts.name, token, cookieOpts);
  return res;
}
