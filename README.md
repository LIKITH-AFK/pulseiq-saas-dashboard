# PulseIQ — AI-Powered SaaS Revenue & Analytics Dashboard

> Industry-grade Next.js, TypeScript, Tailwind CSS, and Generative AI SaaS platform featuring live revenue intelligence, customer health scoring, backend-enforced RBAC, streaming AI Copilot, automated testing, and CI/CD.

- **Live Application:** [https://pulseiq-saas-dashboard.vercel.app/](https://pulseiq-saas-dashboard.vercel.app/)
- **GitHub Repository:** [https://github.com/LIKITH-AFK/pulseiq-saas-dashboard](https://github.com/LIKITH-AFK/pulseiq-saas-dashboard)
- **CI/CD Actions:** [Workflow Runs](https://github.com/LIKITH-AFK/pulseiq-saas-dashboard/actions)

---

## 1. Project Overview & Target Users

**Objective:** Deliver a production-ready AI-powered SaaS dashboard demonstrating advanced UI/UX design, maintainable frontend architecture, streaming Generative AI integration, real REST APIs with backend authorization, accessibility, performance optimization, and automated QA.

**Target Users:**
- **SaaS Founders & Executives (`ADMIN`):** Monitor MRR/ARR growth, generate board-ready AI briefs, manage team roles, and govern API keys.
- **RevOps & Product Managers (`MEMBER`):** Track customer health scores, manage account records, export CSV reports, and analyze retention cohorts.
- **Board Observers & Analysts (`VIEWER`):** Read-only visibility across dashboards, analytics, and AI Copilot insights (mutations blocked with HTTP `403` on the backend).

---

## 2. Key Features

- **Executive Overview (`/dashboard`):** KPI cards with inline SVG sparklines, date range switching (`7D` / `30D` / `90D` / `12M`), Recharts Revenue Trajectory AreaChart, Plan Tier Donut chart, AI Executive Brief banner with one-click regeneration, Priority Churn Watchlist, and live Workspace Activity feed.
- **Customer Accounts Explorer (`/dashboard/customers`):** Full server-side search, status & plan filtering, multi-column sorting, pagination, formula-injection-safe CSV export, Zod-validated Create/Edit/Delete modal, and slide-over Customer Detail Drawer with AI Account Health Assessment.
- **Growth & Cohort Analytics (`/dashboard/analytics`):** Acquisition channel attribution bar chart, AI Copilot volume vs. latency dual-axis line chart, Logo Retention Cohort heatmap, and Feature Adoption progress bars.
- **Streaming AI Revenue Copilot (`/dashboard/ai-assistant`):** Multi-turn **Server-Sent Events (SSE)** chat grounded in live workspace data. Supports **OpenAI-compatible APIs**, **Google Gemini API**, and a **Data-Grounded Demo Engine** fallback with zero-XSS safe React Markdown rendering (tables, lists, headings, code).
- **Team & Backend RBAC (`/dashboard/team`):** Member directory, Admin-only invites & role editing, and live Permissions Matrix backed by server-side `requireRole()` checks.
- **Workspace Settings & API Keys (`/dashboard/settings`):** Workspace metadata, notification switches, Light/Dark/System theme toggle, active AI provider indicator, and scoped API key generation (one-time secret reveal) and revocation.
- **Global Productivity UX:** Collapsible desktop sidebar, mobile slide-over drawer, `Ctrl+K` command palette, notifications popover, loading skeletons, error boundaries, and custom 404 page.

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 15 (App Router, Server & Client Components) |
| Language | TypeScript (strict mode) |
| Styling & UI | Tailwind CSS v4, Radix UI primitives (`shadcn/ui` pattern), Lucide Icons, `next-themes` |
| Data Visualization | Recharts |
| Validation | Zod (shared client & server schemas) |
| Authentication | Web Crypto HMAC-SHA256 HTTP-only signed cookies + Node.js `crypto.scrypt` password hashing |
| Generative AI | Streaming SSE Route Handler supporting OpenAI-compatible APIs, Gemini API, and Grounded Demo Engine |
| Testing | Vitest, React Testing Library, Playwright (Desktop & Mobile Chromium) |
| CI/CD | GitHub Actions (`typecheck`, `lint`, `test`, `build`, Playwright E2E) |

---

## 4. Architecture & Folder Structure

```text
├── .github/workflows/ci.yml       # Automated CI/CD pipeline
├── docs/                          # Design System, API Reference, AI Dev Docs, Demo Script
├── e2e/                           # Playwright end-to-end tests
├── src/
│   ├── app/
│   │   ├── api/                   # REST & SSE API route handlers (with RBAC guards)
│   │   │   ├── ai/                # /chat (SSE streaming), /insight (structured JSON)
│   │   │   ├── auth/              # /login, /register, /logout, /me
│   │   │   ├── customers/         # GET list + POST create + /[id] GET/PATCH/DELETE
│   │   │   ├── analytics/         # Growth channels, cohorts, feature adoption, AI usage
│   │   │   ├── overview/          # Aggregated KPIs & charts by date range
│   │   │   ├── settings/          # Workspace prefs & /keys generation/revocation
│   │   │   ├── team/              # Directory, invites & /[id] role updates
│   │   │   └── health/            # Production health check endpoint
│   │   ├── dashboard/             # Protected application routes
│   │   ├── login/ & register/     # Authentication pages
│   │   ├── globals.css            # Design system tokens (light & dark themes)
│   │   ├── layout.tsx             # Fonts, SEO metadata, ThemeProvider, Skip link
│   │   ├── robots.ts & sitemap.ts # SEO indexing rules
│   │   └── page.tsx               # Public SaaS landing page
│   ├── components/
│   │   ├── auth/                  # Login & Register forms
│   │   ├── dashboard/             # Shell, KPI cards, charts, CRUD tables, AI chat, settings
│   │   ├── shared/                # Brand logo, Theme toggle, SafeMarkdown renderer
│   │   └── ui/                    # Reusable Radix/CVA UI primitives
│   ├── lib/
│   │   ├── ai/                    # Prompt engineering & streaming provider engine
│   │   ├── auth/                  # scrypt hashing, HMAC-SHA256 sessions, RBAC guards
│   │   ├── db/                    # Seeded dataset & repository (file-backed dev + in-memory serverless)
│   │   ├── security/              # Sliding-window rate limiter
│   │   ├── validation/            # Shared Zod schemas
│   │   └── utils.ts               # Formatters & formula-safe CSV export
│   ├── types/index.ts             # Domain & API TypeScript interfaces
│   └── middleware.ts              # Edge route protection (/dashboard/*, /login, /register)
└── tests/                         # Vitest unit, integration & component tests
```

---

## 5. Getting Started

### Prerequisites
- Node.js 20+ (tested on Node 22/26)
- npm 10+

### Installation
```bash
npm install
cp .env.example .env.local
```

Generate a strong session secret for `.env.local`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

*(Optional)* Add `OPENAI_API_KEY` or `GEMINI_API_KEY` in `.env.local` to switch the AI Copilot from the built-in Data-Grounded Demo Engine to a live LLM.

### Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Demo Credentials
One-click login pills are available on `/login`. All seeded accounts share the password **`DemoPass123!`**:

| Role | Email | Permissions |
| :--- | :--- | :--- |
| **Admin** | `alex@pulseiq.io` | Full CRUD, delete customers, invite/edit team roles, workspace settings, API keys |
| **Member** | `sarah@pulseiq.io` | View all dashboards & AI Copilot, create/edit customers (no delete/admin actions) |
| **Viewer** | `jordan@pulseiq.io` | Read-only access (backend returns HTTP `403` for any mutation) |

---

## 6. Testing & Verification Commands

```bash
npm run typecheck    # Strict TypeScript check
npm run lint         # ESLint (Next.js core-web-vitals + TypeScript)
npm test             # Vitest unit, security, AI engine & component tests
npm run test:coverage
npm run build        # Production Next.js build
npm run test:e2e     # Playwright end-to-end tests (requires Playwright browser install)
```

Install Playwright Chromium once if running E2E locally:
```bash
npx playwright install chromium
```

---

## 7. Security & Performance Highlights

- **Security Headers & CSP:** Configured in `next.config.ts` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`).
- **Safe Rendering:** AI Copilot responses use a custom React AST renderer (`SafeMarkdown`) — zero `dangerouslySetInnerHTML`.
- **CSV Formula Injection Protection:** Exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely neutralized.
- **Rate Limiting:** Sliding-window limits applied to login, registration, AI chat, and AI insight endpoints.
- **Font & Bundle Optimization:** `next/font/google` (`Plus Jakarta Sans` + `JetBrains Mono`) with `display: "swap"` and tabular numbers (`tabular-nums`).

---

## 8. Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (framework preset: **Next.js**).
3. Configure production environment variables in Vercel Project Settings:
   - `SESSION_SECRET` (required, 32+ random hex characters)
   - `NEXT_PUBLIC_APP_URL` (your deployed Vercel URL)
   - `OPENAI_API_KEY` or `GEMINI_API_KEY` (optional)
4. Deploy and verify `/api/health` returns `{ "status": "ok" }`.

---

## 9. Additional Documentation

- [UI/UX Design System](docs/DESIGN_SYSTEM.md)
- [API & RBAC Reference](docs/API_REFERENCE.md)
- [AI Development Workflow & Prompt Engineering](docs/AI_DEVELOPMENT.md)
- [Demo Walkthrough & Presentation Script](docs/DEMO_SCRIPT.md)
