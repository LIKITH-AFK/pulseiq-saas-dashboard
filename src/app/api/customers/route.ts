import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth/guard";
import {
  createCustomerSchema,
  customerQuerySchema,
  zodFieldErrors,
} from "@/lib/validation/schemas";
import { createCustomer, queryCustomers } from "@/lib/db/store";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const parsed = customerQuerySchema.safeParse({
    search: searchParams.get("search") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    plan: searchParams.get("plan") ?? undefined,
    sortBy: searchParams.get("sortBy") ?? undefined,
    sortDir: searchParams.get("sortDir") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters.", code: "INVALID_QUERY", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  return NextResponse.json(queryCustomers(parsed.data));
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ["ADMIN", "MEMBER"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const customer = createCustomer(parsed.data, auth.session.name);
  return NextResponse.json({ customer }, { status: 201 });
}
