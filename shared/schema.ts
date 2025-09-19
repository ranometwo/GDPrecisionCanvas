import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  status: text("status").notNull().default("draft"), // draft, published
  version: integer("version").notNull().default(1),
  timezone: text("timezone").default("Asia/Kolkata"),
  holidayCalendar: text("holiday_calendar").default("India"),
  conflictPolicy: text("conflict_policy").default("allow_all"), // allow_all, first_match, highest_payout
  settings: jsonb("settings"),
  budgets: jsonb("budgets"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  publishedAt: timestamp("published_at"),
});

export const rules = pgTable("rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  conditions: jsonb("conditions_data"),
  effects: jsonb("effects_data"),
  elseEffects: jsonb("else_effects_data"),
  budgets: jsonb("budgets"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const testCases = pgTable("test_cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  testData: jsonb("test_data").notNull(),
  expectedResults: jsonb("expected_results"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const executionLogs = pgTable("execution_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  ruleId: varchar("rule_id").references(() => rules.id),
  eventId: text("event_id").notNull(),
  userId: text("user_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  eventData: jsonb("event_data").notNull(),
  ruleResult: boolean("rule_result"),
  effectsProduced: jsonb("effects_produced"),
  executedAt: timestamp("executed_at").defaultNow(),
});

// Relations
export const campaignsRelations = relations(campaigns, ({ many }) => ({
  rules: many(rules),
  testCases: many(testCases),
}));

export const rulesRelations = relations(rules, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [rules.campaignId],
    references: [campaigns.id],
  }),
}));

export const testCasesRelations = relations(testCases, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [testCases.campaignId],
    references: [campaigns.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
});

export const insertRuleSchema = createInsertSchema(rules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTestCaseSchema = createInsertSchema(testCases).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

export type Rule = typeof rules.$inferSelect;
export type InsertRule = z.infer<typeof insertRuleSchema>;

export type TestCase = typeof testCases.$inferSelect;
export type InsertTestCase = z.infer<typeof insertTestCaseSchema>;

export type ExecutionLog = typeof executionLogs.$inferSelect;
