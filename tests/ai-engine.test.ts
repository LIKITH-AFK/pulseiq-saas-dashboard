import { describe, it, expect, beforeEach } from "vitest";
import { createAiChatStream, generateDataGroundedResponse } from "@/lib/ai/engine";
import { getAllCustomers, getAnalyticsData, getOverviewData, resetDatabaseForTest } from "@/lib/db/store";

describe("AI Copilot Engine", () => {
  beforeEach(() => {
    resetDatabaseForTest();
  });

  it("grounds churn risk answers in real workspace customers", () => {
    const overview = getOverviewData("30d");
    const analytics = getAnalyticsData("30d");
    const customers = getAllCustomers();
    const reply = generateDataGroundedResponse(
      "Which accounts are at risk of churning?",
      overview,
      analytics,
      customers
    );
    expect(reply).toContain("Cobalt FinTech");
    expect(reply).toContain("Prioritized Retention Actions");
    expect(reply).toContain("| Account |");
  });

  it("streams SSE meta, token, and done events cleanly", async () => {
    const overview = getOverviewData("30d");
    const analytics = getAnalyticsData("30d");
    const customers = getAllCustomers();

    const stream = createAiChatStream({
      messages: [{ role: "user", content: "Summarize top revenue accounts" }],
      range: "30d",
      overview,
      analytics,
      customers,
    });

    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let full = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
    }

    expect(full).toContain("event: meta");
    expect(full).toContain("event: token");
    expect(full).toContain("event: done");
    expect(full).toContain("Strata");
  });
});
