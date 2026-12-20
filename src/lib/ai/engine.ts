import type { AnalyticsResponse, Customer, DateRange, OverviewResponse } from "@/types";
import { buildCopilotSystemPrompt, buildExecutiveInsightPrompt, buildWorkspaceContextSummary } from "./prompts";
import { formatCurrency } from "@/lib/utils";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type AiProviderId = "openai" | "gemini" | "demo";

// Cache auto-discovered Gemini model so we only call ListModels once per cold start
let cachedGeminiModel: string | null = null;

async function resolveAvailableGeminiModels(apiKey: string): Promise<string[]> {
  const candidates: string[] = [];
  if (process.env.GEMINI_MODEL) candidates.push(process.env.GEMINI_MODEL.trim());
  if (cachedGeminiModel) candidates.push(cachedGeminiModel);
  candidates.push("gemini-flash-latest", "gemini-2.5-flash");

  // Also query ListModels to auto-discover whatever active Flash model this key supports
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      };
      const eligible = (data.models ?? [])
        .filter((m) => m.name && m.supportedGenerationMethods?.includes("generateContent"))
        .map((m) => m.name!.replace(/^models\//, ""))
        .filter(
          (name) =>
            name.includes("gemini") &&
            !name.includes("embedding") &&
            !name.includes("imagen") &&
            !name.includes("veo") &&
            !name.includes("tts") &&
            !name.includes("audio") &&
            !name.includes("robotics")
        );

      // Prefer newest flash / flash-lite models first (higher free-tier quota & faster streaming)
      eligible.sort((a, b) => {
        const score = (n: string) => {
          let s = 0;
          if (n.includes("flash")) s += 100;
          if (n.includes("lite")) s += 10;
          if (!n.includes("preview") && !n.includes("exp")) s += 20;
          const ver = n.match(/gemini-(\d+(?:\.\d+)?)/);
          if (ver) s += parseFloat(ver[1]) * 5;
          return s;
        };
        return score(b) - score(a);
      });

      candidates.push(...eligible.slice(0, 6));
    }
  } catch {
    // Ignore discovery failure; fall back to static candidates
  }

  return Array.from(new Set(candidates.filter(Boolean)));
}

export function detectAiProvider(): { id: AiProviderId; label: string } {
  if (process.env.OPENAI_API_KEY) {
    return {
      id: "openai",
      label: `OpenAI · ${process.env.OPENAI_MODEL || "gpt-4o-mini"}`,
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      id: "gemini",
      label: `Gemini · ${process.env.GEMINI_MODEL || cachedGeminiModel || "gemini-flash-latest"}`,
    };
  }
  return {
    id: "demo",
    label: "Demo Engine (Data-Grounded)",
  };
}

/**
 * Generates a realistic, strictly data-grounded analytical answer from live workspace data.
 * Used when no external LLM API key is configured in the environment.
 */
export function generateDataGroundedResponse(
  query: string,
  overview: OverviewResponse,
  analytics: AnalyticsResponse,
  customers: Customer[],
  focusCustomer?: Customer | null
): string {
  const q = query.toLowerCase();
  const active = customers.filter((c) => c.status !== "CHURNED");
  const atRisk = customers
    .filter((c) => c.status === "AT_RISK" || (c.status !== "CHURNED" && c.healthScore < 55))
    .sort((a, b) => a.healthScore - b.healthScore);
  const trials = customers.filter((c) => c.status === "TRIAL");
  const churned = customers.filter((c) => c.status === "CHURNED");
  const topAccounts = [...active].sort((a, b) => b.mrr - a.mrr).slice(0, 5);
  const liveMrr = overview.kpis[0]?.rawValue ?? 0;
  const atRiskMrr = atRisk.reduce((s, c) => s + c.mrr, 0);

  if (focusCustomer) {
    const riskLevel =
      focusCustomer.healthScore < 50 ? "High" : focusCustomer.healthScore < 75 ? "Moderate" : "Low";
    return [
      `### Account Assessment: ${focusCustomer.companyName}`,
      "",
      `- **Status / Plan:** ${focusCustomer.status} · ${focusCustomer.plan}`,
      `- **Revenue Impact:** ${formatCurrency(focusCustomer.mrr)}/mo (${formatCurrency(focusCustomer.mrr * 12)} ARR) across **${focusCustomer.seats} seats**`,
      `- **Health Score:** **${focusCustomer.healthScore}/100** (${riskLevel} Churn Risk)`,
      `- **Account Owner:** ${focusCustomer.owner} · **Industry:** ${focusCustomer.industry} (${focusCustomer.country})`,
      focusCustomer.notes ? `- **Latest Signal:** ${focusCustomer.notes}` : "- **Latest Signal:** No escalations logged.",
      "",
      "### Recommended Next Actions",
      focusCustomer.healthScore < 60
        ? `1. Have **${focusCustomer.owner}** schedule a recovery QBR with **${focusCustomer.contactName}** within 48 hours.\n2. Audit seat utilization Drop-off and offer a targeted re-onboarding session.\n3. Review billing/contract friction before the next renewal milestone.`
        : `1. Present an AI Copilot usage recap to **${focusCustomer.contactName}** ahead of renewal.\n2. Explore an expansion pitch for additional seats based on strong **${focusCustomer.healthScore}/100** engagement.\n3. Invite their team to share a customer case study or referral.`,
    ].join("\n");
  }

  if (q.includes("risk") || q.includes("churn") || q.includes("save") || q.includes("retention")) {
    const rows = atRisk
      .map(
        (c) =>
          `| ${c.companyName} | ${c.plan} | ${formatCurrency(c.mrr)} | ${c.healthScore}/100 | ${c.owner} |`
      )
      .join("\n");
    return [
      `### Churn Risk & Retention Brief (${overview.range})`,
      "",
      `Currently, **${atRisk.length} accounts** representing **${formatCurrency(atRiskMrr)}/mo** (${Math.round((atRiskMrr / Math.max(liveMrr, 1)) * 100)}% of live MRR) are flagged at risk. Overall logo/MRR churn stands at **${overview.kpis[2]?.value}**, while Net Revenue Retention is **${analytics.totals.nrr}%**.`,
      "",
      "| Account | Plan | MRR | Health | Owner |",
      "| :--- | :--- | ---: | ---: | :--- |",
      rows || "| None | — | — | — | — |",
      "",
      churned.length > 0
        ? `Historical churned accounts in dataset: **${churned.map((c) => `${c.companyName} (${formatCurrency(c.mrr)})`).join(", ")}**.`
        : "",
      "",
      "### Prioritized Retention Actions",
      atRisk[0]
        ? `1. **Urgent (${atRisk[0].companyName}):** ${atRisk[0].notes || "Schedule executive check-in this week."} Owner: **${atRisk[0].owner}**.`
        : "1. Maintain proactive health monitoring across Enterprise accounts.",
      atRisk[1]
        ? `2. **Follow-up (${atRisk[1].companyName}):** ${atRisk[1].notes || "Audit product adoption drop."} Owner: **${atRisk[1].owner}**.`
        : "2. Review trial conversion playbook for faster onboarding.",
      "3. Enable automated Slack/email alerts whenever any account drops below a **60/100** health score.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (q.includes("top") || q.includes("revenue") || q.includes("mrr") || q.includes("enterprise") || q.includes("plan")) {
    const rows = topAccounts
      .map(
        (c) =>
          `| ${c.companyName} | ${c.plan} | ${formatCurrency(c.mrr)} | ${c.seats} | ${c.healthScore}/100 |`
      )
      .join("\n");
    const planLines = overview.planBreakdown
      .map((p) => `- **${p.plan}:** ${formatCurrency(p.mrr)}/mo across ${p.count} accounts (**${p.share}%** share)`)
      .join("\n");

    return [
      `### Revenue & Plan Breakdown (${overview.range})`,
      "",
      `Live Monthly Recurring Revenue is **${formatCurrency(liveMrr)}** (**${formatCurrency(liveMrr * 12)} ARR**) across **${active.length} active accounts** (${trials.length} trials). Average health score is **${overview.kpis[3]?.value}**.`,
      "",
      "#### Revenue by Plan Tier",
      planLines,
      "",
      "#### Top 5 Accounts by MRR",
      "| Company | Plan | MRR | Seats | Health |",
      "| :--- | :--- | ---: | ---: | ---: |",
      rows,
      "",
      "### Growth Opportunities",
      `1. Target high-health **Growth** accounts (${active.filter((c) => c.plan === "GROWTH" && c.healthScore >= 85).length} accounts scoring 85+) for **Enterprise** tier upgrades.`,
      `2. Double down on **${analytics.channels[1]?.channel}** (highest conversion efficiency with ${analytics.channels[1]?.paid} paid accounts).`,
      `3. Accelerate onboarding for **${trials.length} active trials** (${formatCurrency(trials.reduce((s, c) => s + c.mrr, 0))} potential MRR).`,
    ].join("\n");
  }

  if (q.includes("channel") || q.includes("growth") || q.includes("acquisition") || q.includes("trial") || q.includes("email") || q.includes("board")) {
    const sortedChannels = [...analytics.channels].sort((a, b) => b.revenue - a.revenue);
    const channelRows = sortedChannels
      .map(
        (ch) =>
          `| ${ch.channel} | ${ch.signups.toLocaleString()} | ${ch.paid.toLocaleString()} | ${formatCurrency(ch.revenue)} |`
      )
      .join("\n");
    return [
      `### Executive Growth & Channel Brief (${overview.range})`,
      "",
      `> **Headline:** PulseIQ is tracking at **${formatCurrency(liveMrr)} MRR** (${formatCurrency(liveMrr * 12)} ARR) with **${analytics.totals.nrr}% NRR** and a **${analytics.totals.ltvCacRatio}x LTV:CAC** ratio.`,
      "",
      "| Channel | Signups | Paid Accounts | Revenue |",
      "| :--- | ---: | ---: | ---: |",
      channelRows,
      "",
      "### Trial Pipeline & Momentum",
      trials.length > 0
        ? trials.map((t) => `- **${t.companyName}** (${t.plan}) — ${formatCurrency(t.mrr)}/mo est., health **${t.healthScore}/100**, owner ${t.owner}`).join("\n")
        : "- No active trials currently in pipeline.",
      "",
      "### Suggested Actions",
      `1. Reallocate 15% of lower-converting paid social spend toward **${sortedChannels[0]?.channel}** (${formatCurrency(sortedChannels[0]?.revenue ?? 0)} attributed revenue).`,
      `2. Fast-track trial-to-paid outreach for **${trials[0]?.companyName || "new signups"}** while engagement is peaking.`,
      "3. Include **NRR (118.4%)** and **AI Copilot adoption (82%)** as lead slides in the next board update.",
    ].join("\n");
  }

  // Default comprehensive executive overview
  return [
    `### PulseIQ Executive Summary (${overview.range})`,
    "",
    `Here is a live snapshot synthesized from your **${customers.length} customer records**:`,
    "",
    `- **MRR / ARR:** **${formatCurrency(liveMrr)}** / **${formatCurrency(liveMrr * 12)}**`,
    `- **Active Accounts:** **${active.length}** (${trials.length} trials, **${atRisk.length}** flagged at risk)`,
    `- **Churn Rate:** **${overview.kpis[2]?.value}** | **NRR:** **${analytics.totals.nrr}%** | **Payback:** **${analytics.totals.paybackMonths} months**`,
    `- **Largest Account:** **${topAccounts[0]?.companyName}** (${formatCurrency(topAccounts[0]?.mrr ?? 0)}/mo, health ${topAccounts[0]?.healthScore}/100)`,
    "",
    "### Top 3 Recommended Actions",
    atRisk[0]
      ? `1. **Defend ${formatCurrency(atRiskMrr)} at-risk MRR:** Start with **${atRisk[0].companyName}** (health ${atRisk[0].healthScore}/100, owner ${atRisk[0].owner}).`
      : "1. Continue monitoring account health metrics weekly.",
    `2. **Convert active trials:** ${trials.length} trial accounts represent **${formatCurrency(trials.reduce((s, c) => s + c.mrr, 0))}/mo** in near-term expansion.`,
    "3. **Ask a follow-up:** Try asking *\"Which accounts are at risk of churning?\"*, *\"Break down revenue by plan\"*, or *\"Draft a board update from acquisition channels\"*.",
  ].join("\n");
}

function encodeSseEvent(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function streamFromOpenAi(
  controller: ReadableStreamDefaultController<Uint8Array>,
  systemPrompt: string,
  messages: ChatTurn[],
  signal?: AbortSignal
): Promise<boolean> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return false;
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.3,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`OpenAI API error (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return true;
      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const token = json.choices?.[0]?.delta?.content;
        if (token) {
          controller.enqueue(encodeSseEvent("token", { content: token }));
        }
      } catch {
        // Ignore partial chunk JSON errors
      }
    }
  }
  return true;
}

async function streamFromGemini(
  controller: ReadableStreamDefaultController<Uint8Array>,
  systemPrompt: string,
  messages: ChatTurn[],
  signal?: AbortSignal
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const models = await resolveAvailableGeminiModels(apiKey);
  let lastStatus = 404;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.3 },
      }),
      signal,
    });

    if (response.status === 404 || response.status === 400) {
      lastStatus = response.status;
      continue; // Try next discovered model
    }

    if (!response.ok || !response.body) {
      lastStatus = response.status;
      throw new Error(`Gemini API error (${response.status})`);
    }

    cachedGeminiModel = model;
    const activeLabel = `Gemini · ${model}`;
    controller.enqueue(
      encodeSseEvent("meta", {
        provider: "gemini",
        label: activeLabel,
      })
    );

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        try {
          const json = JSON.parse(trimmed.slice(5).trim()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            controller.enqueue(encodeSseEvent("token", { content: text }));
          }
        } catch {
          // Ignore partial chunk JSON errors
        }
      }
    }
    return activeLabel;
  }

  throw new Error(`Gemini API error (${lastStatus} — no compatible model found for this key)`);
}

export function createAiChatStream(options: {
  messages: ChatTurn[];
  range: DateRange;
  overview: OverviewResponse;
  analytics: AnalyticsResponse;
  customers: Customer[];
  focusCustomer?: Customer | null;
  signal?: AbortSignal;
}): ReadableStream<Uint8Array> {
  const { messages, range, overview, analytics, customers, focusCustomer, signal } = options;
  const provider = detectAiProvider();
  const contextSummary = buildWorkspaceContextSummary(overview, analytics, customers, focusCustomer);
  const systemPrompt = buildCopilotSystemPrompt(contextSummary, range);
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let activeLabel = provider.label;
      let streamedLive = false;

      controller.enqueue(
        encodeSseEvent("meta", {
          provider: provider.id,
          label: activeLabel,
          range,
          focusCustomer: focusCustomer?.companyName ?? null,
        })
      );

      try {
        if (provider.id === "openai") {
          streamedLive = await streamFromOpenAi(controller, systemPrompt, messages, signal);
        } else if (provider.id === "gemini") {
          const resolvedLabel = await streamFromGemini(controller, systemPrompt, messages, signal);
          if (resolvedLabel) {
            streamedLive = true;
            activeLabel = resolvedLabel;
          }
        }
      } catch (err) {
        const reason = err instanceof Error ? err.message : "Upstream AI provider unavailable";
        activeLabel = "Demo Engine (Fallback)";
        controller.enqueue(
          encodeSseEvent("notice", {
            message: `${reason}. Switched seamlessly to the data-grounded engine.`,
            label: activeLabel,
          })
        );
      }

      if (!streamedLive) {
        const text = generateDataGroundedResponse(
          lastUserMessage,
          overview,
          analytics,
          customers,
          focusCustomer
        );
        const chunks = text.match(/\S+\s*/g) ?? [text];
        const delayMs = process.env.NODE_ENV === "test" ? 0 : 12;
        for (const chunk of chunks) {
          if (signal?.aborted) break;
          controller.enqueue(encodeSseEvent("token", { content: chunk }));
          if (delayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, delayMs));
          }
        }
      }

      controller.enqueue(encodeSseEvent("done", { label: activeLabel }));
      controller.close();
    },
  });
}

export async function generateExecutiveInsight(options: {
  overview: OverviewResponse;
  analytics: AnalyticsResponse;
  customers: Customer[];
  focusCustomer?: Customer | null;
}): Promise<{ headline: string; bullets: string[]; provider: string; generatedAt: string }> {
  const { overview, analytics, customers, focusCustomer } = options;
  const provider = detectAiProvider();
  const context = buildWorkspaceContextSummary(overview, analytics, customers, focusCustomer);

  if (provider.id === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.25,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: buildExecutiveInsightPrompt(context) }],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = data.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw) as { headline?: string; bullets?: string[] };
          if (parsed.headline && Array.isArray(parsed.bullets) && parsed.bullets.length > 0) {
            return {
              headline: parsed.headline,
              bullets: parsed.bullets.slice(0, 3),
              provider: provider.label,
              generatedAt: new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      // Fall back to deterministic insight below
    }
  }

  if (provider.id === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      const models = await resolveAvailableGeminiModels(apiKey);
      for (const model of models) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: buildExecutiveInsightPrompt(context) }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: "application/json",
            },
          }),
        });
        if (res.status === 404 || res.status === 400) continue;
        if (!res.ok) break;
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as { headline?: string; bullets?: string[] };
          if (parsed.headline && Array.isArray(parsed.bullets) && parsed.bullets.length > 0) {
            cachedGeminiModel = model;
            return {
              headline: parsed.headline,
              bullets: parsed.bullets.slice(0, 3),
              provider: `Gemini · ${model}`,
              generatedAt: new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      // Fall back to deterministic insight below
    }
  }

  if (focusCustomer) {
    const riskWord =
      focusCustomer.healthScore < 50
        ? "elevated churn risk"
        : focusCustomer.healthScore < 75
          ? "moderate engagement"
          : "healthy expansion posture";
    return {
      headline: `${focusCustomer.companyName} shows ${riskWord} with ${formatCurrency(focusCustomer.mrr)}/mo MRR and a ${focusCustomer.healthScore}/100 health score.`,
      bullets: [
        `Plan & Scale: ${focusCustomer.plan} tier utilizing ${focusCustomer.seats} active seats (${formatCurrency(Math.round(focusCustomer.mrr / Math.max(focusCustomer.seats, 1)))}/seat).`,
        focusCustomer.notes || `Last activity tracked by ${focusCustomer.owner}; monitor weekly active seat velocity.`,
        focusCustomer.healthScore < 60
          ? `Recommended Play: Trigger CS recovery outreach from ${focusCustomer.owner} within 48 hours.`
          : `Recommended Play: Pitch annual renewal expansion and AI Copilot workflow templates.`,
      ],
      provider: provider.label,
      generatedAt: new Date().toISOString(),
    };
  }

  return {
    ...overview.aiSummary,
    provider: provider.label,
    generatedAt: new Date().toISOString(),
  };
}
