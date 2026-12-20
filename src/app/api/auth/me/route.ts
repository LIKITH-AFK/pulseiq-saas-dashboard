import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";

export async function GET(req: Request) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;
  return NextResponse.json({ user: auth.session });
}
