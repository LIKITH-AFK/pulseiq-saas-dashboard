import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth/guard";
import { SettingsClient } from "@/components/dashboard/settings-client";

export const metadata: Metadata = {
  title: "Settings & API Keys",
};

export default async function SettingsPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  return <SettingsClient userRole={session.role} />;
}
