export type Role = "ADMIN" | "MEMBER" | "VIEWER";

export type CustomerStatus = "ACTIVE" | "TRIAL" | "AT_RISK" | "CHURNED";
export type PlanTier = "ENTERPRISE" | "GROWTH" | "STARTER";
export type DateRange = "7d" | "30d" | "90d" | "12m";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  avatarInitials: string;
  status: "ACTIVE" | "INVITED";
  lastActiveAt: string;
  createdAt: string;
}

export interface StoredUser extends User {
  passwordHash: string;
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  title: string;
  avatarInitials: string;
  exp: number;
  iat: number;
}

export interface Customer {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  plan: PlanTier;
  status: CustomerStatus;
  mrr: number;
  seats: number;
  healthScore: number; // 0 - 100
  country: string;
  industry: string;
  owner: string;
  lastActivityAt: string;
  joinedAt: string;
  notes?: string;
}

export interface RevenuePoint {
  label: string;
  mrr: number;
  arr: number;
  newMrr: number;
  churnedMrr: number;
  activeCustomers: number;
}

export interface ActivityEvent {
  id: string;
  type: "UPGRADE" | "NEW_SIGNUP" | "CHURN_RISK" | "AI_INSIGHT" | "TEAM" | "API_KEY";
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  severity: "info" | "success" | "warning" | "danger";
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
  revoked: boolean;
}

export interface WorkspaceSettings {
  workspaceName: string;
  workspaceSlug: string;
  timezone: string;
  currency: "USD" | "EUR" | "GBP";
  aiModelLabel: string;
  notifications: {
    churnAlerts: boolean;
    weeklyDigest: boolean;
    aiAnomalies: boolean;
    billingUpdates: boolean;
  };
}

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  rawValue: number;
  changePct: number;
  trend: "up" | "down" | "neutral";
  positiveIsGood: boolean;
  subtitle: string;
  sparkline: number[];
}

export interface OverviewResponse {
  range: DateRange;
  kpis: KpiMetric[];
  revenueSeries: RevenuePoint[];
  planBreakdown: Array<{ plan: PlanTier; count: number; mrr: number; share: number }>;
  atRiskCustomers: Customer[];
  recentActivity: ActivityEvent[];
  aiSummary: {
    headline: string;
    bullets: string[];
    generatedAt: string;
    provider: string;
  };
}

export interface PaginatedCustomersResponse {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalMrr: number;
    avgHealth: number;
    activeCount: number;
    atRiskCount: number;
  };
}

export interface AnalyticsResponse {
  range: DateRange;
  channels: Array<{ channel: string; visitors: number; signups: number; paid: number; revenue: number }>;
  featureAdoption: Array<{ feature: string; adoptionPct: number; activeAccounts: number; trendPct: number }>;
  cohorts: Array<{ cohort: string; size: number; retention: number[] }>;
  aiUsage: Array<{ label: string; requests: number; tokensK: number; avgLatencyMs: number }>;
  totals: {
    nrr: number;
    ltvCacRatio: number;
    paybackMonths: number;
    avgSessionMin: number;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  category: "risk" | "revenue" | "ai" | "system";
}

export interface DatabaseState {
  users: StoredUser[];
  customers: Customer[];
  activities: ActivityEvent[];
  apiKeys: ApiKeyRecord[];
  notifications: NotificationItem[];
  settings: WorkspaceSettings;
  monthlyHistory: RevenuePoint[];
}

export interface ApiErrorBody {
  error: string;
  code: string;
  details?: Record<string, string[]>;
}
