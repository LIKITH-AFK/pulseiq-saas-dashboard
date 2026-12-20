import { describe, it, expect, beforeEach } from "vitest";
import {
  createCustomer,
  deleteCustomer,
  getOverviewData,
  queryCustomers,
  resetDatabaseForTest,
  updateCustomer,
} from "@/lib/db/store";
import { createCustomerSchema, registerSchema } from "@/lib/validation/schemas";
import { buildCustomersCsv } from "@/lib/utils";

describe("Data Store & Validation", () => {
  beforeEach(() => {
    resetDatabaseForTest();
  });

  it("validates customer creation and password registration schemas", () => {
    const valid = createCustomerSchema.safeParse({
      companyName: "Acme Corp",
      contactName: "Jane Doe",
      email: "jane@acme.io",
      plan: "ENTERPRISE",
      mrr: "8500",
      seats: "40",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.mrr).toBe(8500);
      expect(valid.data.seats).toBe(40);
    }

    const badPass = registerSchema.safeParse({
      name: "Test",
      email: "test@acme.io",
      password: "weak",
    });
    expect(badPass.success).toBe(false);
  });

  it("supports search, filtering, sorting, and pagination", () => {
    const riskPage = queryCustomers({ status: "AT_RISK", page: 1, pageSize: 10 });
    expect(riskPage.total).toBeGreaterThan(0);
    expect(riskPage.items.every((c) => c.status === "AT_RISK")).toBe(true);

    const searchPage = queryCustomers({ search: "Northstar" });
    expect(searchPage.total).toBe(1);
    expect(searchPage.items[0].companyName).toBe("Northstar Cloud");

    const sorted = queryCustomers({ sortBy: "mrr", sortDir: "desc", pageSize: 5 });
    expect(sorted.items[0].mrr).toBeGreaterThanOrEqual(sorted.items[1].mrr);
  });

  it("performs full customer CRUD lifecycle", () => {
    const created = createCustomer(
      {
        companyName: "Orbit AI",
        contactName: "Sam Lee",
        email: "sam@orbit.ai",
        plan: "GROWTH",
        status: "ACTIVE",
        mrr: 5200,
        seats: 30,
        healthScore: 89,
        country: "United States",
        industry: "AI",
        owner: "Alex Morgan",
      },
      "Alex Morgan"
    );
    expect(created.id).toMatch(/^cus_/);

    const updated = updateCustomer(created.id, { mrr: 6400, status: "AT_RISK" }, "Alex Morgan");
    expect(updated?.mrr).toBe(6400);
    expect(updated?.status).toBe("AT_RISK");

    const deleted = deleteCustomer(created.id, "Alex Morgan");
    expect(deleted?.companyName).toBe("Orbit AI");
  });

  it("computes overview aggregations across date ranges", () => {
    const ov7 = getOverviewData("7d");
    const ov12 = getOverviewData("12m");
    expect(ov7.kpis).toHaveLength(4);
    expect(ov7.revenueSeries).toHaveLength(7);
    expect(ov12.revenueSeries).toHaveLength(12);
    expect(ov12.planBreakdown).toHaveLength(3);
  });

  it("neutralizes CSV formula injection characters", () => {
    const csv = buildCustomersCsv([
      {
        id: "cus_evil",
        companyName: "=CMD('calc')",
        contactName: "+Bad",
        email: "a@b.com",
        plan: "STARTER",
        status: "ACTIVE",
        mrr: 100,
        seats: 2,
        healthScore: 80,
        country: "US",
        industry: "SaaS",
        owner: "Alex",
        lastActivityAt: new Date().toISOString(),
        joinedAt: new Date().toISOString(),
      },
    ]);
    expect(csv).toContain(`"'=CMD('calc')"`);
    expect(csv).toContain(`"'+Bad"`);
  });
});
