"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  Customer,
  CustomerStatus,
  PaginatedCustomersResponse,
  PlanTier,
  Role,
} from "@/types";
import { PlanBadge, StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createCustomerSchema } from "@/lib/validation/schemas";
import { buildCustomersCsv, formatCurrency, formatRelativeTime, formatShortDate } from "@/lib/utils";

type SortBy = "companyName" | "mrr" | "healthScore" | "seats" | "lastActivityAt";

const EMPTY_FORM = {
  companyName: "",
  contactName: "",
  email: "",
  plan: "GROWTH" as PlanTier,
  status: "ACTIVE" as CustomerStatus,
  mrr: "4500",
  seats: "25",
  healthScore: "85",
  country: "United States",
  industry: "SaaS",
  owner: "Alex Morgan",
  notes: "",
};

export function CustomersClient({ userRole }: { userRole: Role }) {
  const searchParams = useSearchParams();
  const canEdit = userRole === "ADMIN" || userRole === "MEMBER";
  const canDelete = userRole === "ADMIN";

  const [searchInput, setSearchInput] = React.useState(searchParams.get("search") ?? "");
  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [status, setStatus] = React.useState<string>(searchParams.get("status") ?? "ALL");
  const [plan, setPlan] = React.useState<string>("ALL");
  const [sortBy, setSortBy] = React.useState<SortBy>("mrr");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);

  const [data, setData] = React.useState<PaginatedCustomersResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<Customer | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  // Detail drawer state
  const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);
  const [aiBrief, setAiBrief] = React.useState<{
    headline: string;
    bullets: string[];
    provider: string;
  } | null>(null);
  const [loadingBrief, setLoadingBrief] = React.useState(false);

  // Debounce search query
  React.useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchCustomers = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      search,
      status,
      plan,
      sortBy,
      sortDir,
      page: String(page),
      pageSize: "8",
    });
    try {
      const res = await fetch(`/api/customers?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Failed to load customers.");
        return;
      }
      setData(json as PaginatedCustomersResponse);
    } catch {
      setError("Network error while loading customers.");
    } finally {
      setLoading(false);
    }
  }, [search, status, plan, sortBy, sortDir, page]);

  React.useEffect(() => {
    void fetchCustomers();
  }, [fetchCustomers]);

  function toggleSort(col: SortBy) {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir(col === "companyName" ? "asc" : "desc");
    }
    setPage(1);
  }

  function openCreateModal() {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(customer: Customer) {
    setEditingCustomer(customer);
    setForm({
      companyName: customer.companyName,
      contactName: customer.contactName,
      email: customer.email,
      plan: customer.plan,
      status: customer.status,
      mrr: String(customer.mrr),
      seats: String(customer.seats),
      healthScore: String(customer.healthScore),
      country: customer.country,
      industry: customer.industry,
      owner: customer.owner,
      notes: customer.notes ?? "",
    });
    setFormErrors({});
    setModalOpen(true);
  }

  async function handleSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    setFormErrors({});

    const parsed = createCustomerSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(errs)) {
        if (v?.[0]) mapped[k] = v[0];
      }
      setFormErrors(mapped);
      return;
    }

    setSaving(true);
    try {
      const url = editingCustomer ? `/api/customers/${editingCustomer.id}` : "/api/customers";
      const method = editingCustomer ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "error", text: json?.error || "Could not save customer." });
        return;
      }
      setModalOpen(false);
      setToast({
        type: "success",
        text: editingCustomer
          ? `Updated ${json.customer.companyName}.`
          : `Added ${json.customer.companyName}.`,
      });
      if (selectedCustomer && editingCustomer?.id === selectedCustomer.id) {
        setSelectedCustomer(json.customer);
      }
      await fetchCustomers();
    } catch {
      setToast({ type: "error", text: "Network error while saving customer." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customer: Customer) {
    if (!window.confirm(`Delete ${customer.companyName}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/customers/${customer.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "error", text: json?.error || "Failed to delete customer." });
        return;
      }
      setToast({ type: "success", text: `Removed ${customer.companyName}.` });
      if (selectedCustomer?.id === customer.id) setSelectedCustomer(null);
      await fetchCustomers();
    } catch {
      setToast({ type: "error", text: "Network error while deleting customer." });
    }
  }

  async function handleExportCsv() {
    const res = await fetch(
      `/api/customers?search=${encodeURIComponent(search)}&status=${status}&plan=${plan}&sortBy=${sortBy}&sortDir=${sortDir}&page=1&pageSize=100`
    );
    if (!res.ok) {
      setToast({ type: "error", text: "Failed to export CSV." });
      return;
    }
    const json = (await res.json()) as PaginatedCustomersResponse;
    const csv = buildCustomersCsv(json.items);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pulseiq-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast({ type: "success", text: `Exported ${json.items.length} customer records to CSV.` });
  }

  async function handleInspectCustomer(customer: Customer) {
    setSelectedCustomer(customer);
    setAiBrief(null);
    setLoadingBrief(true);
    try {
      const res = await fetch("/api/ai/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "customer", customerId: customer.id }),
      });
      const json = await res.json();
      if (res.ok && json.insight) {
        setAiBrief(json.insight);
      }
    } finally {
      setLoadingBrief(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customer Accounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search, filter, sort, export, and inspect account health across your SaaS base.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          {canEdit ? (
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Add Customer
            </Button>
          ) : (
            <Badge variant="outline" className="py-1.5">
              Read-only ({userRole})
            </Badge>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Summary Metrics Strip */}
      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Filtered Accounts</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{data.total}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Filtered Live MRR</p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {formatCurrency(data.summary.totalMrr)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Avg. Health Score</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{data.summary.avgHealth}/100</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">At-Risk Accounts</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {data.summary.atRiskCount}
            </p>
          </Card>
        </div>
      )}

      {/* Filters Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search company, contact, industry, or owner..."
              className="pl-9"
              aria-label="Search customers"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="TRIAL">Trial</option>
              <option value="AT_RISK">At Risk</option>
              <option value="CHURNED">Churned</option>
            </select>

            <select
              aria-label="Filter by plan"
              value={plan}
              onChange={(e) => {
                setPlan(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All Plans</option>
              <option value="ENTERPRISE">Enterprise</option>
              <option value="GROWTH">Growth</option>
              <option value="STARTER">Starter</option>
            </select>

            {(searchInput || status !== "ALL" || plan !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setStatus("ALL");
                  setPlan("ALL");
                  setPage(1);
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Data Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("companyName")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    Company
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("mrr")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    MRR
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("seats")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    Seats
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("healthScore")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    Health
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && !data ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 py-3">
                      <Skeleton className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              ) : data && data.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <p className="font-medium text-foreground">No matching customers found</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Try adjusting your search query or clearing active filters.
                    </p>
                  </td>
                </tr>
              ) : (
                data?.items.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void handleInspectCustomer(customer)}
                        className="text-left group cursor-pointer"
                      >
                        <p className="font-semibold text-foreground group-hover:text-primary group-hover:underline">
                          {customer.companyName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {customer.contactName} · {customer.industry}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <PlanBadge plan={customer.plan} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={customer.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(customer.mrr)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                      {customer.seats}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-semibold tabular-nums ${
                          customer.healthScore >= 80
                            ? "text-emerald-600 dark:text-emerald-400"
                            : customer.healthScore >= 55
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {customer.healthScore}
                      </span>
                      <span className="text-xs text-muted-foreground">/100</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      <p>{customer.owner}</p>
                      <p className="text-[11px] opacity-80">
                        {formatRelativeTime(customer.lastActivityAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`AI inspect ${customer.companyName}`}
                          onClick={() => void handleInspectCustomer(customer)}
                          title="AI Health Brief"
                        >
                          <Sparkles className="h-4 w-4 text-primary" />
                        </Button>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${customer.companyName}`}
                            onClick={() => openEditModal(customer)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${customer.companyName}`}
                            onClick={() => void handleDelete(customer)}
                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <p>
              Showing{" "}
              <span className="font-medium text-foreground">
                {(data.page - 1) * data.pageSize + 1}–
                {Math.min(data.page * data.pageSize, data.total)}
              </span>{" "}
              of <span className="font-medium text-foreground">{data.total}</span> customers
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="px-2 font-medium text-foreground tabular-nums">
                Page {data.page} / {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={data.page >= data.totalPages || loading}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Customer Detail & AI Assessment Drawer */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedCustomer.companyName} details`}
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            onClick={() => setSelectedCustomer(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl overflow-y-auto">
            <div className="sticky top-0 flex items-start justify-between border-b border-border bg-card p-5">
              <div>
                <h2 className="text-lg font-bold">{selectedCustomer.companyName}</h2>
                <p className="text-xs text-muted-foreground">
                  {selectedCustomer.industry} · {selectedCustomer.country}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <PlanBadge plan={selectedCustomer.plan} />
                  <StatusBadge status={selectedCustomer.status} />
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close detail drawer"
                onClick={() => setSelectedCustomer(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">MRR</p>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {formatCurrency(selectedCustomer.mrr)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Seats</p>
                  <p className="mt-1 text-base font-bold tabular-nums">{selectedCustomer.seats}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Health</p>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {selectedCustomer.healthScore}/100
                  </p>
                </div>
              </div>

              {/* AI Risk Assessment */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-950/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Account Health Brief
                  </span>
                  {aiBrief && (
                    <span className="text-[10px] text-muted-foreground">{aiBrief.provider}</span>
                  )}
                </div>
                {loadingBrief ? (
                  <div className="mt-3 space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-5/6" />
                    <Skeleton className="h-3 w-4/6" />
                  </div>
                ) : aiBrief ? (
                  <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                    <p className="font-semibold text-foreground">{aiBrief.headline}</p>
                    <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                      {aiBrief.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Primary Contact</span>
                  <span className="font-medium">{selectedCustomer.contactName}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-mono text-xs">{selectedCustomer.email}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Account Owner</span>
                  <span className="font-medium">{selectedCustomer.owner}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Joined Date</span>
                  <span className="font-medium">{formatShortDate(selectedCustomer.joinedAt)}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Last Activity</span>
                  <span className="font-medium">
                    {formatRelativeTime(selectedCustomer.lastActivityAt)}
                  </span>
                </div>
              </div>

              {selectedCustomer.notes && (
                <div className="rounded-lg bg-muted/60 p-3.5 text-xs leading-relaxed">
                  <p className="font-semibold text-foreground mb-1">Account Notes</p>
                  <p className="text-muted-foreground">{selectedCustomer.notes}</p>
                </div>
              )}

              {canEdit && (
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() => openEditModal(selectedCustomer)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Account Record
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? "Edit Customer" : "Add New Customer"}</DialogTitle>
            <DialogDescription>
              All fields are validated with Zod on both client and server before saving.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCustomer} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-company">Company Name</Label>
                <Input
                  id="c-company"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  required
                />
                {formErrors.companyName && (
                  <p className="text-xs text-rose-600">{formErrors.companyName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-contact">Contact Name</Label>
                <Input
                  id="c-contact"
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  required
                />
                {formErrors.contactName && (
                  <p className="text-xs text-rose-600">{formErrors.contactName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-email">Contact Email</Label>
                <Input
                  id="c-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
                {formErrors.email && <p className="text-xs text-rose-600">{formErrors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-owner">Account Owner</Label>
                <Input
                  id="c-owner"
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-plan">Plan Tier</Label>
                <select
                  id="c-plan"
                  value={form.plan}
                  onChange={(e) => setForm({ ...form, plan: e.target.value as PlanTier })}
                  className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="ENTERPRISE">Enterprise</option>
                  <option value="GROWTH">Growth</option>
                  <option value="STARTER">Starter</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-status">Status</Label>
                <select
                  id="c-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as CustomerStatus })}
                  className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="TRIAL">Trial</option>
                  <option value="AT_RISK">At Risk</option>
                  <option value="CHURNED">Churned</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-mrr">MRR (USD)</Label>
                <Input
                  id="c-mrr"
                  type="number"
                  min={0}
                  value={form.mrr}
                  onChange={(e) => setForm({ ...form, mrr: e.target.value })}
                />
                {formErrors.mrr && <p className="text-xs text-rose-600">{formErrors.mrr}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-seats">Seats</Label>
                <Input
                  id="c-seats"
                  type="number"
                  min={1}
                  value={form.seats}
                  onChange={(e) => setForm({ ...form, seats: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-health">Health Score (0-100)</Label>
                <Input
                  id="c-health"
                  type="number"
                  min={0}
                  max={100}
                  value={form.healthScore}
                  onChange={(e) => setForm({ ...form, healthScore: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-industry">Industry</Label>
                <Input
                  id="c-industry"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-notes">Notes (optional)</Label>
              <Textarea
                id="c-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Key signals, renewal context, or CS follow-ups..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingCustomer ? "Save Changes" : "Create Customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
