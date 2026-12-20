import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { dateRangeSchema } from "@/lib/validation/schemas";
import { getOverviewData } from "@/lib/db/store";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const rawRange = searchParams.get("range") ?? "30d";
  const parsedRange = dateRangeSchema.safeParse(rawRange);
  if (!parsedRange.success) {
    return NextResponse.json(
      { error: "Invalid range parameter. Use 7d, 30d, 90d, or 12m.", code: "INVALID_RANGE" },
      { status: 400 }
    );
  }

  return NextResponse.json(getOverviewData(parsedRange.data));
}
