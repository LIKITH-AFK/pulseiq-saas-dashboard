import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { createApiKeySchema, zodFieldErrors } from "@/lib/validation/schemas";
import { createApiKey, revokeApiKey } from "@/lib/db/store";

export async function POST(req: Request) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createApiKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const { record, rawSecret } = createApiKey(parsed.data, auth.session.name);
  return NextResponse.json({ apiKey: record, secret: rawSecret }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing key id parameter.", code: "MISSING_ID" }, { status: 400 });
  }

  const revoked = revokeApiKey(id, auth.session.name);
  if (!revoked) {
    return NextResponse.json({ error: "API key not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ apiKey: revoked });
}
