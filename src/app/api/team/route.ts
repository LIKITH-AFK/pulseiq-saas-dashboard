import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth/guard";
import { findUserByEmail, inviteTeamMember, listUsers } from "@/lib/db/store";
import { inviteTeamMemberSchema, zodFieldErrors } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;
  return NextResponse.json({ items: listUsers() });
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = inviteTeamMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  if (findUserByEmail(parsed.data.email)) {
    return NextResponse.json(
      { error: "A team member with this email already exists.", code: "EMAIL_EXISTS" },
      { status: 409 }
    );
  }

  const member = inviteTeamMember(parsed.data, auth.session.name);
  return NextResponse.json({ member }, { status: 201 });
}
