import { NextResponse } from "next/server";
import { registerSchema, zodFieldErrors } from "@/lib/validation/schemas";
import { createUser, findUserByEmail } from "@/lib/db/store";
import { buildSessionCookieOptions, signSessionToken } from "@/lib/auth/session";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "register"), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration requests. Try again shortly.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  if (findUserByEmail(parsed.data.email)) {
    return NextResponse.json(
      { error: "An account with this email already exists.", code: "EMAIL_EXISTS" },
      { status: 409 }
    );
  }

  const user = createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    password: parsed.data.password,
    title: parsed.data.title,
    role: "MEMBER",
  });

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
    avatarInitials: user.avatarInitials,
  });

  const res = NextResponse.json({ user }, { status: 201 });
  const cookieOpts = buildSessionCookieOptions(undefined, req);
  res.cookies.set(cookieOpts.name, token, cookieOpts);
  return res;
}
