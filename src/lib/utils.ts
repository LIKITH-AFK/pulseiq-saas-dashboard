import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Customer } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = "USD", compact = false): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

export function formatNumber(value: number, compact = false): string {
  return new Intl.NumberFormat("en-US", {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

export function formatPercent(value: number, includeSign = true): string {
  const sign = includeSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function formatRelativeTime(isoDate: string): string {
  const target = new Date(isoDate).getTime();
  if (Number.isNaN(target)) return "Just now";
  const diffMs = Date.now() - target;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "PQ";
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCustomersCsv(customers: Customer[]): string {
  const headers = [
    "ID",
    "Company",
    "Contact",
    "Email",
    "Plan",
    "Status",
    "MRR (USD)",
    "Seats",
    "Health Score",
    "Country",
    "Industry",
    "Owner",
    "Joined Date",
  ];
  const rows = customers.map((c) =>
    [
      c.id,
      c.companyName,
      c.contactName,
      c.email,
      c.plan,
      c.status,
      c.mrr,
      c.seats,
      c.healthScore,
      c.country,
      c.industry,
      c.owner,
      c.joinedAt.slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
