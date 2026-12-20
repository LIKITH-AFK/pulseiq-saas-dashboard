import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth/guard";
import { updateCustomerSchema, zodFieldErrors } from "@/lib/validation/schemas";
import { deleteCustomer, getCustomerById, updateCustomer } from "@/lib/db/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const customer = getCustomerById(id);
  if (!customer) {
    return NextResponse.json({ error: "Customer not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ customer });
}

export async function PATCH(req: Request, context: RouteContext) {
  const auth = await requireRole(req, ["ADMIN", "MEMBER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", code: "VALIDATION_ERROR", details: zodFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const updated = updateCustomer(id, parsed.data, auth.session.name);
  if (!updated) {
    return NextResponse.json({ error: "Customer not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ customer: updated });
}

export async function DELETE(req: Request, context: RouteContext) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const removed = deleteCustomer(id, auth.session.name);
  if (!removed) {
    return NextResponse.json({ error: "Customer not found.", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ deleted: removed });
}
