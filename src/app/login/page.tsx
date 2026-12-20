import * as React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your PulseIQ SaaS analytics workspace.",
};

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10 bg-background">
        <Link href="/" aria-label="PulseIQ Home">
          <BrandLogo />
        </Link>

        <main id="main-content" className="mx-auto w-full max-w-md py-10">
          <React.Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
            <LoginForm />
          </React.Suspense>
        </main>

        <p className="text-xs text-muted-foreground">
          Protected with HTTP-only HMAC-SHA256 sessions and backend RBAC enforcement.
        </p>
      </div>

      {/* Right Feature Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-2 text-indigo-300 text-sm font-medium">
          <Sparkles className="h-4 w-4" />
          <span>AI-Assisted Revenue Operations</span>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            See every revenue movement, churn signal, and AI insight in one workspace.
          </h2>
          <ul className="space-y-3 text-sm text-slate-300">
            {[
              "Real-time MRR, ARR, churn, and health score aggregations",
              "Multi-turn streaming AI Copilot with grounded citations",
              "Role-based access tested across Admin, Member, and Viewer accounts",
              "WCAG-accessible UI with seamless dark and light modes",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 rounded-xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
          <p className="text-sm text-slate-200">
            &ldquo;PulseIQ surfaced two Enterprise churn risks weeks before renewal and cut our
            weekly board-prep time from 6 hours to 15 minutes.&rdquo;
          </p>
          <p className="mt-2 text-xs text-slate-400">— Elena Rostova, VP Operations at Northstar Cloud</p>
        </div>
      </div>
    </div>
  );
}
