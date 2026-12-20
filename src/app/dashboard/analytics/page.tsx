import type { Metadata } from "next";
import { AnalyticsClient } from "@/components/dashboard/analytics-client";

export const metadata: Metadata = {
  title: "Growth & Cohort Analytics",
};

export default function AnalyticsPage() {
  return <AnalyticsClient />;
}
