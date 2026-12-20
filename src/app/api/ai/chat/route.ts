import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { aiChatRequestSchema, zodFieldErrors } from "@/lib/validation/schemas";
import {
  getAllCustomers,
  getAnalyticsData,
  getCustomerById,
  getOverviewData,
} from "@/lib/db/store";
import { createAiChatStream } from "@/lib/ai/engine";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const rl = checkRateLimit(getClientKey(req, `ai:${auth.session.userId}`), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "AI query rate limit reached. Please wait a moment.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = aiChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat request.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const { messages, range, focusCustomerId } = parsed.data;
  const overview = getOverviewData(range);
  const analytics = getAnalyticsData(range);
  const customers = getAllCustomers();
  const focusCustomer = focusCustomerId ? getCustomerById(focusCustomerId) : null;

  const stream = createAiChatStream({
    messages,
    range,
    overview,
    analytics,
    customers,
    focusCustomer,
    signal: req.signal,
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
