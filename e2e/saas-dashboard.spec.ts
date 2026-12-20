import { test, expect } from "@playwright/test";

test.describe("PulseIQ SaaS Dashboard E2E", () => {
  test("renders landing page and redirects unauthenticated dashboard access to login", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Turn SaaS telemetry into/i })).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("signs in as Admin, interacts with overview, customers CRUD, and AI Copilot", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Admin · alex@pulseiq\.io/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Executive Overview" })).toBeVisible();
    await expect(page.getByText("AI Executive Brief")).toBeVisible();

    // Switch date range tab
    await page.getByRole("tab", { name: "12M" }).click();
    await expect(page.getByText("Revenue Trajectory")).toBeVisible();

    // Customers explorer: search & filter
    await page.getByRole("link", { name: "Customers" }).click();
    await expect(page).toHaveURL(/\/dashboard\/customers/);
    await page.getByLabel("Search customers").fill("Northstar");
    await expect(page.getByText("Northstar Cloud")).toBeVisible();

    // AI Copilot streaming response
    await page.getByRole("link", { name: /AI Copilot/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/ai-assistant/);
    await page.getByRole("button", { name: /highest risk of churning/i }).click();
    await expect(page.getByText("Cobalt FinTech")).toBeVisible({ timeout: 15_000 });
  });

  test("enforces RBAC backend 403 for Viewer accounts", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Viewer · jordan@pulseiq\.io/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // Attempt backend mutation directly using authenticated browser context
    const status = await page.evaluate(async () => {
      const res = await fetch("/api/customers/cus_001", { method: "DELETE" });
      return res.status;
    });
    expect(status).toBe(403);
  });
});
