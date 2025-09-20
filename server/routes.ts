import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCampaignSchema, insertRuleSchema, insertTestCaseSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  // Campaign routes
  app.get("/api/campaigns", async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns();
      res.json(campaigns);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    try {
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }
      res.json(campaign);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch campaign" });
    }
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const campaign = insertCampaignSchema.parse(req.body);
      const newCampaign = await storage.createCampaign(campaign);
      res.json(newCampaign);
    } catch (error) {
      res.status(400).json({ message: "Invalid campaign data" });
    }
  });

  app.patch("/api/campaigns/:id", async (req, res) => {
    try {
      const updates = insertCampaignSchema.partial().parse(req.body);
      const updatedCampaign = await storage.updateCampaign(req.params.id, updates);
      res.json(updatedCampaign);
    } catch (error) {
      res.status(400).json({ message: "Invalid campaign data" });
    }
  });

  app.post("/api/campaigns/:id/publish", async (req, res) => {
    try {
      const publishedCampaign = await storage.publishCampaign(req.params.id);
      res.json(publishedCampaign);
    } catch (error) {
      res.status(500).json({ message: "Failed to publish campaign" });
    }
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    try {
      await storage.deleteCampaign(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete campaign" });
    }
  });

  // Rule routes
  app.get("/api/campaigns/:campaignId/rules", async (req, res) => {
    try {
      const rules = await storage.getRulesByCampaign(req.params.campaignId);
      res.json(rules);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rules" });
    }
  });

  app.post("/api/campaigns/:campaignId/rules", async (req, res) => {
    try {
      const rule = insertRuleSchema.parse({
        ...req.body,
        campaignId: req.params.campaignId,
      });
      const newRule = await storage.createRule(rule);
      res.json(newRule);
    } catch (error) {
      res.status(400).json({ message: "Invalid rule data" });
    }
  });

  app.patch("/api/rules/:id", async (req, res) => {
    try {
      const updates = insertRuleSchema.partial().parse(req.body);
      const updatedRule = await storage.updateRule(req.params.id, updates);
      res.json(updatedRule);
    } catch (error) {
      res.status(400).json({ message: "Invalid rule data" });
    }
  });

  app.delete("/api/rules/:id", async (req, res) => {
    try {
      await storage.deleteRule(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete rule" });
    }
  });

  app.post("/api/campaigns/:campaignId/rules/reorder", async (req, res) => {
    try {
      const { ruleIds } = z.object({ ruleIds: z.array(z.string()) }).parse(req.body);
      await storage.reorderRules(req.params.campaignId, ruleIds);
      res.status(204).send();
    } catch (error) {
      res.status(400).json({ message: "Invalid reorder data" });
    }
  });

  // Test case routes
  app.get("/api/campaigns/:campaignId/test-cases", async (req, res) => {
    try {
      const testCases = await storage.getTestCasesByCampaign(req.params.campaignId);
      res.json(testCases);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch test cases" });
    }
  });

  app.post("/api/campaigns/:campaignId/test-cases", async (req, res) => {
    try {
      const testCase = insertTestCaseSchema.parse({
        ...req.body,
        campaignId: req.params.campaignId,
      });
      const newTestCase = await storage.createTestCase(testCase);
      res.json(newTestCase);
    } catch (error) {
      res.status(400).json({ message: "Invalid test case data" });
    }
  });

  app.delete("/api/test-cases/:id", async (req, res) => {
    try {
      await storage.deleteTestCase(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete test case" });
    }
  });

  // Rule simulation endpoint
  app.post("/api/campaigns/:campaignId/simulate", async (req, res) => {
    try {
      const { testData } = z.object({ 
        testData: z.record(z.any())
      }).parse(req.body);

      const campaign = await storage.getCampaign(req.params.campaignId);
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      const rules = await storage.getRulesByCampaign(req.params.campaignId);
      
      // Import rule engine dynamically to avoid circular dependencies
      const { evaluateRules } = await import("./lib/rule-engine");
      const results = evaluateRules(rules, testData, campaign as any);
      
      res.json(results);
    } catch (error) {
      console.error("Simulation error:", error);
      res.status(400).json({ message: "Simulation failed" });
    }
  });

  // Template endpoint
  app.get("/api/templates", async (req, res) => {
    try {
      // Import templates dynamically
      const { getTemplates } = await import("./lib/templates");
      const templates = getTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
