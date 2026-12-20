"use client";

import * as React from "react";
import { Check, Loader2, Shield, UserPlus, X } from "lucide-react";
import type { Role, User } from "@/types";
import { RoleBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatRelativeTime } from "@/lib/utils";

const PERMISSIONS_MATRIX = [
  { capability: "View dashboards & AI Copilot", admin: true, member: true, viewer: true },
  { capability: "Create & edit customer records", admin: true, member: true, viewer: false },
  { capability: "Delete customer records", admin: true, member: false, viewer: false },
  { capability: "Invite members & modify roles", admin: true, member: false, viewer: false },
  { capability: "Manage workspace settings & API keys", admin: true, member: false, viewer: false },
];

export function TeamClient({ currentUserId, currentUserRole }: { currentUserId: string; currentUserRole: Role }) {
  const isAdmin = currentUserRole === "ADMIN";
  const [members, setMembers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [toast, setToast] = React.useState<{ type: "success" | "error"; text: string } | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteForm, setInviteForm] = React.useState({
    name: "",
    email: "",
    title: "Revenue Analyst",
    role: "VIEWER" as Role,
  });
  const [saving, setSaving] = React.useState(false);

  const loadMembers = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/team");
      if (res.ok) {
        const json = await res.json();
        setMembers(json.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  async function handleRoleChange(memberId: string, role: Role) {
    const res = await fetch(`/api/team/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "error", text: json?.error || "Failed to update role." });
      return;
    }
    setMembers((prev) => prev.map((m) => (m.id === memberId ? json.member : m)));
    setToast({ type: "success", text: `Updated ${json.member.name} to ${role}.` });
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "error", text: json?.error || "Could not send invite." });
        return;
      }
      setMembers((prev) => [...prev, json.member]);
      setInviteOpen(false);
      setInviteForm({ name: "", email: "", title: "Revenue Analyst", role: "VIEWER" });
      setToast({ type: "success", text: `Invited ${json.member.name} (${json.member.role}).` });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team & Access Control</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage workspace seats and review backend-enforced RBAC permissions.
          </p>
        </div>

        {isAdmin ? (
          <Button size="sm" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Invite Member
          </Button>
        ) : (
          <Badge variant="outline" className="gap-1 py-1.5">
            <Shield className="h-3.5 w-3.5" />
            Admin required to modify roles
          </Badge>
        )}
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

      {/* Member Directory */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Workspace Members ({members.length})</CardTitle>
          <CardDescription>Changes to roles take effect immediately on backend API guards.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Member</th>
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Last Active</th>
                <th className="px-5 py-3 font-medium text-right">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                    Loading team directory...
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {m.avatarInitials}
                        </div>
                        <div>
                          <p className="font-semibold">
                            {m.name}{" "}
                            {m.id === currentUserId && (
                              <span className="ml-1 text-xs font-normal text-muted-foreground">(you)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{m.title}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={m.status === "ACTIVE" ? "success" : "warning"}>
                        {m.status === "ACTIVE" ? "Active" : "Invited"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      {formatRelativeTime(m.lastActiveAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {isAdmin && m.id !== currentUserId ? (
                        <select
                          aria-label={`Role for ${m.name}`}
                          value={m.role}
                          onChange={(e) => void handleRoleChange(m.id, e.target.value as Role)}
                          className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
                        >
                          <option value="ADMIN">Admin</option>
                          <option value="MEMBER">Member</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                      ) : (
                        <RoleBadge role={m.role} />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* RBAC Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Backend Authorization Matrix</CardTitle>
          <CardDescription>
            Verified via server-side <code className="font-mono text-xs">requireRole()</code> guards returning HTTP 403 on unauthorized calls.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="pb-2.5 font-medium">Capability</th>
                <th className="pb-2.5 text-center font-medium">Admin</th>
                <th className="pb-2.5 text-center font-medium">Member</th>
                <th className="pb-2.5 text-center font-medium">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PERMISSIONS_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="py-3 font-medium">{row.capability}</td>
                  {[row.admin, row.member, row.viewer].map((allowed, idx) => (
                    <td key={idx} className="py-3 text-center">
                      {allowed ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-muted-foreground/40" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Invite Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>Assign an initial RBAC role for the new teammate.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inv-name">Full Name</Label>
              <Input
                id="inv-name"
                value={inviteForm.name}
                onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Work Email</Label>
              <Input
                id="inv-email"
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="inv-title">Title</Label>
                <Input
                  id="inv-title"
                  value={inviteForm.title}
                  onChange={(e) => setInviteForm({ ...inviteForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-role">Role</Label>
                <select
                  id="inv-role"
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as Role })}
                  className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="VIEWER">Viewer</option>
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
