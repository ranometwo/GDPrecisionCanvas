import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean, uuid, decimal, unique, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  // Enhanced user profile fields
  name: text("name"),
  phone: text("phone"),
  email: text("email"),
  tier: text("tier"),
  dealerCode: text("dealer_code"),
  city: text("city"),
  language: text("language").default("en"),
  kycStatus: text("kyc_status").default("pending"), // pending, verified, rejected
  deviceId: text("device_id"),
  // Geographic fields
  zone: text("zone"),
  region: text("region"),
  tradeTty: text("trade_tty"),
  pincode: text("pincode"),
  // Custom attributes
  customAttrs: jsonb("custom_attrs"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  phoneIdx: index("users_phone_idx").on(table.phone),
  emailIdx: index("users_email_idx").on(table.email),
  geoIdx: index("users_geo_idx").on(table.zone, table.region, table.tradeTty, table.pincode),
}));

// Master data tables
export const geoMaster = pgTable("geo_master", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  zone: text("zone").notNull(),
  region: text("region").notNull(), // Region/State
  tradeTty: text("trade_tty").notNull(),
  pincode: text("pincode").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  effectiveFrom: timestamp("effective_from").defaultNow(),
  effectiveTo: timestamp("effective_to"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Prevent duplicate geographic combinations
  uniqueGeoCombo: unique("geo_master_unique_combo").on(
    table.zone, table.region, table.tradeTty, table.pincode
  ),
  zoneRegionIdx: index("geo_master_zone_region_idx").on(table.zone, table.region),
  pincodeIdx: index("geo_master_pincode_idx").on(table.pincode),
}));

export const skuMaster = pgTable("sku_master", {
  skuCode: text("sku_code").primaryKey(), // 12-digit zero-padded
  productGroup: text("product_group").notNull(),
  category: text("category").notNull(),
  subCategory: text("sub_category").notNull(),
  productName: text("product_name").notNull(),
  subBrand: text("sub_brand").notNull(),
  packVolume: text("pack_volume"),
  isActive: boolean("is_active").notNull().default(true),
  effectiveFrom: timestamp("effective_from").defaultNow(),
  effectiveTo: timestamp("effective_to"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  owner: text("owner"),
  status: text("status").notNull().default("draft"), // draft, active, paused, ended
  version: integer("version").notNull().default(1),
  // Enhanced scheduling
  startAt: timestamp("start_at"),
  endAt: timestamp("end_at"),
  timezone: text("timezone").default("Asia/Kolkata"),
  // Multi-level winner selection
  levelType: text("level_type"), // Zone, Region, TradeTTY, Pincode
  overlapAllowed: boolean("overlap_allowed").notNull().default(false),
  // Entry and winner rules
  entryRule: text("entry_rule").default("per_day"), // per_day, per_campaign, per_scan
  maxEntriesPerUser: integer("max_entries_per_user"),
  winnerSelectionMethod: text("winner_selection_method").default("auto_at_end"), // auto_at_end, manual
  // Targeting and configuration
  targetingConfig: jsonb("targeting_config"), // Geographic and product filters
  eligibilityConfig: jsonb("eligibility_config"), // Event and user conditions
  // Legacy fields (keeping for compatibility)
  holidayCalendar: text("holiday_calendar").default("India"),
  conflictPolicy: text("conflict_policy").default("allow_all"),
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
  eventId: varchar("event_id").notNull().references(() => events.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  idempotencyKey: text("idempotency_key").notNull(),
  eventData: jsonb("event_data").notNull(),
  ruleResult: boolean("rule_result"),
  effectsProduced: jsonb("effects_produced"),
  executedAt: timestamp("executed_at").defaultNow(),
}, (table) => ({
  // Prevent duplicate processing
  uniqueIdempotency: unique("execution_logs_unique_idempotency").on(table.campaignId, table.idempotencyKey),
  campaignIdIdx: index("execution_logs_campaign_id_idx").on(table.campaignId),
  userIdIdx: index("execution_logs_user_id_idx").on(table.userId),
  executedAtIdx: index("execution_logs_executed_at_idx").on(table.executedAt),
}));

// New tables for Multi-Level Lucky Draw Campaign
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventName: text("event_name").notNull(),
  eventTs: timestamp("event_ts").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id),
  // Geographic fields at event time
  zone: text("zone"),
  region: text("region"),
  tradeTty: text("trade_tty"),
  pincode: text("pincode"),
  // Product fields
  productGroup: text("product_group"),
  category: text("category"),
  subCategory: text("sub_category"),
  productName: text("product_name"),
  subBrand: text("sub_brand"),
  skuCode: text("sku_code").references(() => skuMaster.skuCode),
  packVolume: text("pack_volume"),
  // Event metadata
  levelKey: text("level_key"), // Value for the geographic level
  sourceEventId: text("source_event_id"),
  properties: jsonb("properties"),
  ingestBatchId: varchar("ingest_batch_id").references(() => ingestBatches.id),
  rowHash: text("row_hash"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("events_user_id_idx").on(table.userId),
  eventTsIdx: index("events_event_ts_idx").on(table.eventTs),
  eventNameIdx: index("events_event_name_idx").on(table.eventName),
  levelKeyIdx: index("events_level_key_idx").on(table.levelKey),
  userEventIdx: index("events_user_event_idx").on(table.userId, table.eventName, table.eventTs),
}));

export const eligibilitySnapshot = pgTable("eligibility_snapshot", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  snapshotAt: timestamp("snapshot_at").defaultNow(),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  // Geographic fields
  zone: text("zone"),
  region: text("region"),
  tradeTty: text("trade_tty"),
  pincode: text("pincode"),
  // Product fields
  productGroup: text("product_group"),
  category: text("category"),
  subCategory: text("sub_category"),
  productName: text("product_name"),
  subBrand: text("sub_brand"),
  skuCode: text("sku_code"),
  packVolume: text("pack_volume"),
  // Eligibility result
  eligibleFlag: boolean("eligible_flag").notNull(),
  reason: text("reason"),
  cohort: text("cohort"), // new, returning
  channel: text("channel"),
  device: text("device"),
  dealerId: text("dealer_id"),
}, (table) => ({
  campaignIdIdx: index("eligibility_campaign_id_idx").on(table.campaignId),
  userIdIdx: index("eligibility_user_id_idx").on(table.userId),
  snapshotIdx: index("eligibility_snapshot_at_idx").on(table.snapshotAt),
}));

export const entries = pgTable("entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  // Geographic fields
  zone: text("zone"),
  region: text("region"),
  tradeTty: text("trade_tty"),
  pincode: text("pincode"),
  // Product fields (when applicable)
  productGroup: text("product_group"),
  category: text("category"),
  subCategory: text("sub_category"),
  productName: text("product_name"),
  subBrand: text("sub_brand"),
  skuCode: text("sku_code").references(() => skuMaster.skuCode),
  packVolume: text("pack_volume"),
  // Entry metadata
  entryId: text("entry_id").notNull().unique(),
  entryTs: timestamp("entry_ts").defaultNow(),
  ruleApplied: text("rule_applied"),
  dedupeKey: text("dedupe_key").notNull(),
  sourceEventId: text("source_event_id"),
  sourceEventHash: text("source_event_hash"),
}, (table) => ({
  // Prevent duplicate entries per campaign
  uniqueDedupeKey: unique("entries_unique_dedupe").on(table.campaignId, table.dedupeKey),
  campaignIdIdx: index("entries_campaign_id_idx").on(table.campaignId),
  userIdIdx: index("entries_user_id_idx").on(table.userId),
  levelKeyIdx: index("entries_level_key_idx").on(table.zone, table.region, table.tradeTty, table.pincode),
  campaignUserIdx: index("entries_campaign_user_idx").on(table.campaignId, table.userId),
}));

export const winners = pgTable("winners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  levelKey: text("level_key").notNull(), // Value for chosen level (Zone/Region/Trade TTY/Pincode)
  winnerUserId: varchar("winner_user_id").notNull().references(() => users.id),
  rank: integer("rank").notNull(),
  selectionTs: timestamp("selection_ts").defaultNow(),
  rngSeed: text("rng_seed"),
  method: text("method").default("random"),
  exclusionReason: text("exclusion_reason"),
}, (table) => ({
  // Prevent duplicate winners per campaign level and rank
  uniqueWinner: unique("winners_unique_level_rank").on(table.campaignId, table.levelKey, table.rank),
  campaignIdIdx: index("winners_campaign_id_idx").on(table.campaignId),
  levelKeyIdx: index("winners_level_key_idx").on(table.levelKey),
  userIdIdx: index("winners_user_id_idx").on(table.winnerUserId),
}));

export const payouts = pgTable("payouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  winnerId: varchar("winner_id").notNull().references(() => winners.id),
  winnerUserId: varchar("winner_user_id").notNull().references(() => users.id),
  prizeType: text("prize_type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }),
  currency: text("currency").default("INR"),
  status: text("status").default("pending"), // pending, fulfilled, failed
  fulfillmentTs: timestamp("fulfillment_ts"),
  referenceNo: text("reference_no"),
  providerPayload: jsonb("provider_payload"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Prevent duplicate payouts per winner
  uniquePayout: unique("payouts_unique_winner").on(table.winnerId),
  campaignIdIdx: index("payouts_campaign_id_idx").on(table.campaignId),
  winnerIdIdx: index("payouts_winner_id_idx").on(table.winnerId),
  statusIdx: index("payouts_status_idx").on(table.status),
}));

export const ingestBatches = pgTable("ingest_batches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  uploadId: varchar("upload_id").notNull(),
  type: text("type").notNull(), // users, events, geo_master, sku_master
  fileHash: text("file_hash").notNull(),
  templateId: varchar("template_id"),
  status: text("status").default("pending"), // pending, processing, completed, failed
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  // Processing results
  totalRows: integer("total_rows"),
  insertedRows: integer("inserted_rows"),
  updatedRows: integer("updated_rows"),
  duplicateRows: integer("duplicate_rows"),
  errorRows: integer("error_rows"),
  // Metadata
  owner: text("owner").notNull(),
  fileName: text("file_name"),
  storedFilePath: text("stored_file_path"), // Actual path where multer stored the file
  fileSize: integer("file_size"),
  mappingConfig: jsonb("mapping_config"),
});

// Relations
export const campaignsRelations = relations(campaigns, ({ many }) => ({
  rules: many(rules),
  testCases: many(testCases),
  eligibilitySnapshots: many(eligibilitySnapshot),
  entries: many(entries),
  winners: many(winners),
  payouts: many(payouts),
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

export const eligibilitySnapshotRelations = relations(eligibilitySnapshot, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [eligibilitySnapshot.campaignId],
    references: [campaigns.id],
  }),
}));

export const entriesRelations = relations(entries, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [entries.campaignId],
    references: [campaigns.id],
  }),
}));

export const winnersRelations = relations(winners, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [winners.campaignId],
    references: [campaigns.id],
  }),
}));

export const payoutsRelations = relations(payouts, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [payouts.campaignId],
    references: [campaigns.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  updatedAt: true,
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

export const insertGeoMasterSchema = createInsertSchema(geoMaster).omit({
  id: true,
  createdAt: true,
});

export const insertSkuMasterSchema = createInsertSchema(skuMaster).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export const insertEligibilitySnapshotSchema = createInsertSchema(eligibilitySnapshot).omit({
  id: true,
  snapshotAt: true,
});

export const insertEntrySchema = createInsertSchema(entries).omit({
  id: true,
  entryTs: true,
});

export const insertWinnerSchema = createInsertSchema(winners).omit({
  id: true,
  selectionTs: true,
});

export const insertPayoutSchema = createInsertSchema(payouts).omit({
  id: true,
  createdAt: true,
});

export const insertIngestBatchSchema = createInsertSchema(ingestBatches).omit({
  id: true,
  startedAt: true,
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

// New types
export type GeoMaster = typeof geoMaster.$inferSelect;
export type InsertGeoMaster = z.infer<typeof insertGeoMasterSchema>;

export type SkuMaster = typeof skuMaster.$inferSelect;
export type InsertSkuMaster = z.infer<typeof insertSkuMasterSchema>;

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

export type EligibilitySnapshot = typeof eligibilitySnapshot.$inferSelect;
export type InsertEligibilitySnapshot = z.infer<typeof insertEligibilitySnapshotSchema>;

export type Entry = typeof entries.$inferSelect;
export type InsertEntry = z.infer<typeof insertEntrySchema>;

export type Winner = typeof winners.$inferSelect;
export type InsertWinner = z.infer<typeof insertWinnerSchema>;

export type Payout = typeof payouts.$inferSelect;
export type InsertPayout = z.infer<typeof insertPayoutSchema>;

export type IngestBatch = typeof ingestBatches.$inferSelect;
export type InsertIngestBatch = z.infer<typeof insertIngestBatchSchema>;
