import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid work email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[0-9]/, "Include at least one number."),
  title: z.string().trim().min(2).max(60).optional().default("Product Analyst"),
});

export const customerStatusSchema = z.enum(["ACTIVE", "TRIAL", "AT_RISK", "CHURNED"]);
export const planTierSchema = z.enum(["ENTERPRISE", "GROWTH", "STARTER"]);
export const roleSchema = z.enum(["ADMIN", "MEMBER", "VIEWER"]);
export const dateRangeSchema = z.enum(["7d", "30d", "90d", "12m"]);

export const createCustomerSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required.").max(100),
  contactName: z.string().trim().min(2, "Contact name is required.").max(80),
  email: z.string().trim().email("Enter a valid contact email."),
  plan: planTierSchema,
  status: customerStatusSchema.default("ACTIVE"),
  mrr: z.coerce.number().finite().min(0, "MRR cannot be negative.").max(1_000_000),
  seats: z.coerce.number().int().min(1, "At least 1 seat is required.").max(10_000),
  healthScore: z.coerce.number().int().min(0).max(100).default(82),
  country: z.string().trim().min(2).max(60).default("United States"),
  industry: z.string().trim().min(2).max(60).default("SaaS"),
  owner: z.string().trim().min(2).max(80).default("Alex Morgan"),
  notes: z.string().trim().max(500).optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const customerQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  status: z.enum(["ALL", "ACTIVE", "TRIAL", "AT_RISK", "CHURNED"]).optional().default("ALL"),
  plan: z.enum(["ALL", "ENTERPRISE", "GROWTH", "STARTER"]).optional().default("ALL"),
  sortBy: z
    .enum(["companyName", "mrr", "healthScore", "seats", "lastActivityAt", "joinedAt"])
    .optional()
    .default("mrr"),
  sortDir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(8),
});

export const aiChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

export const aiChatRequestSchema = z.object({
  messages: z.array(aiChatMessageSchema).min(1).max(20),
  range: dateRangeSchema.optional().default("30d"),
  focusCustomerId: z.string().trim().max(64).optional(),
});

export const aiInsightRequestSchema = z.object({
  scope: z.enum(["overview", "customer"]).default("overview"),
  range: dateRangeSchema.optional().default("30d"),
  customerId: z.string().trim().max(64).optional(),
});

export const updateTeamRoleSchema = z.object({
  role: roleSchema,
});

export const inviteTeamMemberSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  title: z.string().trim().min(2).max(60),
  role: roleSchema.default("VIEWER"),
});

export const updateSettingsSchema = z.object({
  workspaceName: z.string().trim().min(2).max(80).optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
  currency: z.enum(["USD", "EUR", "GBP"]).optional(),
  notifications: z
    .object({
      churnAlerts: z.boolean(),
      weeklyDigest: z.boolean(),
      aiAnomalies: z.boolean(),
      billingUpdates: z.boolean(),
    })
    .optional(),
});

export const createApiKeySchema = z.object({
  name: z.string().trim().min(2, "Key name is required.").max(60),
  scopes: z.array(z.enum(["read:metrics", "read:customers", "write:customers", "ai:query"])).min(1),
});

export function zodFieldErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
