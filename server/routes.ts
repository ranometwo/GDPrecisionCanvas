import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCampaignSchema, insertRuleSchema, insertTestCaseSchema, insertIngestBatchSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import multer from "multer";
import path from "path";
import fs from "fs/promises";

// Configure multer for file uploads
const upload = multer({
  dest: '/tmp/uploads',
  limits: {
    fileSize: 250 * 1024 * 1024, // 250MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (allowedMimes.includes(file.mimetype) || file.originalname.match(/\.(csv|xlsx|xls)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and XLSX files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // File Upload & Data Ingestion routes
  app.post("/api/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { type, owner } = z.object({
        type: z.enum(['users', 'events', 'geo_master', 'sku_master']),
        owner: z.string()
      }).parse(req.body);

      // Calculate file hash for idempotency
      const fileBuffer = await fs.readFile(req.file.path);
      const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

      // Create ingest batch record
      const batch = await storage.createIngestBatch({
        uploadId: crypto.randomUUID(),
        type,
        fileHash,
        status: 'pending',
        owner,
        fileName: req.file.originalname,
        storedFilePath: req.file.path, // Store actual file path from multer
        fileSize: req.file.size,
        totalRows: 0,
        insertedRows: 0,
        updatedRows: 0,
        duplicateRows: 0,
        errorRows: 0,
        mappingConfig: null
      });

      res.json({
        batchId: batch.id,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        fileHash,
        type,
        status: 'uploaded'
      });

    } catch (error) {
      console.error('File upload error:', error);
      res.status(400).json({ message: error instanceof Error ? error.message : 'Upload failed' });
    }
  });

  app.post("/api/upload/:batchId/parse", async (req, res) => {
    try {
      const batch = await storage.getIngestBatch(req.params.batchId);
      if (!batch) {
        return res.status(404).json({ message: "Batch not found" });
      }

      // Import file parsing utilities dynamically
      const { parseFileHeaders } = await import("./lib/file-parser");
      
      if (!batch.storedFilePath) {
        return res.status(400).json({ message: "File path not found" });
      }
      
      const parseResult = await parseFileHeaders(batch.storedFilePath, batch.type);

      res.json({
        batchId: batch.id,
        headers: parseResult.headers,
        sampleRows: parseResult.sampleRows,
        totalRows: parseResult.totalRows,
        detectedTypes: parseResult.detectedTypes,
        suggestedMapping: parseResult.suggestedMapping
      });

    } catch (error) {
      console.error('File parsing error:', error);
      res.status(500).json({ message: "Failed to parse file" });
    }
  });

  app.post("/api/upload/:batchId/validate", async (req, res) => {
    try {
      const batch = await storage.getIngestBatch(req.params.batchId);
      if (!batch) {
        return res.status(404).json({ message: "Batch not found" });
      }

      const { mapping } = z.object({
        mapping: z.record(z.string()) // column -> field mapping
      }).parse(req.body);

      // Import validation utilities dynamically
      const { validateMappedData } = await import("./lib/file-parser");
      
      if (!batch.storedFilePath) {
        return res.status(400).json({ message: "File path not found" });
      }
      
      const validationResult = await validateMappedData(batch.storedFilePath, batch.type, mapping);

      // Update batch with mapping config
      await storage.updateIngestBatch(batch.id, {
        mappingConfig: mapping,
        totalRows: validationResult.totalRows,
        errorRows: validationResult.errors.length
      });

      res.json({
        batchId: batch.id,
        valid: validationResult.valid,
        totalRows: validationResult.totalRows,
        validRows: validationResult.validRows,
        errors: validationResult.errors,
        preview: validationResult.preview
      });

    } catch (error) {
      console.error('File validation error:', error);
      res.status(500).json({ message: "Failed to validate file" });
    }
  });

  app.post("/api/upload/:batchId/import", async (req, res) => {
    try {
      const batch = await storage.getIngestBatch(req.params.batchId);
      if (!batch || !batch.mappingConfig) {
        return res.status(400).json({ message: "Batch not ready for import" });
      }

      // Update batch status to processing
      await storage.updateIngestBatch(batch.id, { status: 'processing' });

      // Import processing utilities dynamically
      const { processFileImport } = await import("./lib/file-processor");
      
      if (!batch.storedFilePath) {
        return res.status(400).json({ message: "File path not found" });
      }
      
      const importResult = await processFileImport(batch.storedFilePath, batch, storage);

      // Update batch with final results
      await storage.updateIngestBatch(batch.id, {
        status: importResult.success ? 'completed' : 'failed',
        completedAt: new Date(),
        insertedRows: importResult.inserted,
        updatedRows: importResult.updated,
        duplicateRows: importResult.duplicates,
        errorRows: importResult.errors
      });

      res.json({
        batchId: batch.id,
        success: importResult.success,
        message: importResult.message,
        inserted: importResult.inserted,
        updated: importResult.updated,
        duplicates: importResult.duplicates,
        errors: importResult.errors
      });

    } catch (error) {
      console.error('File import error:', error);
      await storage.updateIngestBatch(req.params.batchId, { 
        status: 'failed',
        completedAt: new Date()
      });
      res.status(500).json({ message: "Import failed" });
    }
  });

  app.get("/api/upload/batches", async (req, res) => {
    try {
      const batches = await storage.getIngestBatches();
      res.json(batches);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch batches" });
    }
  });

  app.get("/api/upload/:batchId", async (req, res) => {
    try {
      const batch = await storage.getIngestBatch(req.params.batchId);
      if (!batch) {
        return res.status(404).json({ message: "Batch not found" });
      }
      res.json(batch);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch batch" });
    }
  });

  // Master data routes
  app.get("/api/master/geo", async (req, res) => {
    try {
      const geoData = await storage.getGeoMaster();
      res.json(geoData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch geo master data" });
    }
  });

  app.get("/api/master/sku", async (req, res) => {
    try {
      const skuData = await storage.getSkuMaster();
      res.json(skuData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch SKU master data" });
    }
  });

  app.get("/api/events", async (req, res) => {
    try {
      const { limit, userId } = z.object({
        limit: z.coerce.number().optional(),
        userId: z.string().optional()
      }).parse(req.query);
      
      const events = await storage.getEvents(limit, userId);
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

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
