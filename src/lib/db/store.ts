import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import type {
  ActivityEvent,
  AnalyticsResponse,
  ApiKeyRecord,
  Customer,
  DatabaseState,
  DateRange,
  KpiMetric,
  OverviewResponse,
  PaginatedCustomersResponse,
  PlanTier,
  Role,
  StoredUser,
  User,
  WorkspaceSettings,
} from "@/types";
import { createInitialDatabase } from "./seed";
import { formatCurrency, getInitials } from "@/lib/utils";
import { hashPassword } from "@/lib/auth/password";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

// Persist state across Next.js hot reloads in Node runtime
const globalForStore = globalThis as unknown as {
  __pulseiqDb?: DatabaseState;
};

function canUseFileStore(): boolean {
  if (process.env.NODE_ENV === "test") return false;
  if (process.env.ENABLE_FILE_STORE === "false") return false;
  if (process.env.VERCEL === "1") return false;
  return true;
}

function loadDatabase(): DatabaseState {
  if (globalForStore.__pulseiqDb) {
    return globalForStore.__pulseiqDb;
  }

  if (canUseFileStore() && existsSync(STORE_PATH)) {
    try {
      const raw = readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed.customers && parsed.users && parsed.settings) {
        globalForStore.__pulseiqDb = parsed;
        return parsed;
      }
    } catch {
      // Fall through to fresh seed if corrupted
    }
  }

  const seeded = createInitialDatabase();
  globalForStore.__pulseiqDb = seeded;
  persistDatabase(seeded);
  return seeded;
}

function persistDatabase(db: DatabaseState): void {
  if (!canUseFileStore()) return;
  try {
    if (!existsSync(DATA_DIR)) {
      mkdirSync(DATA_DIR, { recursive: true });
    }
    writeFileSync(STORE_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Gracefully stay in-memory on read-only environments
  }
}

export function resetDatabaseForTest(): void {
  globalForStore.__pulseiqDb = createInitialDatabase();
}

export function sanitizeUser(user: StoredUser): User {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

function appendActivity(
  db: DatabaseState,
  event: Omit<ActivityEvent, "id" | "timestamp">
): void {
  db.activities.unshift({
    ...event,
    id: `act_${randomBytes(4).toString("hex")}`,
    timestamp: new Date().toISOString(),
  });
  if (db.activities.length > 40) {
    db.activities = db.activities.slice(0, 40);
  }
}

// ---------------------------------------------------------------------------
// Users & Auth
// ---------------------------------------------------------------------------

export function findUserByEmail(email: string): StoredUser | undefined {
  const db = loadDatabase();
  const normalized = email.trim().toLowerCase();
  return db.users.find((u) => u.email.toLowerCase() === normalized);
}

export function listUsers(): User[] {
  const db = loadDatabase();
  return db.users.map(sanitizeUser);
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  title?: string;
  role?: Role;
}): User {
  const db = loadDatabase();
  const normalizedEmail = input.email.trim().toLowerCase();
  const newUser: StoredUser = {
    id: `usr_${randomBytes(4).toString("hex")}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role ?? "MEMBER",
    title: input.title?.trim() || "Product Analyst",
    avatarInitials: getInitials(input.name),
    status: "ACTIVE",
    lastActiveAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(input.password),
  };
  db.users.push(newUser);
  appendActivity(db, {
    type: "TEAM",
    title: "New Account Registered",
    description: `${newUser.name} joined the workspace as ${newUser.role}.`,
    actor: newUser.name,
    severity: "info",
  });
  persistDatabase(db);
  return sanitizeUser(newUser);
}

export function inviteTeamMember(
  input: { name: string; email: string; title: string; role: Role },
  actorName: string
): User {
  const db = loadDatabase();
  const newUser: StoredUser = {
    id: `usr_${randomBytes(4).toString("hex")}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: input.role,
    title: input.title.trim(),
    avatarInitials: getInitials(input.name),
    status: "INVITED",
    lastActiveAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword("DemoPass123!"),
  };
  db.users.push(newUser);
  appendActivity(db, {
    type: "TEAM",
    title: "Team Member Invited",
    description: `${newUser.name} (${newUser.title}) invited with ${newUser.role} access.`,
    actor: actorName,
    severity: "info",
  });
  persistDatabase(db);
  return sanitizeUser(newUser);
}

export function updateUserRole(userId: string, role: Role, actorName: string): User | null {
  const db = loadDatabase();
  const target = db.users.find((u) => u.id === userId);
  if (!target) return null;
  target.role = role;
  appendActivity(db, {
    type: "TEAM",
    title: "Role Updated",
    description: `${target.name} role changed to ${role}.`,
    actor: actorName,
    severity: "info",
  });
  persistDatabase(db);
  return sanitizeUser(target);
}

// ---------------------------------------------------------------------------
// Customers CRUD + Query Engine
// ---------------------------------------------------------------------------

export interface CustomerQueryParams {
  search?: string;
  status?: "ALL" | Customer["status"];
  plan?: "ALL" | PlanTier;
  sortBy?: "companyName" | "mrr" | "healthScore" | "seats" | "lastActivityAt" | "joinedAt";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export function getAllCustomers(): Customer[] {
  return [...loadDatabase().customers];
}

export function queryCustomers(params: CustomerQueryParams): PaginatedCustomersResponse {
  const db = loadDatabase();
  const search = (params.search ?? "").trim().toLowerCase();
  const status = params.status ?? "ALL";
  const plan = params.plan ?? "ALL";
  const sortBy = params.sortBy ?? "mrr";
  const sortDir = params.sortDir ?? "desc";
  const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 8));

  const filtered = db.customers.filter((c) => {
    if (status !== "ALL" && c.status !== status) return false;
    if (plan !== "ALL" && c.plan !== plan) return false;
    if (search) {
      const hay = `${c.companyName} ${c.contactName} ${c.email} ${c.industry} ${c.country} ${c.owner}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    let cmp = 0;
    if (sortBy === "companyName") {
      cmp = a.companyName.localeCompare(b.companyName);
    } else if (sortBy === "mrr" || sortBy === "healthScore" || sortBy === "seats") {
      cmp = a[sortBy] - b[sortBy];
    } else {
      cmp = new Date(a[sortBy]).getTime() - new Date(b[sortBy]).getTime();
    }
    return sortDir === "asc" ? cmp : -cmp;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(params.page ?? 1, totalPages));
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  const nonChurned = filtered.filter((c) => c.status !== "CHURNED");
  const totalMrr = nonChurned.reduce((sum, c) => sum + c.mrr, 0);
  const avgHealth =
    filtered.length > 0
      ? Math.round(filtered.reduce((sum, c) => sum + c.healthScore, 0) / filtered.length)
      : 0;
  const activeCount = filtered.filter((c) => c.status === "ACTIVE").length;
  const atRiskCount = filtered.filter((c) => c.status === "AT_RISK").length;

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    summary: {
      totalMrr,
      avgHealth,
      activeCount,
      atRiskCount,
    },
  };
}

export function getCustomerById(id: string): Customer | null {
  const db = loadDatabase();
  return db.customers.find((c) => c.id === id) ?? null;
}

export function createCustomer(
  data: Omit<Customer, "id" | "lastActivityAt" | "joinedAt">,
  actorName: string
): Customer {
  const db = loadDatabase();
  const now = new Date().toISOString();
  const customer: Customer = {
    ...data,
    id: `cus_${randomBytes(4).toString("hex")}`,
    lastActivityAt: now,
    joinedAt: now,
  };
  db.customers.unshift(customer);
  appendActivity(db, {
    type: customer.status === "TRIAL" ? "NEW_SIGNUP" : "UPGRADE",
    title: "Customer Added",
    description: `${customer.companyName} (${customer.plan}) added at ${formatCurrency(customer.mrr)} MRR.`,
    actor: actorName,
    severity: "success",
  });
  persistDatabase(db);
  return customer;
}

export function updateCustomer(
  id: string,
  patch: Partial<Omit<Customer, "id" | "joinedAt">>,
  actorName: string
): Customer | null {
  const db = loadDatabase();
  const idx = db.customers.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const updated: Customer = {
    ...db.customers[idx],
    ...patch,
    lastActivityAt: new Date().toISOString(),
  };
  db.customers[idx] = updated;
  appendActivity(db, {
    type: updated.status === "AT_RISK" ? "CHURN_RISK" : "UPGRADE",
    title: "Customer Updated",
    description: `Updated ${updated.companyName} (${updated.status}, ${formatCurrency(updated.mrr)} MRR).`,
    actor: actorName,
    severity: updated.status === "AT_RISK" ? "warning" : "info",
  });
  persistDatabase(db);
  return updated;
}

export function deleteCustomer(id: string, actorName: string): Customer | null {
  const db = loadDatabase();
  const idx = db.customers.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const [removed] = db.customers.splice(idx, 1);
  appendActivity(db, {
    type: "CHURN_RISK",
    title: "Customer Removed",
    description: `${removed.companyName} was removed from the workspace.`,
    actor: actorName,
    severity: "danger",
  });
  persistDatabase(db);
  return removed;
}

// ---------------------------------------------------------------------------
// Overview & Analytics Aggregations
// ---------------------------------------------------------------------------

export function getOverviewData(range: DateRange): OverviewResponse {
  const db = loadDatabase();
  const activeCustomers = db.customers.filter((c) => c.status !== "CHURNED");
  const liveMrr = activeCustomers.reduce((sum, c) => sum + c.mrr, 0);
  const churnedMrr = db.customers
    .filter((c) => c.status === "CHURNED")
    .reduce((sum, c) => sum + c.mrr, 0);
  const atRiskCustomers = db.customers
    .filter((c) => c.status === "AT_RISK" || (c.status !== "CHURNED" && c.healthScore < 55))
    .sort((a, b) => a.healthScore - b.healthScore);
  const atRiskMrr = atRiskCustomers.reduce((sum, c) => sum + c.mrr, 0);

  const totalHistorical = db.monthlyHistory;
  let revenueSeries = totalHistorical;
  let growthFactor = 1;
  if (range === "7d") {
    revenueSeries = [
      { label: "Mon", mrr: Math.round(liveMrr * 0.962), arr: Math.round(liveMrr * 0.962 * 12), newMrr: 1200, churnedMrr: 200, activeCustomers: activeCustomers.length - 1 },
      { label: "Tue", mrr: Math.round(liveMrr * 0.969), arr: Math.round(liveMrr * 0.969 * 12), newMrr: 1400, churnedMrr: 180, activeCustomers: activeCustomers.length - 1 },
      { label: "Wed", mrr: Math.round(liveMrr * 0.977), arr: Math.round(liveMrr * 0.977 * 12), newMrr: 1950, churnedMrr: 240, activeCustomers: activeCustomers.length },
      { label: "Thu", mrr: Math.round(liveMrr * 0.984), arr: Math.round(liveMrr * 0.984 * 12), newMrr: 1600, churnedMrr: 150, activeCustomers: activeCustomers.length },
      { label: "Fri", mrr: Math.round(liveMrr * 0.991), arr: Math.round(liveMrr * 0.991 * 12), newMrr: 1800, churnedMrr: 120, activeCustomers: activeCustomers.length },
      { label: "Sat", mrr: Math.round(liveMrr * 0.996), arr: Math.round(liveMrr * 0.996 * 12), newMrr: 950, churnedMrr: 90, activeCustomers: activeCustomers.length },
      { label: "Sun", mrr: liveMrr, arr: liveMrr * 12, newMrr: 1100, churnedMrr: 100, activeCustomers: activeCustomers.length },
    ];
    growthFactor = 0.28;
  } else if (range === "30d") {
    revenueSeries = totalHistorical.slice(-6).map((pt, idx, arr) =>
      idx === arr.length - 1 ? { ...pt, mrr: liveMrr, arr: liveMrr * 12, activeCustomers: activeCustomers.length } : pt
    );
    growthFactor = 1;
  } else if (range === "90d") {
    revenueSeries = totalHistorical.slice(-9).map((pt, idx, arr) =>
      idx === arr.length - 1 ? { ...pt, mrr: liveMrr, arr: liveMrr * 12, activeCustomers: activeCustomers.length } : pt
    );
    growthFactor = 1.65;
  } else {
    revenueSeries = totalHistorical.map((pt, idx, arr) =>
      idx === arr.length - 1 ? { ...pt, mrr: liveMrr, arr: liveMrr * 12, activeCustomers: activeCustomers.length } : pt
    );
    growthFactor = 3.2;
  }

  const churnRate =
    liveMrr + churnedMrr > 0 ? Number(((churnedMrr / (liveMrr + churnedMrr)) * 100).toFixed(1)) : 0;
  const avgHealth =
    activeCustomers.length > 0
      ? Math.round(activeCustomers.reduce((s, c) => s + c.healthScore, 0) / activeCustomers.length)
      : 0;

  const kpis: KpiMetric[] = [
    {
      id: "mrr",
      label: "Monthly Recurring Revenue",
      value: formatCurrency(liveMrr, db.settings.currency),
      rawValue: liveMrr,
      changePct: Number((8.4 * (range === "7d" ? 0.45 : growthFactor > 2 ? 1.9 : 1)).toFixed(1)),
      trend: "up",
      positiveIsGood: true,
      subtitle: `${formatCurrency(liveMrr * 12, db.settings.currency, true)} annualized run rate`,
      sparkline: revenueSeries.map((p) => p.mrr),
    },
    {
      id: "active_accounts",
      label: "Active Accounts",
      value: String(activeCustomers.length),
      rawValue: activeCustomers.length,
      changePct: Number((12.5 * (range === "7d" ? 0.35 : 1)).toFixed(1)),
      trend: "up",
      positiveIsGood: true,
      subtitle: `${db.customers.filter((c) => c.status === "TRIAL").length} active trials in pipeline`,
      sparkline: revenueSeries.map((p) => p.activeCustomers),
    },
    {
      id: "churn_rate",
      label: "Logo / MRR Churn",
      value: `${churnRate.toFixed(1)}%`,
      rawValue: churnRate,
      changePct: -0.6,
      trend: "down",
      positiveIsGood: false,
      subtitle: `${formatCurrency(atRiskMrr, db.settings.currency)} currently flagged at risk`,
      sparkline: [4.3, 4.1, 3.9, 3.8, 3.6, churnRate],
    },
    {
      id: "health_score",
      label: "Avg. Health Score",
      value: `${avgHealth}/100`,
      rawValue: avgHealth,
      changePct: 4.2,
      trend: "up",
      positiveIsGood: true,
      subtitle: `${atRiskCustomers.length} accounts need CS outreach`,
      sparkline: [72, 74, 75, 76, 78, avgHealth],
    },
  ];

  const plans: PlanTier[] = ["ENTERPRISE", "GROWTH", "STARTER"];
  const planBreakdown = plans.map((plan) => {
    const group = activeCustomers.filter((c) => c.plan === plan);
    const mrr = group.reduce((sum, c) => sum + c.mrr, 0);
    return {
      plan,
      count: group.length,
      mrr,
      share: liveMrr > 0 ? Math.round((mrr / liveMrr) * 100) : 0,
    };
  });

  const topAccount = [...activeCustomers].sort((a, b) => b.mrr - a.mrr)[0];
  const topRisk = atRiskCustomers[0];

  return {
    range,
    kpis,
    revenueSeries,
    planBreakdown,
    atRiskCustomers: atRiskCustomers.slice(0, 5),
    recentActivity: db.activities.slice(0, 6),
    aiSummary: {
      headline: `MRR is trending at ${formatCurrency(liveMrr, db.settings.currency)} with ${atRiskCustomers.length} accounts requiring proactive retention outreach.`,
      bullets: [
        topAccount
          ? `Top account ${topAccount.companyName} (${topAccount.plan}) contributes ${formatCurrency(topAccount.mrr)}/mo with a ${topAccount.healthScore}/100 health score.`
          : "Enterprise accounts generate the majority of recurring revenue.",
        topRisk
          ? `Highest churn risk: ${topRisk.companyName} (${formatCurrency(topRisk.mrr)} MRR, health ${topRisk.healthScore}/100). Prioritize an executive check-in this week.`
          : "No critical churn risks detected in the current window.",
        `Enterprise tier drives ${planBreakdown[0]?.share ?? 0}% of total MRR across ${planBreakdown[0]?.count ?? 0} active customers.`,
      ],
      generatedAt: new Date().toISOString(),
      provider: getActiveAiProviderLabel(),
    },
  };
}

export function getAnalyticsData(range: DateRange): AnalyticsResponse {
  const mult = range === "7d" ? 0.25 : range === "30d" ? 1 : range === "90d" ? 2.8 : 11.4;
  return {
    range,
    channels: [
      { channel: "Organic Search", visitors: Math.round(18400 * mult), signups: Math.round(620 * mult), paid: Math.round(78 * mult), revenue: Math.round(38400 * mult) },
      { channel: "Product-Led Referral", visitors: Math.round(9200 * mult), signups: Math.round(480 * mult), paid: Math.round(92 * mult), revenue: Math.round(44900 * mult) },
      { channel: "Partner Ecosystem", visitors: Math.round(5100 * mult), signups: Math.round(210 * mult), paid: Math.round(44 * mult), revenue: Math.round(27600 * mult) },
      { channel: "Paid Social", visitors: Math.round(12600 * mult), signups: Math.round(290 * mult), paid: Math.round(31 * mult), revenue: Math.round(14200 * mult) },
      { channel: "Direct & Outbound", visitors: Math.round(4800 * mult), signups: Math.round(190 * mult), paid: Math.round(39 * mult), revenue: Math.round(32100 * mult) },
    ],
    featureAdoption: [
      { feature: "Executive KPI Dashboards", adoptionPct: 94, activeAccounts: 21, trendPct: 3.1 },
      { feature: "AI Revenue Copilot", adoptionPct: 82, activeAccounts: 18, trendPct: 16.4 },
      { feature: "Churn Risk Alerts", adoptionPct: 76, activeAccounts: 17, trendPct: 9.8 },
      { feature: "CSV & Warehouse Exports", adoptionPct: 68, activeAccounts: 15, trendPct: 5.2 },
      { feature: "Role-Based Access (RBAC)", adoptionPct: 61, activeAccounts: 13, trendPct: 7.5 },
    ],
    cohorts: [
      { cohort: "Jul 2026", size: 32, retention: [100, 94, 91, 88, 86, 84] },
      { cohort: "Aug 2026", size: 38, retention: [100, 95, 92, 90, 88] },
      { cohort: "Sep 2026", size: 41, retention: [100, 96, 94, 91] },
      { cohort: "Oct 2026", size: 45, retention: [100, 96, 93] },
      { cohort: "Nov 2026", size: 52, retention: [100, 97] },
      { cohort: "Dec 2026", size: 58, retention: [100] },
    ],
    aiUsage: [
      { label: "W1", requests: Math.round(1120 * Math.min(mult, 4)), tokensK: Math.round(860 * Math.min(mult, 4)), avgLatencyMs: 640 },
      { label: "W2", requests: Math.round(1380 * Math.min(mult, 4)), tokensK: Math.round(1040 * Math.min(mult, 4)), avgLatencyMs: 595 },
      { label: "W3", requests: Math.round(1690 * Math.min(mult, 4)), tokensK: Math.round(1290 * Math.min(mult, 4)), avgLatencyMs: 560 },
      { label: "W4", requests: Math.round(1940 * Math.min(mult, 4)), tokensK: Math.round(1480 * Math.min(mult, 4)), avgLatencyMs: 520 },
      { label: "W5", requests: Math.round(2210 * Math.min(mult, 4)), tokensK: Math.round(1720 * Math.min(mult, 4)), avgLatencyMs: 490 },
      { label: "W6", requests: Math.round(2560 * Math.min(mult, 4)), tokensK: Math.round(1960 * Math.min(mult, 4)), avgLatencyMs: 465 },
    ],
    totals: {
      nrr: 118.4,
      ltvCacRatio: 4.8,
      paybackMonths: 8.2,
      avgSessionMin: 14.6,
    },
  };
}

// ---------------------------------------------------------------------------
// Settings, API Keys & Notifications
// ---------------------------------------------------------------------------

export function getSettings(): WorkspaceSettings {
  return loadDatabase().settings;
}

export function updateSettings(patch: Partial<WorkspaceSettings>, actorName: string): WorkspaceSettings {
  const db = loadDatabase();
  db.settings = {
    ...db.settings,
    ...patch,
    notifications: {
      ...db.settings.notifications,
      ...(patch.notifications ?? {}),
    },
  };
  appendActivity(db, {
    type: "TEAM",
    title: "Workspace Settings Updated",
    description: `Updated preferences for ${db.settings.workspaceName}.`,
    actor: actorName,
    severity: "info",
  });
  persistDatabase(db);
  return db.settings;
}

export function listApiKeys(): ApiKeyRecord[] {
  return [...loadDatabase().apiKeys];
}

export function createApiKey(
  input: { name: string; scopes: string[] },
  actorName: string
): { record: ApiKeyRecord; rawSecret: string } {
  const db = loadDatabase();
  const secretBody = randomBytes(16).toString("hex");
  const rawSecret = `pq_live_${secretBody}`;
  const prefix = `pq_live_${secretBody.slice(0, 4)}...${secretBody.slice(-4)}`;
  const record: ApiKeyRecord = {
    id: `key_${randomBytes(4).toString("hex")}`,
    name: input.name.trim(),
    prefix,
    scopes: input.scopes,
    createdBy: actorName,
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
    revoked: false,
  };
  db.apiKeys.unshift(record);
  appendActivity(db, {
    type: "API_KEY",
    title: "API Key Created",
    description: `Generated key "${record.name}" (${record.scopes.join(", ")}).`,
    actor: actorName,
    severity: "info",
  });
  persistDatabase(db);
  return { record, rawSecret };
}

export function revokeApiKey(id: string, actorName: string): ApiKeyRecord | null {
  const db = loadDatabase();
  const target = db.apiKeys.find((k) => k.id === id);
  if (!target) return null;
  target.revoked = true;
  appendActivity(db, {
    type: "API_KEY",
    title: "API Key Revoked",
    description: `Revoked API key "${target.name}".`,
    actor: actorName,
    severity: "warning",
  });
  persistDatabase(db);
  return target;
}

export function listNotifications() {
  return [...loadDatabase().notifications];
}

export function getActiveAiProviderLabel(): string {
  if (process.env.OPENAI_API_KEY) {
    return `OpenAI (${process.env.OPENAI_MODEL || "gpt-4o-mini"})`;
  }
  if (process.env.GEMINI_API_KEY) {
    return `Gemini (${process.env.GEMINI_MODEL || "auto-discovered flash"})`;
  }
  return "Demo Engine (Data-Grounded)";
}
