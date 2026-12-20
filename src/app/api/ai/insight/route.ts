import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { aiInsightRequestSchema, zodFieldErrors } from "@/lib/validation/schemas";
import {
  getAllCustomers,
  getAnalyticsData,
  getCustomerById,
  getOverviewData,
} from "@/lib/db/store";
import { generateExecutiveInsight } from "@/lib/ai/engine";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const rl = checkRateLimit(getClientKey(req, `insight:${auth.session.userId}`), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Insight generation limit reached. Try again in a minute.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = aiInsightRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const overview = getOverviewData(parsed.data.range);
  const analytics = getAnalyticsData(parsed.data.range);
  const customers = getAllCustomers();
  const focusCustomer =
    parsed.data.scope === "customer" && parsed.data.customerId
      ? getCustomerById(parsed.data.customerId)
      : null;

  if (parsed.data.scope === "customer" && !focusCustomer) {
    return NextResponse.json({ error: "Customer not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  const insight = await generateExecutiveInsight({
    overview,
    analytics,
    customers,
    focusCustomer,
  });

  return NextResponse.json({ insight });
}
