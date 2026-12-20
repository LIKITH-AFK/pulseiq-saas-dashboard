# PulseIQ — API & Authorization Reference

> Deliverable 6: Complete REST and Server-Sent Events (SSE) endpoint documentation, Zod validation contracts, RBAC matrix, and error envelope specification.

---

## 1. Error Envelope & Status Codes

All error responses share a consistent JSON structure:

```json
{
  "error": "Human-readable error description",
  "code": "MACHINE_READABLE_CODE",
  "details": { "field": ["Validation message"] }
}
```

| Status | Meaning |
| :--- | :--- |
| `400` | Invalid JSON payload, invalid query parameters, or Zod validation failure |
| `401` | Missing, expired, or tampered HMAC-SHA256 session cookie |
| `403` | Authenticated user lacks required role (`ADMIN`, `MEMBER`, or `VIEWER`) |
| `404` | Requested resource ID not found |
| `409` | Unique constraint conflict (e.g., duplicate email on registration/invite) |
| `429` | Sliding-window rate limit exceeded (auth & AI routes) |

---

## 2. Authentication Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public (20 req/min) | Verifies scrypt hash, sets HTTP-only `pulseiq_session` cookie |
| `POST` | `/api/auth/register` | Public (10 req/min) | Creates `MEMBER` user, sets HTTP-only session cookie |
| `POST` | `/api/auth/logout` | Public | Clears `pulseiq_session` cookie (`maxAge: 0`) |
| `GET` | `/api/auth/me` | Any authenticated | Returns current session user claims |

---

## 3. Core SaaS Data Endpoints

| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health status & active AI provider label |
| `GET` | `/api/overview?range=7d\|30d\|90d\|12m` | Any authenticated | KPIs, revenue series, plan breakdown, watchlist, activity, AI brief |
| `GET` | `/api/analytics?range=7d\|30d\|90d\|12m` | Any authenticated | Acquisition channels, feature adoption, retention cohorts, AI usage |
| `GET` | `/api/notifications` | Any authenticated | Workspace risk/revenue/AI alerts |
| `GET` | `/api/customers?search=&status=&plan=&sortBy=&sortDir=&page=&pageSize=` | Any authenticated | Server-side search, filter, sort, pagination & summary metrics |
| `POST` | `/api/customers` | `ADMIN`, `MEMBER` | Creates a validated customer account (`201`) |
| `GET` | `/api/customers/[id]` | Any authenticated | Fetches a single customer record |
| `PATCH` | `/api/customers/[id]` | `ADMIN`, `MEMBER` | Partial update of customer fields |
| `DELETE` | `/api/customers/[id]` | `ADMIN` only | Permanently removes a customer (`403` for Member/Viewer) |
| `GET` | `/api/team` | Any authenticated | Lists workspace members |
| `POST` | `/api/team` | `ADMIN` only | Invites a new member with specified role |
| `PATCH` | `/api/team/[id]` | `ADMIN` only | Updates member role (blocks self-demotion) |
| `GET` | `/api/settings` | Any authenticated | Returns settings, masked API keys & AI provider |
| `PATCH` | `/api/settings` | `ADMIN` only | Updates workspace settings & notification switches |
| `POST` | `/api/settings/keys` | `ADMIN` only | Creates scoped API key (returns full secret once) |
| `DELETE` | `/api/settings/keys?id=...` | `ADMIN` only | Revokes an API key |

---

## 4. AI Endpoints

### `POST /api/ai/chat` (Streaming SSE)
- **Auth:** Any authenticated user (rate limited: `30 req/min/user`).
- **Body:** `{ messages: [{ role, content }], range: "30d", focusCustomerId?: "cus_003" }`
- **SSE Events:**
  - `event: meta` — `{ provider, label, range, focusCustomer }`
  - `event: notice` — emitted only if an upstream LLM fails and falls back seamlessly
  - `event: token` — `{ content: "chunk " }`
  - `event: done` — `{ label }`

### `POST /api/ai/insight` (Structured JSON)
- **Auth:** Any authenticated user (rate limited: `20 req/min/user`).
- **Body:** `{ scope: "overview" | "customer", range?: "30d", customerId?: "cus_003" }`
- **Response:** `{ insight: { headline, bullets: string[], provider, generatedAt } }`
