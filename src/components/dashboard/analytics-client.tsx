"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsResponse, DateRange } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

function cohortCellBg(value: number): string {
  if (value >= 96) return "bg-indigo-600 text-white";
  if (value >= 92) return "bg-indigo-500/85 text-white";
  if (value >= 88) return "bg-indigo-400/75 text-white";
  if (value >= 84) return "bg-indigo-200 text-indigo-950 dark:bg-indigo-500/35 dark:text-indigo-100";
  return "bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200";
}

export function AnalyticsClient() {
  const [range, setRange] = React.useState<DateRange>("30d");
  const [data, setData] = React.useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setData(json as AnalyticsResponse);
      })
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Growth & Cohort Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acquisition attribution, retention cohorts, feature adoption, and AI latency telemetry.
          </p>
        </div>

        <Tabs value={range} onValueChange={(v) => setRange(v as DateRange)}>
          <TabsList aria-label="Analytics range">
            <TabsTrigger value="7d">7D</TabsTrigger>
            <TabsTrigger value="30d">30D</TabsTrigger>
            <TabsTrigger value="90d">90D</TabsTrigger>
            <TabsTrigger value="12m">12M</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Totals KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading && !data ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        ) : data ? (
          <>
            <Card className="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                Net Revenue Retention
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {data.totals.nrr}%
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                LTV : CAC Ratio
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{data.totals.ltvCacRatio}x</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                CAC Payback
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{data.totals.paybackMonths} mo</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                Avg. Session Length
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{data.totals.avgSessionMin} min</p>
            </Card>
          </>
        ) : null}
      </div>

      {/* Charts Row */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Revenue by Acquisition Channel</CardTitle>
              <CardDescription>Attributed closed-won revenue across {range}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.channels} layout="vertical" margin={{ left: 16, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="channel"
                      width={130}
                      tick={{ fontSize: 12, fill: "rgb(var(--foreground))" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgb(var(--card))",
                        border: "1px solid rgb(var(--border))",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                      formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                    />
                    <Bar dataKey="revenue" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Copilot Usage & Latency</CardTitle>
              <CardDescription>Weekly query volume vs. average streaming response latency</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.aiUsage} margin={{ left: 0, right: 12, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                      width={48}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tickFormatter={(v) => `${v}ms`}
                      tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                      width={52}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgb(var(--card))",
                        border: "1px solid rgb(var(--border))",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="requests"
                      name="AI Queries"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="avgLatencyMs"
                      name="Latency (ms)"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Cohorts & Feature Adoption */}
      {data && (
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader>
              <CardTitle>Logo Retention Cohorts</CardTitle>
              <CardDescription>Percentage of customers retained by month since signup</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs border-separate border-spacing-1">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="text-left font-medium px-2 py-1">Cohort</th>
                    <th className="text-right font-medium px-2 py-1">Size</th>
                    {["M0", "M1", "M2", "M3", "M4", "M5"].map((m) => (
                      <th key={m} className="text-center font-medium px-2 py-1">
                        {m}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.cohorts.map((row) => (
                    <tr key={row.cohort}>
                      <td className="font-medium text-foreground px-2 py-1.5 whitespace-nowrap">
                        {row.cohort}
                      </td>
                      <td className="text-right tabular-nums text-muted-foreground px-2 py-1.5">
                        {row.size}
                      </td>
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const val = row.retention[idx];
                        return (
                          <td
                            key={idx}
                            className={`rounded-md text-center font-semibold tabular-nums px-2 py-2 ${
                              val !== undefined ? cohortCellBg(val) : "bg-muted/30"
                            }`}
                          >
                            {val !== undefined ? `${val}%` : ""}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="xl:col-span-5">
            <CardHeader>
              <CardTitle>Feature Adoption</CardTitle>
              <CardDescription>Share of active accounts using core modules</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.featureAdoption.map((feat) => (
                <div key={feat.feature} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{feat.feature}</span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <Badge variant="success" className="text-[10px] px-1.5 py-0">
                        {formatPercent(feat.trendPct)}
                      </Badge>
                      <span className="font-semibold">{feat.adoptionPct}%</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                      style={{ width: `${feat.adoptionPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {formatNumber(feat.activeAccounts)} active accounts
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
