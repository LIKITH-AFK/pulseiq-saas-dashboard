import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth/guard";
import { CustomersClient } from "@/components/dashboard/customers-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Customers",
};

export default async function CustomersPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");

  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CustomersClient userRole={session.role} />
    </React.Suspense>
  );
}
