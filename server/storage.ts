import { 
  campaigns, 
  rules, 
  testCases, 
  executionLogs,
  users,
  ingestBatches,
  events,
  geoMaster,
  skuMaster,
  type Campaign, 
  type Rule, 
  type TestCase, 
  type ExecutionLog,
  type User,
  type IngestBatch,
  type Event,
  type GeoMaster,
  type SkuMaster,
  type InsertCampaign, 
  type InsertRule, 
  type InsertTestCase,
  type InsertUser,
  type InsertIngestBatch,
  type InsertEvent,
  type InsertGeoMaster,
  type InsertSkuMaster
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createUsersBatch(users: InsertUser[]): Promise<User[]>;

  // Campaigns
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign>;
  publishCampaign(id: string): Promise<Campaign>;
  deleteCampaign(id: string): Promise<void>;

  // Rules
  getRulesByCampaign(campaignId: string): Promise<Rule[]>;
  getRule(id: string): Promise<Rule | undefined>;
  createRule(rule: InsertRule): Promise<Rule>;
  updateRule(id: string, rule: Partial<InsertRule>): Promise<Rule>;
  deleteRule(id: string): Promise<void>;
  reorderRules(campaignId: string, ruleIds: string[]): Promise<void>;

  // Test Cases
  getTestCasesByCampaign(campaignId: string): Promise<TestCase[]>;
  createTestCase(testCase: InsertTestCase): Promise<TestCase>;
  deleteTestCase(id: string): Promise<void>;

  // Execution Logs
  logExecution(log: Omit<ExecutionLog, 'id' | 'executedAt'>): Promise<ExecutionLog>;
  getExecutionLogs(campaignId: string, limit?: number): Promise<ExecutionLog[]>;

  // File Upload & Data Ingestion
  createIngestBatch(batch: InsertIngestBatch): Promise<IngestBatch>;
  updateIngestBatch(id: string, updates: Partial<InsertIngestBatch>): Promise<IngestBatch>;
  getIngestBatch(id: string): Promise<IngestBatch | undefined>;
  getIngestBatches(limit?: number): Promise<IngestBatch[]>;

  // Events
  createEventsBatch(events: InsertEvent[]): Promise<Event[]>;
  getEvents(limit?: number, userId?: string): Promise<Event[]>;

  // Master Data
  getGeoMaster(): Promise<GeoMaster[]>;
  createGeoMasterBatch(geoData: InsertGeoMaster[]): Promise<GeoMaster[]>;
  getSkuMaster(): Promise<SkuMaster[]>;
  createSkuMasterBatch(skuData: InsertSkuMaster[]): Promise<SkuMaster[]>;
  getSkuByCode(skuCode: string): Promise<SkuMaster | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Campaigns
  async getCampaigns(): Promise<Campaign[]> {
    return await db.select().from(campaigns).orderBy(desc(campaigns.updatedAt));
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return campaign || undefined;
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
    return newCampaign;
  }

  async updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign> {
    const [updatedCampaign] = await db
      .update(campaigns)
      .set({ ...campaign, updatedAt: new Date() })
      .where(eq(campaigns.id, id))
      .returning();
    return updatedCampaign;
  }

  async publishCampaign(id: string): Promise<Campaign> {
    const [publishedCampaign] = await db
      .update(campaigns)
      .set({ 
        status: "published", 
        publishedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(campaigns.id, id))
      .returning();
    return publishedCampaign;
  }

  async deleteCampaign(id: string): Promise<void> {
    await db.delete(campaigns).where(eq(campaigns.id, id));
  }

  // Rules
  async getRulesByCampaign(campaignId: string): Promise<Rule[]> {
    return await db
      .select()
      .from(rules)
      .where(eq(rules.campaignId, campaignId))
      .orderBy(rules.orderIndex);
  }

  async getRule(id: string): Promise<Rule | undefined> {
    const [rule] = await db.select().from(rules).where(eq(rules.id, id));
    return rule || undefined;
  }

  async createRule(rule: InsertRule): Promise<Rule> {
    const [newRule] = await db.insert(rules).values(rule).returning();
    return newRule;
  }

  async updateRule(id: string, rule: Partial<InsertRule>): Promise<Rule> {
    const [updatedRule] = await db
      .update(rules)
      .set({ ...rule, updatedAt: new Date() })
      .where(eq(rules.id, id))
      .returning();
    return updatedRule;
  }

  async deleteRule(id: string): Promise<void> {
    await db.delete(rules).where(eq(rules.id, id));
  }

  async reorderRules(campaignId: string, ruleIds: string[]): Promise<void> {
    for (let i = 0; i < ruleIds.length; i++) {
      await db
        .update(rules)
        .set({ orderIndex: i })
        .where(and(eq(rules.id, ruleIds[i]), eq(rules.campaignId, campaignId)));
    }
  }

  // Test Cases
  async getTestCasesByCampaign(campaignId: string): Promise<TestCase[]> {
    return await db
      .select()
      .from(testCases)
      .where(eq(testCases.campaignId, campaignId))
      .orderBy(desc(testCases.createdAt));
  }

  async createTestCase(testCase: InsertTestCase): Promise<TestCase> {
    const [newTestCase] = await db.insert(testCases).values(testCase).returning();
    return newTestCase;
  }

  async deleteTestCase(id: string): Promise<void> {
    await db.delete(testCases).where(eq(testCases.id, id));
  }

  // Enhanced Users
  async createUsersBatch(userList: InsertUser[]): Promise<User[]> {
    if (userList.length === 0) return [];
    const newUsers = await db.insert(users).values(userList).returning();
    return newUsers;
  }

  // Execution Logs
  async logExecution(log: Omit<ExecutionLog, 'id' | 'executedAt'>): Promise<ExecutionLog> {
    const [newLog] = await db.insert(executionLogs).values(log).returning();
    return newLog;
  }

  async getExecutionLogs(campaignId: string, limit = 100): Promise<ExecutionLog[]> {
    return await db
      .select()
      .from(executionLogs)
      .where(eq(executionLogs.campaignId, campaignId))
      .orderBy(desc(executionLogs.executedAt))
      .limit(limit);
  }

  // File Upload & Data Ingestion
  async createIngestBatch(batch: InsertIngestBatch): Promise<IngestBatch> {
    const [newBatch] = await db.insert(ingestBatches).values(batch).returning();
    return newBatch;
  }

  async updateIngestBatch(id: string, updates: Partial<InsertIngestBatch>): Promise<IngestBatch> {
    const [updatedBatch] = await db
      .update(ingestBatches)
      .set(updates)
      .where(eq(ingestBatches.id, id))
      .returning();
    return updatedBatch;
  }

  async getIngestBatch(id: string): Promise<IngestBatch | undefined> {
    const [batch] = await db.select().from(ingestBatches).where(eq(ingestBatches.id, id));
    return batch || undefined;
  }

  async getIngestBatches(limit = 50): Promise<IngestBatch[]> {
    return await db
      .select()
      .from(ingestBatches)
      .orderBy(desc(ingestBatches.startedAt))
      .limit(limit);
  }

  // Events
  async createEventsBatch(eventList: InsertEvent[]): Promise<Event[]> {
    if (eventList.length === 0) return [];
    const newEvents = await db.insert(events).values(eventList).returning();
    return newEvents;
  }

  async getEvents(limit = 100, userId?: string): Promise<Event[]> {
    let query = db.select().from(events);
    
    if (userId) {
      query = query.where(eq(events.userId, userId));
    }
    
    return await query.orderBy(desc(events.eventTs)).limit(limit);
  }

  // Master Data
  async getGeoMaster(): Promise<GeoMaster[]> {
    return await db
      .select()
      .from(geoMaster)
      .where(eq(geoMaster.isActive, true))
      .orderBy(geoMaster.zone, geoMaster.region, geoMaster.tradeTty, geoMaster.pincode);
  }

  async createGeoMasterBatch(geoData: InsertGeoMaster[]): Promise<GeoMaster[]> {
    if (geoData.length === 0) return [];
    const newGeoData = await db.insert(geoMaster).values(geoData).returning();
    return newGeoData;
  }

  async getSkuMaster(): Promise<SkuMaster[]> {
    return await db
      .select()
      .from(skuMaster)
      .where(eq(skuMaster.isActive, true))
      .orderBy(skuMaster.productGroup, skuMaster.category, skuMaster.skuCode);
  }

  async createSkuMasterBatch(skuData: InsertSkuMaster[]): Promise<SkuMaster[]> {
    if (skuData.length === 0) return [];
    const newSkuData = await db.insert(skuMaster).values(skuData).returning();
    return newSkuData;
  }

  async getSkuByCode(skuCode: string): Promise<SkuMaster | undefined> {
    const [sku] = await db.select().from(skuMaster).where(eq(skuMaster.skuCode, skuCode));
    return sku || undefined;
  }
}

export const storage = new DatabaseStorage();
