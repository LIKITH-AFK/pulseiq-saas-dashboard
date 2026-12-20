"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Check, Copy, KeyRound, Loader2, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import type { ApiKeyRecord, Role, WorkspaceSettings } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatRelativeTime } from "@/lib/utils";

export function SettingsClient({ userRole }: { userRole: Role }) {
  const isAdmin = userRole === "ADMIN";
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const [settings, setSettings] = React.useState<WorkspaceSettings | null>(null);
  const [apiKeys, setApiKeys] = React.useState<ApiKeyRecord[]>([]);
  const [aiLabel, setAiLabel] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [newKeyName, setNewKeyName] = React.useState("");
  const [revealedSecret, setRevealedSecret] = React.useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = React.useState(false);
  const [toast, setToast] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  React.useEffect(() => {
    setMounted(true);
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) {
          setSettings(json.settings);
          setApiKeys(json.apiKeys ?? []);
          setAiLabel(json.aiProvider?.label ?? "");
        }
      });
  }, []);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings || !isAdmin) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceName: settings.workspaceName,
          timezone: settings.timezone,
          currency: settings.currency,
          notifications: settings.notifications,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "error", text: json?.error || "Failed to save settings." });
        return;
      }
      setSettings(json.settings);
      setToast({ type: "success", text: "Workspace settings saved." });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const res = await fetch("/api/settings/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newKeyName.trim(),
        scopes: ["read:metrics", "read:customers", "ai:query"],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "error", text: json?.error || "Unable to create key." });
      return;
    }
    setApiKeys((prev) => [json.apiKey, ...prev]);
    setRevealedSecret(json.secret);
    setNewKeyName("");
    setToast({ type: "success", text: `API key "${json.apiKey.name}" generated.` });
  }

  async function handleRevokeKey(id: string) {
    const res = await fetch(`/api/settings/keys?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "error", text: json?.error || "Failed to revoke key." });
      return;
    }
    setApiKeys((prev) => prev.map((k) => (k.id === id ? json.apiKey : k)));
    setToast({ type: "success", text: "API key revoked." });
  }

  if (!settings) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure workspace metadata, appearance, AI provider status, and API access keys.
        </p>
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            You are viewing settings as <strong>{userRole}</strong>. Only Admins can save workspace
            or API key changes.
          </span>
        </div>
      )}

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

      {/* AI Provider Status */}
      <Card className="border-indigo-200/70 dark:border-indigo-500/30">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Generative AI Provider
            </CardTitle>
            <CardDescription>
              Configured securely via server environment variables (<code className="font-mono text-xs">OPENAI_API_KEY</code> or <code className="font-mono text-xs">GEMINI_API_KEY</code>).
            </CardDescription>
          </div>
          <Badge variant="default">{aiLabel || settings.aiModelLabel}</Badge>
        </CardHeader>
      </Card>

      {/* General & Notifications Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>General Preferences</CardTitle>
            <CardDescription>Workspace identity and default financial formatting.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ws-name">Workspace Name</Label>
              <Input
                id="ws-name"
                value={settings.workspaceName}
                disabled={!isAdmin}
                onChange={(e) => setSettings({ ...settings, workspaceName: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ws-tz">Timezone</Label>
              <select
                id="ws-tz"
                disabled={!isAdmin}
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm disabled:opacity-60"
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ws-curr">Reporting Currency</Label>
              <select
                id="ws-curr"
                disabled={!isAdmin}
                value={settings.currency}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    currency: e.target.value as WorkspaceSettings["currency"],
                  })
                }
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm disabled:opacity-60"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alert Notifications</CardTitle>
            <CardDescription>Choose which telemetry events notify workspace owners.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: "churnAlerts", label: "Churn Risk Alerts", desc: "Notify when an account health score drops below 55." },
              { key: "aiAnomalies", label: "AI Anomaly Detection", desc: "Flag unexpected seat or usage drops automatically." },
              { key: "weeklyDigest", label: "Weekly Executive Digest", desc: "Send Monday morning MRR & NRR brief." },
              { key: "billingUpdates", label: "Billing & Failed Invoices", desc: "Alert finance leads on payment retries." },
            ].map((item) => {
              const k = item.key as keyof WorkspaceSettings["notifications"];
              return (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={settings.notifications[k]}
                    disabled={!isAdmin}
                    aria-label={item.label}
                    onCheckedChange={(checked) =>
                      setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, [k]: checked },
                      })
                    }
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {isAdmin && (
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        )}
      </form>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Select your preferred color theme across sessions.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {["light", "dark", "system"].map((mode) => (
            <Button
              key={mode}
              variant={mounted && theme === mode ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme(mode)}
              className="capitalize"
            >
              {mode}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* API Keys */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            API Access Keys
          </CardTitle>
          <CardDescription>
            Scoped tokens for integrating warehouse pipelines or BI tools. Secrets are masked after creation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {revealedSecret && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                Copy your new API key now — it will not be shown again:
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 rounded bg-card px-2.5 py-1.5 font-mono text-xs border border-border">
                  {revealedSecret}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(revealedSecret);
                    setCopiedSecret(true);
                    setTimeout(() => setCopiedSecret(false), 2000);
                  }}
                >
                  {copiedSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          )}

          {isAdmin && (
            <form onSubmit={handleCreateKey} className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="New key label (e.g., Snowflake Reverse ETL)"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                aria-label="New API key name"
              />
              <Button type="submit" disabled={!newKeyName.trim()}>
                Generate Key
              </Button>
            </form>
          )}

          <div className="divide-y divide-border rounded-lg border border-border">
            {apiKeys.map((key) => (
              <div key={key.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{key.name}</p>
                    <Badge variant={key.revoked ? "danger" : "success"}>
                      {key.revoked ? "Revoked" : "Active"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">{key.prefix}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Created {formatRelativeTime(key.createdAt)} · Scopes: {key.scopes.join(", ")}
                  </p>
                </div>
                {isAdmin && !key.revoked && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleRevokeKey(key.id)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
