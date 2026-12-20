import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { updateTeamRoleSchema, zodFieldErrors } from "@/lib/validation/schemas";
import { updateUserRole } from "@/lib/db/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateTeamRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  if (id === auth.session.userId && parsed.data.role !== "ADMIN") {
    return NextResponse.json(
      { error: "You cannot downgrade your own Admin role.", code: "SELF_DEMOTE_BLOCKED" },
      { status: 400 }
    );
  }

  const updated = updateUserRole(id, parsed.data.role, auth.session.name);
  if (!updated) {
    return NextResponse.json({ error: "Team member not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ member: updated });
}
