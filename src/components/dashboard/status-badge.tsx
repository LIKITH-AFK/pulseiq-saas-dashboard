import type { CustomerStatus, PlanTier, Role } from "@/types";
import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: CustomerStatus }) {
  const map: Record<CustomerStatus, { label: string; variant: "success" | "info" | "warning" | "danger" }> = {
    ACTIVE: { label: "Active", variant: "success" },
    TRIAL: { label: "Trial", variant: "info" },
    AT_RISK: { label: "At Risk", variant: "warning" },
    CHURNED: { label: "Churned", variant: "danger" },
  };
  const cfg = map[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function PlanBadge({ plan }: { plan: PlanTier }) {
  const map: Record<PlanTier, { label: string; variant: "default" | "secondary" | "outline" }> = {
    ENTERPRISE: { label: "Enterprise", variant: "default" },
    GROWTH: { label: "Growth", variant: "secondary" },
    STARTER: { label: "Starter", variant: "outline" },
  };
  const cfg = map[plan];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function RoleBadge({ role }: { role: Role }) {
  const map: Record<Role, { label: string; variant: "default" | "info" | "outline" }> = {
    ADMIN: { label: "Admin", variant: "default" },
    MEMBER: { label: "Member", variant: "info" },
    VIEWER: { label: "Viewer", variant: "outline" },
  };
  const cfg = map[role];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
