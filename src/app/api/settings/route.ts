import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth/guard";
import { getSettings, listApiKeys, updateSettings } from "@/lib/db/store";
import { updateSettingsSchema, zodFieldErrors } from "@/lib/validation/schemas";
import { detectAiProvider } from "@/lib/ai/engine";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const settings = getSettings();
  return NextResponse.json({
    settings: {
      ...settings,
      aiModelLabel: detectAiProvider().label,
    },
    apiKeys: listApiKeys(),
    aiProvider: detectAiProvider(),
  });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const updated = updateSettings(parsed.data, auth.session.name);
  return NextResponse.json({
    settings: {
      ...updated,
      aiModelLabel: detectAiProvider().label,
    },
  });
}
