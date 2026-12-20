import { NextResponse } from "next/server";
import { buildSessionCookieOptions } from "@/lib/auth/session";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  const opts = buildSessionCookieOptions(0, req);
  res.cookies.set(opts.name, "", opts);
  return res;
}
