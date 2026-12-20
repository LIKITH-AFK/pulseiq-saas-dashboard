import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { LoginForm } from "@/components/auth/login-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("UI & Feature Components", () => {
  it("renders Button variants and handles clicks", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save Changes</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders Badge semantic variant text", () => {
    render(<Badge variant="success">Active</Badge>);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("renders KpiCard with formatted delta and sparkline", () => {
    render(
      <KpiCard
        metric={{
          id: "mrr",
          label: "Monthly Recurring Revenue",
          value: "$136,400",
          rawValue: 136400,
          changePct: 8.4,
          trend: "up",
          positiveIsGood: true,
          subtitle: "$1.6M annualized run rate",
          sparkline: [100, 110, 120, 136],
        }}
      />
    );
    expect(screen.getByText("Monthly Recurring Revenue")).toBeInTheDocument();
    expect(screen.getByText("$136,400")).toBeInTheDocument();
    expect(screen.getByText("+8.4%")).toBeInTheDocument();
  });

  it("renders Markdown tables and horizontal rules safely and escapes script injection", () => {
    render(
      <SafeMarkdown
        content={`### Summary\n\n---\n\n<script>alert('xss')</script>\n\n| Account | MRR |\n| :--- | ---: |\n| Northstar | $14,800 |`}
      />
    );
    expect(screen.getByText("Summary")).toBeInTheDocument();
    expect(screen.getByRole("separator")).toBeInTheDocument();
    expect(screen.getByText("Northstar")).toBeInTheDocument();
    expect(screen.getByText("$14,800")).toBeInTheDocument();
    // Script tag is rendered as harmless literal text, never an HTML <script> node
    expect(document.querySelector("script")).toBeNull();
  });

  it("validates LoginForm client-side before submission", async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/valid work email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
  });
});
