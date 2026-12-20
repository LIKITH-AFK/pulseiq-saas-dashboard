import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Streaming AI Revenue Copilot",
    description:
      "Ask plain-English questions grounded in live MRR, churn signals, and account health. Supports OpenAI, Gemini, and an offline data-grounded engine.",
  },
  {
    icon: BarChart3,
    title: "Interactive Revenue Intelligence",
    description:
      "Track MRR, ARR run rate, plan mix, acquisition channels, and Net Revenue Retention cohorts with responsive Recharts visualizations.",
  },
  {
    icon: ShieldCheck,
    title: "True Backend RBAC & Auth",
    description:
      "HMAC-signed HTTP-only sessions, scrypt password hashing, Edge Middleware route guards, and strict Admin / Member / Viewer enforcement on every API.",
  },
  {
    icon: TrendingUp,
    title: "Proactive Churn Detection",
    description:
      "Surface at-risk accounts automatically with health scores, seat utilization trends, and one-click AI account recovery briefs.",
  },
  {
    icon: Zap,
    title: "Server-Driven Data Explorer",
    description:
      "Search, filter, sort, paginate, create, edit, and export customer records with full Zod validation and formula-safe CSV downloads.",
  },
  {
    icon: Lock,
    title: "Production Hardened",
    description:
      "Security headers, CSP, rate limiting, accessible semantic HTML, light/dark themes, Vitest component tests, and Playwright E2E coverage.",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "$49",
    description: "Essential SaaS telemetry for early-stage teams.",
    features: ["Up to 500 tracked accounts", "Executive KPI dashboard", "CSV exports", "Email alerts"],
    highlighted: false,
  },
  {
    name: "Growth",
    price: "$149",
    description: "AI-powered retention intelligence for scaling RevOps.",
    features: [
      "Up to 10,000 tracked accounts",
      "Streaming AI Revenue Copilot",
      "NRR Cohort & Channel Analytics",
      "Role-Based Access Control",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "Dedicated governance, SSO, and warehouse sync.",
    features: [
      "Unlimited accounts & seats",
      "Bring-your-own OpenAI / Gemini key",
      "Audit logs & API key scoping",
      "Dedicated CS architect",
    ],
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="PulseIQ Home">
            <BrandLogo />
          </Link>
          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
            <a href="#security" className="hover:text-foreground transition-colors">
              Architecture
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/dashboard">
                Open App
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-32 -z-10 h-[500px] bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.16),_transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.22),_transparent_65%)]"
          />
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="default" className="mb-4 px-3 py-1 text-xs">
                <Sparkles className="h-3 w-3" />
                AI-Powered SaaS Revenue Intelligence
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl leading-[1.1]">
                Turn SaaS telemetry into{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                  revenue decisions
                </span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed">
                PulseIQ combines real-time MRR analytics, proactive churn scoring, enterprise RBAC,
                and a streaming AI Copilot grounded directly in your workspace data.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link href="/login">
                    Explore Live Demo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
                  <Link href="/register">Create Free Workspace</Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Built-in demo roles available on the sign-in screen (Admin, Member, Viewer).
              </p>
            </div>

            {/* Interactive Dashboard Preview Card */}
            <div className="mt-14 mx-auto max-w-5xl rounded-2xl border border-border bg-card p-2 shadow-2xl shadow-indigo-950/5">
              <div className="rounded-xl border border-border bg-background p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      pulseiq.io/dashboard
                    </span>
                  </div>
                  <Badge variant="success">Live Telemetry Active</Badge>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    { label: "Live MRR", value: "$134.5k", delta: "+8.4%" },
                    { label: "Net Retention", value: "118.4%", delta: "+2.1%" },
                    { label: "Logo Churn", value: "3.4%", delta: "-0.6%" },
                    { label: "Avg. Health", value: "78/100", delta: "+4.2%" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-border bg-card p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        {item.label}
                      </p>
                      <p className="mt-1.5 text-xl sm:text-2xl font-bold tabular-nums">{item.value}</p>
                      <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {item.delta} vs prior period
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-950/40">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Copilot Executive Brief
                  </div>
                  <p className="mt-1.5 text-sm text-foreground/90">
                    Enterprise accounts drive 64% of MRR. Prioritize proactive QBR outreach for{" "}
                    <strong>Cobalt FinTech</strong> ($9,600/mo, health 41/100) to protect Q1 net
                    retention targets.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Engineered for modern SaaS teams</h2>
            <p className="mt-3 text-muted-foreground">
              Every module is built with strict TypeScript contracts, responsive layouts, and real
              backend authorization.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} className="p-6 transition-shadow hover:shadow-md">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{feat.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    {feat.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Architecture highlight */}
        <section id="security" className="border-y border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <Badge variant="info" className="mb-3">
                  Production Architecture
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight">
                  Security, performance & AI observability by default
                </h2>
                <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                  PulseIQ enforces RBAC directly inside API route handlers—never relying on client
                  UI hiding alone. Sessions use Web Crypto HMAC-SHA256 cookies compatible with both
                  Edge Middleware and Node.js runtimes.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {[
                    "Next.js App Router + React 19 + Strict TypeScript",
                    "Streaming Server-Sent Events (SSE) AI Copilot with graceful fallback",
                    "Zod schema validation shared across client forms and REST APIs",
                    "Automated Vitest + React Testing Library & Playwright E2E suite",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Card className="p-6 font-mono text-xs space-y-2 bg-slate-950 text-slate-200 border-slate-800">
                <p className="text-indigo-400">{"// Request Flow: POST /api/ai/chat"}</p>
                <p>1. Middleware verifies HMAC-SHA256 HTTP-only cookie</p>
                <p>2. Rate limiter checks per-user sliding window (30/min)</p>
                <p>3. Zod validates message history & date range scope</p>
                <p>4. Context builder injects live MRR, churn & customer notes</p>
                <p>5. Streams SSE tokens from OpenAI / Gemini / Grounded Engine</p>
                <p className="text-emerald-400">6. Client renders safely via React AST (zero XSS)</p>
              </Card>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Transparent SaaS pricing</h2>
            <p className="mt-3 text-muted-foreground">
              Start with instant demo access and scale with your revenue team.
            </p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={
                  plan.highlighted
                    ? "p-6 border-primary ring-1 ring-primary shadow-lg relative"
                    : "p-6"
                }
              >
                {plan.highlighted && (
                  <Badge variant="default" className="absolute right-5 top-5">
                    Most Popular
                  </Badge>
                )}
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <p className="mt-5 text-3xl font-bold tabular-nums">
                  {plan.price}
                  {plan.price !== "Custom" && (
                    <span className="text-sm font-normal text-muted-foreground">/mo</span>
                  )}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-6 w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href="/register">Get started</Link>
                </Button>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-8 sm:px-6 text-sm text-muted-foreground">
          <BrandLogo compact />
          <p>© {new Date().getFullYear()} PulseIQ Analytics. Production SaaS Demo.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
