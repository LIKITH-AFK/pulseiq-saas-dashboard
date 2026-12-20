import { NextResponse } from "next/server";
import { detectAiProvider } from "@/lib/ai/engine";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "pulseiq-saas-dashboard",
    version: "1.0.0",
    aiProvider: detectAiProvider().label,
    timestamp: new Date().toISOString(),
  });
}
