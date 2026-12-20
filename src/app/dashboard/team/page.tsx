import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth/guard";
import { TeamClient } from "@/components/dashboard/team-client";

export const metadata: Metadata = {
  title: "Team & RBAC",
};

export default async function TeamPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");
  return <TeamClient currentUserId={session.userId} currentUserRole={session.role} />;
}
