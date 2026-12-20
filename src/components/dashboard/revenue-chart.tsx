"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PlanTier, RevenuePoint } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

const PLAN_COLORS: Record<PlanTier, string> = {
  ENTERPRISE: "#4f46e5",
  GROWTH: "#0ea5e9",
  STARTER: "#10b981",
};

export function RevenueAreaChart({ data }: { data: RevenuePoint[] }) {
  return (
    <Card className="col-span-full xl:col-span-8">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle>Revenue Trajectory</CardTitle>
          <CardDescription>Monthly recurring revenue vs. net new expansion</CardDescription>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            MRR
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            New MRR
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="mrrFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="newMrrFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                tick={{ fontSize: 12, fill: "rgb(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgb(var(--card))",
                  border: "1px solid rgb(var(--border))",
                  borderRadius: "0.75rem",
                  fontSize: "12px",
                  color: "rgb(var(--foreground))",
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === "mrr" ? "Total MRR" : name === "newMrr" ? "New MRR" : name,
                ]}
              />
              <Area
                type="monotone"
                dataKey="mrr"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#mrrFill)"
              />
              <Area
                type="monotone"
                dataKey="newMrr"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#newMrrFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function PlanBreakdownChart({
  data,
}: {
  data: Array<{ plan: PlanTier; count: number; mrr: number; share: number }>;
}) {
  return (
    <Card className="col-span-full xl:col-span-4 flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle>MRR by Plan Tier</CardTitle>
        <CardDescription>Distribution across active subscriptions</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between pt-2">
        <div className="h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="mrr"
                nameKey="plan"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={3}
              >
                {data.map((entry) => (
                  <Cell key={entry.plan} fill={PLAN_COLORS[entry.plan]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgb(var(--card))",
                  border: "1px solid rgb(var(--border))",
                  borderRadius: "0.75rem",
                  fontSize: "12px",
                  color: "rgb(var(--foreground))",
                }}
                formatter={(value: number) => [formatCurrency(value), "MRR"]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 space-y-2.5">
          {data.map((item) => (
            <div key={item.plan} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PLAN_COLORS[item.plan] }}
                />
                <span className="font-medium capitalize">{item.plan.toLowerCase()}</span>
                <span className="text-xs text-muted-foreground">({item.count})</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-semibold">{formatCurrency(item.mrr)}</span>
                <span className="w-9 text-right text-xs text-muted-foreground">{item.share}%</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
