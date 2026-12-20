import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { dateRangeSchema } from "@/lib/validation/schemas";
import { getAnalyticsData } from "@/lib/db/store";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const parsedRange = dateRangeSchema.safeParse(searchParams.get("range") ?? "30d");
  if (!parsedRange.success) {
    return NextResponse.json(
      { error: "Invalid range parameter.", code: "INVALID_RANGE" },
      { status: 400 }
    );
  }

  return NextResponse.json(getAnalyticsData(parsedRange.data));
}
