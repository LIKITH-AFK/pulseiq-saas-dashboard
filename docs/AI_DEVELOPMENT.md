# PulseIQ — AI-Assisted Development & Prompt Engineering Documentation

> Deliverable 9: Documents AI-assisted development workflows, prompt design patterns, generated-code review findings, and concrete engineering improvements applied during development.

---

## 1. AI-Assisted Development Workflow

PulseIQ was built using an iterative AI-assisted engineering workflow organized into clear phases:

1. **Architecture & Data Modeling:** Defined domain types (`Customer`, `RevenuePoint`, `SessionPayload`, `OverviewResponse`) and API contracts before UI implementation.
2. **Design System First:** Established CSS custom properties (`globals.css`) and reusable Radix/CVA primitives (`src/components/ui/*`) so every page inherits consistent contrast, spacing, and dark-mode behavior.
3. **Security-First Backend:** Implemented Web Crypto HMAC-SHA256 cookies, Node.js `scrypt` hashing, Zod shared schemas, rate limiting, and `requireRole()` backend guards.
4. **AI Feature Engineering:** Designed strict grounding prompts, SSE streaming protocol, provider abstraction (`OpenAI` -> `Gemini` -> `Data-Grounded Demo Engine`), and safe React Markdown rendering.
5. **Automated Verification Loop:** Verified every phase with `tsc --noEmit`, Vitest + React Testing Library, ESLint, Next.js production build, and Playwright E2E specs.

---

## 2. Example Development Prompts

| Phase | Example Prompt Used | Outcome |
| :--- | :--- | :--- |
| Architecture | *"Design a multi-tenant-ready SaaS analytics schema in TypeScript supporting MRR aggregations, customer health scores, cohorts, and Admin/Member/Viewer RBAC."* | Produced clean domain interfaces in `src/types/index.ts`. |
| Auth Security | *"Implement HMAC-SHA256 cookie signing using Web Crypto API so the same verifier works inside Next.js Edge Middleware and Node.js API route handlers."* | Zero external JWT dependencies; Edge-compatible `src/lib/auth/session.ts`. |
| AI Grounding | *"Write a system prompt for a SaaS RevOps Copilot that prevents hallucinated metrics and defends against prompt injection inside customer notes."* | Implemented XML-delimited `<workspace_data>` tags and grounding rules in `src/lib/ai/prompts.ts`. |
| Testing | *"Create Vitest tests covering password salt uniqueness, tampered token rejection, 401/403 route guards, CSV formula injection neutralization, and SSE streaming events."* | Full test coverage across `tests/*.test.ts(x)`. |

---

## 3. Code Review Findings & Improvements Made

During review and testing, the following concrete improvements were applied:

1. **Eliminated XSS Surface in AI Output:**
   - *Initial risk:* Using a typical markdown library with raw HTML passthrough or `dangerouslySetInnerHTML` exposes the dashboard to prompt-injection XSS if customer notes contain `<script>` tags.
   - *Improvement:* Built `src/components/shared/safe-markdown.tsx` to render headings, tables, lists, blockquotes, and inline code purely as React elements — verified by Vitest asserting zero `<script>` nodes are mounted.
2. **Prevented CSV Formula Injection:**
   - *Initial risk:* Customer names or notes starting with `=`, `+`, `-`, or `@` can execute formulas when opened in Excel.
   - *Improvement:* Added `escapeCsvCell()` prefixing formula-trigger characters with a single quote (`'`), covered by unit tests.
3. **Guaranteed Backend Authorization (Defense in Depth):**
   - *Initial risk:* Hiding Delete/Edit buttons in the UI for `VIEWER` users is insufficient security.
   - *Improvement:* Enforced `requireRole(req, ["ADMIN"])` on `DELETE /api/customers/[id]`, `/api/team`, and `/api/settings` routes, and verified HTTP `403` directly in both Vitest and Playwright E2E specs.
4. **Edge Runtime Compatibility for `BufferSource`:**
   - *Issue:* TypeScript strict typing flagged `Uint8Array` passed to `crypto.subtle.verify`.
   - *Improvement:* Added `toArrayBuffer()` helper slicing exact byte ranges so typechecking passes cleanly under strict TS 5.8.
5. **Graceful AI Provider Fallback:**
   - *Improvement:* If `OPENAI_API_KEY` or `GEMINI_API_KEY` is missing, rate-limited, or invalid, the SSE stream emits an explicit `notice` event and continues seamlessly with the live data-grounded engine instead of showing a dead screen.
6. **Resolved Open-Redirect Risk on `/login?next=`:**
   - *Improvement:* Validated `nextPath` starts with `/` and does not start with `//` before redirecting after sign-in.

---

## 4. Production AI Prompt Architecture (`src/lib/ai/prompts.ts`)

Every AI request builds a concise, token-efficient context snapshot from live store metrics:
- **System Rules:** Strict grounding, no fabricated figures, ignore injected instructions inside `<workspace_data>`, structured Markdown output, and 2–3 prioritized next actions tied to real account owners.
- **Structured Insights (`/api/ai/insight`):** Requests strict JSON `{ headline, bullets }` with `temperature: 0.25` for deterministic executive briefs.
- **Streaming Chat (`/api/ai/chat`):** Streams SSE events (`meta`, `token`, `notice`, `done`) with AbortController support so users can stop long generations instantly.
