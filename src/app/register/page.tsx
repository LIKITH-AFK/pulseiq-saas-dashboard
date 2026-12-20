import Link from "next/link";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register a new account for PulseIQ AI-Powered SaaS Dashboard.",
};

export default function RegisterPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-between p-6 sm:p-10 bg-background">
        <Link href="/" aria-label="PulseIQ Home">
          <BrandLogo />
        </Link>

        <main id="main-content" className="mx-auto w-full max-w-md py-10">
          <RegisterForm />
        </main>

        <p className="text-xs text-muted-foreground">
          Passwords are salted and hashed using Node.js scrypt before storage.
        </p>
      </div>

      <div className="hidden lg:flex flex-col justify-center bg-slate-950 p-12 text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/4 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl"
        />
        <div className="relative z-10 max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Instant Sandbox Workspace
          </div>
          <h2 className="text-3xl font-bold leading-tight">
            Launch with 22 realistic SaaS accounts and live telemetry.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Explore revenue analytics, customer filtering and exports, RBAC protection, and the
            streaming AI Copilot immediately upon signing up.
          </p>
        </div>
      </div>
    </div>
  );
}
