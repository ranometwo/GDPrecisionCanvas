import csv from 'csv-parser';
import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import type { IStorage } from '../storage';
import type { IngestBatch, InsertUser, InsertEvent, InsertGeoMaster, InsertSkuMaster } from '@shared/schema';

interface ImportResult {
  success: boolean;
  message: string;
  inserted: number;
  updated: number;
  duplicates: number;
  errors: number;
}

export async function processFileImport(
  filePath: string, 
  batch: IngestBatch, 
  storage: IStorage
): Promise<ImportResult> {
  try {
    const mapping = batch.mappingConfig as Record<string, string>;
    if (!mapping) {
      throw new Error('No mapping configuration found');
    }

    const ext = path.extname(filePath).toLowerCase();
    let rows: any[] = [];

    // Read file data
    if (ext === '.csv') {
      await new Promise<void>((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (data) => rows.push(data))
          .on('end', resolve)
          .on('error', reject);
      });
    } else if (ext === '.xlsx' || ext === '.xls') {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(worksheet) as any[];
    }

    // Process based on data type
    switch (batch.type) {
      case 'users':
        return await processUsers(rows, mapping, storage, batch.id);
      case 'events':
        return await processEvents(rows, mapping, storage, batch.id);
      case 'geo_master':
        return await processGeoMaster(rows, mapping, storage);
      case 'sku_master':
        return await processSkuMaster(rows, mapping, storage);
      default:
        throw new Error(`Unsupported batch type: ${batch.type}`);
    }

  } catch (error) {
    console.error('Import processing error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Import failed',
      inserted: 0,
      updated: 0,
      duplicates: 0,
      errors: 0
    };
  }
}

async function processUsers(
  rows: any[], 
  mapping: Record<string, string>, 
  storage: IStorage, 
  batchId: string
): Promise<ImportResult> {
  const users: InsertUser[] = [];
  let errors = 0;
  let duplicates = 0;

  for (const row of rows) {
    try {
      const user: InsertUser = {
        username: '', // Will be set from mapping
        name: null,
        phone: null,
        email: null,
        tier: null,
        dealerCode: null,
        city: null,
        language: 'en',
        kycStatus: 'pending',
        deviceId: null,
        zone: null,
        region: null,
        tradeTty: null,
        pincode: null,
        customAttrs: null
      };

      // Apply mapping and transformations
      for (const [column, field] of Object.entries(mapping)) {
        let value = row[column];
        
        if (value !== null && value !== undefined) {
          // Transform data based on field type
          if (field === 'pincode' && value) {
            value = transformPincode(value);
          } else if (typeof value === 'string') {
            value = value.trim();
          }

          // Set the field value
          if (field === 'user_id') {
            user.username = String(value); // Map user_id to username
          } else {
            (user as any)[field] = value;
          }
        }
      }

      // Validate required fields
      if (!user.username) {
        errors++;
        continue;
      }

      users.push(user);
    } catch (err) {
      errors++;
    }
  }

  try {
    const insertedUsers = await storage.createUsersBatch(users);
    return {
      success: true,
      message: `Successfully imported ${insertedUsers.length} users`,
      inserted: insertedUsers.length,
      updated: 0,
      duplicates,
      errors
    };
  } catch (err) {
    // Handle unique constraint violations as duplicates
    return {
      success: false,
      message: 'Some users could not be imported due to duplicates',
      inserted: 0,
      updated: 0,
      duplicates: users.length,
      errors
    };
  }
}

async function processEvents(
  rows: any[], 
  mapping: Record<string, string>, 
  storage: IStorage, 
  batchId: string
): Promise<ImportResult> {
  const events: InsertEvent[] = [];
  let errors = 0;

  for (const row of rows) {
    try {
      const event: InsertEvent = {
        eventName: '',
        eventTs: new Date(),
        userId: '',
        zone: null,
        region: null,
        tradeTty: null,
        pincode: null,
        productGroup: null,
        category: null,
        subCategory: null,
        productName: null,
        subBrand: null,
        skuCode: null,
        packVolume: null,
        levelKey: null,
        sourceEventId: null,
        properties: null,
        ingestBatchId: batchId,
        rowHash: null
      };

      // Apply mapping and transformations
      for (const [column, field] of Object.entries(mapping)) {
        let value = row[column];
        
        if (value !== null && value !== undefined) {
          // Transform data based on field type
          if (field === 'event_ts') {
            value = new Date(value);
          } else if (field === 'sku_code' && value) {
            value = transformSku(value);
          } else if (field === 'pincode' && value) {
            value = transformPincode(value);
          } else if (typeof value === 'string') {
            value = value.trim();
          }

          (event as any)[field] = value;
        }
      }

      // Validate required fields
      if (!event.eventName || !event.userId) {
        errors++;
        continue;
      }

      // Generate row hash for idempotency
      event.rowHash = generateRowHash(event);
      
      events.push(event);
    } catch (err) {
      errors++;
    }
  }

  try {
    const insertedEvents = await storage.createEventsBatch(events);
    return {
      success: true,
      message: `Successfully imported ${insertedEvents.length} events`,
      inserted: insertedEvents.length,
      updated: 0,
      duplicates: 0,
      errors
    };
  } catch (err) {
    return {
      success: false,
      message: 'Failed to import events',
      inserted: 0,
      updated: 0,
      duplicates: 0,
      errors: events.length
    };
  }
}

async function processGeoMaster(
  rows: any[], 
  mapping: Record<string, string>, 
  storage: IStorage
): Promise<ImportResult> {
  const geoData: InsertGeoMaster[] = [];
  let errors = 0;

  for (const row of rows) {
    try {
      const geo: InsertGeoMaster = {
        zone: '',
        region: '',
        tradeTty: '',
        pincode: '',
        isActive: true,
        effectiveFrom: new Date(),
        effectiveTo: null
      };

      // Apply mapping
      for (const [column, field] of Object.entries(mapping)) {
        let value = row[column];
        
        if (value !== null && value !== undefined) {
          if (field === 'pincode') {
            value = transformPincode(value);
          } else if (typeof value === 'string') {
            value = value.trim();
          }

          (geo as any)[field] = value;
        }
      }

      // Validate required fields
      if (!geo.zone || !geo.region || !geo.tradeTty || !geo.pincode) {
        errors++;
        continue;
      }

      geoData.push(geo);
    } catch (err) {
      errors++;
    }
  }

  try {
    const insertedGeo = await storage.createGeoMasterBatch(geoData);
    return {
      success: true,
      message: `Successfully imported ${insertedGeo.length} geo master records`,
      inserted: insertedGeo.length,
      updated: 0,
      duplicates: 0,
      errors
    };
  } catch (err) {
    return {
      success: false,
      message: 'Failed to import geo master data',
      inserted: 0,
      updated: 0,
      duplicates: 0,
      errors: geoData.length
    };
  }
}

async function processSkuMaster(
  rows: any[], 
  mapping: Record<string, string>, 
  storage: IStorage
): Promise<ImportResult> {
  const skuData: InsertSkuMaster[] = [];
  let errors = 0;

  for (const row of rows) {
    try {
      const sku: InsertSkuMaster = {
        skuCode: '',
        productGroup: '',
        category: '',
        subCategory: '',
        productName: '',
        subBrand: '',
        packVolume: null,
        isActive: true,
        effectiveFrom: new Date(),
        effectiveTo: null
      };

      // Apply mapping
      for (const [column, field] of Object.entries(mapping)) {
        let value = row[column];
        
        if (value !== null && value !== undefined) {
          if (field === 'sku_code') {
            value = transformSku(value);
          } else if (typeof value === 'string') {
            value = value.trim();
          }

          (sku as any)[field] = value;
        }
      }

      // Validate required fields
      if (!sku.skuCode || !sku.productGroup || !sku.category || !sku.productName) {
        errors++;
        continue;
      }

      skuData.push(sku);
    } catch (err) {
      errors++;
    }
  }

  try {
    const insertedSku = await storage.createSkuMasterBatch(skuData);
    return {
      success: true,
      message: `Successfully imported ${insertedSku.length} SKU master records`,
      inserted: insertedSku.length,
      updated: 0,
      duplicates: 0,
      errors
    };
  } catch (err) {
    return {
      success: false,
      message: 'Failed to import SKU master data',
      inserted: 0,
      updated: 0,
      duplicates: 0,
      errors: skuData.length
    };
  }
}

// Utility functions
function transformPincode(value: any): string {
  if (!value) return '';
  const str = String(value).replace(/\D/g, '');
  return str.padStart(6, '0').slice(0, 6);
}

function transformSku(value: any): string {
  if (!value) return '';
  const str = String(value).replace(/\D/g, '');
  return str.padStart(12, '0').slice(0, 12);
}

function generateRowHash(event: InsertEvent): string {
  const crypto = require('crypto');
  const hashInput = `${event.userId}:${event.eventName}:${event.eventTs}:${event.skuCode || ''}:${event.pincode || ''}`;
  return crypto.createHash('sha256').update(hashInput).digest('hex');
}