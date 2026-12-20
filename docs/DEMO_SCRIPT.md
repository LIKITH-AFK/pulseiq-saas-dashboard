# PulseIQ — Project Demonstration Script (5–7 Minutes)

> Deliverable 10: Ready-to-present walkthrough script and slide outline for demonstrating architecture, UI/UX, AI integration, RBAC security, and testing.

---

## Slide Outline

1. **Title & Problem Statement** — Why SaaS RevOps teams need unified revenue telemetry + grounded AI analysis.
2. **Architecture Overview** — Next.js App Router, Edge Middleware, REST + SSE APIs, Zod, HMAC-SHA256 Auth, Recharts.
3. **Design System & Accessibility** — Color tokens, light/dark modes, typography (`Plus Jakarta Sans` + `JetBrains Mono`), responsive breakpoints.
4. **Live Product Walkthrough** — Landing → Auth → Overview → Customers → Analytics → AI Copilot → Team/RBAC → Settings.
5. **AI Integration Deep Dive** — Prompt grounding, SSE streaming pipeline, fallback architecture, XSS-safe Markdown renderer.
6. **Security & Testing Report** — Backend 401/403 enforcement, CSV formula neutralization, Vitest + Playwright results, GitHub Actions CI/CD.

---

## Spoken Walkthrough Script

### 0:00 – 0:45 | Introduction & Landing Page (`/`)
> "Welcome! I built **PulseIQ**, an AI-powered SaaS revenue and product analytics dashboard engineered with Next.js 15, TypeScript, Tailwind CSS, Recharts, and a streaming Generative AI Copilot. Here on the public landing page, we highlight core product value, transparent pricing, and a clean light/dark theme toggle."

### 0:45 – 1:45 | Authentication & Protected Routes (`/login` → `/dashboard`)
> "Protected routes are enforced by Next.js Edge Middleware. Visiting `/dashboard` unauthenticated automatically redirects to `/login?next=/dashboard`. Passwords are salted and hashed with `scrypt`, and sessions use HTTP-only HMAC-SHA256 cookies. Let's sign in with the seeded **Admin** demo account."

### 1:45 – 2:45 | Executive Overview (`/dashboard`)
> "The Executive Overview surfaces live MRR, Active Accounts, Churn Rate, and Avg. Health Score—each with inline sparklines and favorable/unfavorable delta coloring. Switching between `7D`, `30D`, `90D`, and `12M` dynamically updates the REST API query and Recharts visualizations. At the top is our **AI Executive Brief**, which can be regenerated on demand."

### 2:45 – 3:45 | Customer Explorer & CRUD (`/dashboard/customers`)
> "The Customers Explorer supports server-side search, status/plan filtering, column sorting, pagination, and formula-injection-safe CSV export. Clicking any account opens a slide-over detail drawer that fetches a tailored **AI Account Health Brief**. Admins and Members can create or edit records with shared Zod validation, while only Admins can delete."

### 3:45 – 4:45 | Streaming AI Revenue Copilot (`/dashboard/ai-assistant`)
> "PulseIQ's standout AI feature is the multi-turn **AI Revenue Copilot**. It streams tokens over Server-Sent Events (SSE) using OpenAI or Gemini when configured, and falls back gracefully to a live data-grounded engine with zero fake data. Notice how Markdown tables render cleanly via our custom XSS-safe React renderer—no `dangerouslySetInnerHTML`. Users can copy, regenerate, or abort streaming mid-response."

### 4:45 – 5:30 | Analytics, Team RBAC & Settings
> "Under **Analytics**, we track acquisition channels, AI latency vs. usage volume, logo retention cohort heatmaps, and feature adoption. Under **Team & RBAC**, Admins manage roles and review the server-enforced permission matrix—if a **Viewer** calls `DELETE /api/customers/:id`, the backend returns HTTP `403`. Under **Settings**, Admins manage notifications, themes, and masked API keys."

### 5:30 – 6:15 | Testing, CI/CD & Wrap-Up
> "Quality is verified via Vitest unit and component tests, Playwright E2E workflows (covering login, CRUD, streaming AI, and 403 RBAC enforcement), strict TypeScript, ESLint, and a GitHub Actions CI/CD pipeline. Thanks for watching!"
