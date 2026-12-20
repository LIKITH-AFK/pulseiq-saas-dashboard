import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth/guard";
import { AiAssistantClient } from "@/components/dashboard/ai-assistant-client";

export const metadata: Metadata = {
  title: "AI Revenue Copilot",
};

export default async function AiAssistantPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  return <AiAssistantClient userInitials={session.avatarInitials} />;
}
