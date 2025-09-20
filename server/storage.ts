import { 
  campaigns, 
  rules, 
  testCases, 
  executionLogs,
  users,
  type Campaign, 
  type Rule, 
  type TestCase, 
  type ExecutionLog,
  type User,
  type InsertCampaign, 
  type InsertRule, 
  type InsertTestCase,
  type InsertUser
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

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
}

export const storage = new DatabaseStorage();
