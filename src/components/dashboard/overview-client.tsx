"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { DateRange, OverviewResponse } from "@/types";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { PlanBreakdownChart, RevenueAreaChart } from "@/components/dashboard/revenue-chart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";

const RANGES: Array<{ value: DateRange; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "12m", label: "12M" },
];

export function OverviewClient() {
  const [range, setRange] = React.useState<DateRange>("30d");
  const [data, setData] = React.useState<OverviewResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshingAi, setRefreshingAi] = React.useState(false);

  const loadOverview = React.useCallback(async (selectedRange: DateRange) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/overview?range=${selectedRange}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Failed to load dashboard overview.");
        return;
      }
      setData(json as OverviewResponse);
    } catch {
      setError("Network error while fetching overview metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadOverview(range);
  }, [range, loadOverview]);

  async function handleGenerateAiBrief() {
    if (!data) return;
    setRefreshingAi(true);
    try {
      const res = await fetch("/api/ai/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "overview", range }),
      });
      const json = await res.json();
      if (res.ok && json.insight) {
        setData((prev) => (prev ? { ...prev, aiSummary: json.insight } : prev));
      }
    } finally {
      setRefreshingAi(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Executive Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live recurring revenue, customer health, and AI-prioritized actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={range} onValueChange={(v) => setRange(v as DateRange)}>
            <TabsList aria-label="Reporting date range">
              {RANGES.map((r) => (
                <TabsTrigger key={r.value} value={r.value}>
                  {r.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Button size="sm" asChild>
            <Link href="/dashboard/ai-assistant">
              <Sparkles className="h-3.5 w-3.5" />
              Ask Copilot
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadOverview(range)}>
            Retry
          </Button>
        </div>
      )}

      {/* AI Executive Brief Banner */}
      {loading && !data ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : data ? (
        <Card className="border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-violet-50/70 dark:border-indigo-500/30 dark:from-indigo-950/45 dark:via-slate-900 dark:to-violet-950/35">
          <CardContent className="p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default" className="gap-1">
                    <Sparkles className="h-3 w-3" />
                    AI Executive Brief
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    Provider: {data.aiSummary.provider}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-foreground">
                  {data.aiSummary.headline}
                </p>
                <ul className="space-y-1 text-xs sm:text-sm text-muted-foreground">
                  {data.aiSummary.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateAiBrief}
                  disabled={refreshingAi}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingAi ? "animate-spin" : ""}`} />
                  {refreshingAi ? "Refreshing..." : "Regenerate Brief"}
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard/ai-assistant">
                    Deep Dive
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !data
          ? Array.from({ length: 4 }).map((_, idx) => <Skeleton key={idx} className="h-32 rounded-xl" />)
          : data?.kpis.map((metric) => <KpiCard key={metric.id} metric={metric} />)}
      </div>

      {/* Charts Row */}
      {loading && !data ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <Skeleton className="col-span-full xl:col-span-8 h-[380px] rounded-xl" />
          <Skeleton className="col-span-full xl:col-span-4 h-[380px] rounded-xl" />
        </div>
      ) : data ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <RevenueAreaChart data={data.revenueSeries} />
          <PlanBreakdownChart data={data.planBreakdown} />
        </div>
      ) : null}

      {/* At-Risk Accounts & Activity Feed */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Priority Churn Watchlist
                </CardTitle>
                <CardDescription>Accounts with lowest health scores needing CS outreach</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/customers?status=AT_RISK">View all</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.atRiskCustomers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No at-risk accounts detected in the current window.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="pb-2.5 font-medium">Company</th>
                        <th className="pb-2.5 font-medium">Plan</th>
                        <th className="pb-2.5 font-medium text-right">MRR</th>
                        <th className="pb-2.5 font-medium text-right">Health</th>
                        <th className="pb-2.5 font-medium pl-4">Owner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.atRiskCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-muted/40 transition-colors">
                          <td className="py-3 font-medium">
                            <Link
                              href={`/dashboard/customers?search=${encodeURIComponent(c.companyName)}`}
                              className="hover:text-primary hover:underline"
                            >
                              {c.companyName}
                            </Link>
                          </td>
                          <td className="py-3">
                            <Badge variant="outline" className="text-[11px]">
                              {c.plan}
                            </Badge>
                          </td>
                          <td className="py-3 text-right tabular-nums font-semibold">
                            {formatCurrency(c.mrr)}
                          </td>
                          <td className="py-3 text-right">
                            <Badge variant={c.healthScore < 45 ? "danger" : "warning"}>
                              {c.healthScore}/100
                            </Badge>
                          </td>
                          <td className="py-3 pl-4 text-xs text-muted-foreground">{c.owner}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Recent Workspace Activity
              </CardTitle>
              <CardDescription>Real-time events across revenue, AI, and RBAC</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {data.recentActivity.map((event) => {
                  const dotColor =
                    event.severity === "success"
                      ? "bg-emerald-500"
                      : event.severity === "warning"
                        ? "bg-amber-500"
                        : event.severity === "danger"
                          ? "bg-rose-500"
                          : "bg-indigo-500";
                  return (
                    <li key={event.id} className="flex items-start gap-3">
                      <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium truncate">{event.title}</p>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {formatRelativeTime(event.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{event.description}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground/80">by {event.actor}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
