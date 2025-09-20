import csv from 'csv-parser';
import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

interface ParseResult {
  headers: string[];
  sampleRows: any[];
  totalRows: number;
  detectedTypes: Record<string, string>;
  suggestedMapping: Record<string, string>;
}

interface ValidationResult {
  valid: boolean;
  totalRows: number;
  validRows: number;
  errors: Array<{ row: number; field: string; message: string; value: any }>;
  preview: any[];
}

// Field mappings for different data types
const FIELD_MAPPINGS = {
  users: {
    user_id: ['user_id', 'userid', 'id', 'user'],
    name: ['name', 'username', 'user_name', 'full_name'],
    phone: ['phone', 'mobile', 'phone_number', 'contact'],
    email: ['email', 'email_address', 'mail'],
    tier: ['tier', 'level', 'category', 'grade'],
    dealer_code: ['dealer_code', 'dealer', 'dealercode', 'agent'],
    city: ['city', 'location'],
    language: ['language', 'lang', 'locale'],
    kyc_status: ['kyc_status', 'kyc', 'verification'],
    device_id: ['device_id', 'deviceid', 'device'],
    zone: ['zone', 'region_zone'],
    region: ['region', 'state', 'province'],
    trade_tty: ['trade_tty', 'tradетty', 'territory'],
    pincode: ['pincode', 'postal_code', 'zip', 'postcode']
  },
  events: {
    event_name: ['event_name', 'event', 'action', 'activity'],
    event_ts: ['event_ts', 'timestamp', 'date', 'datetime', 'time'],
    user_id: ['user_id', 'userid', 'user'],
    zone: ['zone', 'region_zone'],
    region: ['region', 'state', 'province'],
    trade_tty: ['trade_tty', 'territory'],
    pincode: ['pincode', 'postal_code', 'zip'],
    product_group: ['product_group', 'group', 'category'],
    category: ['category', 'type'],
    sub_category: ['sub_category', 'subcategory', 'subtype'],
    product_name: ['product_name', 'product', 'item'],
    sub_brand: ['sub_brand', 'subbrand', 'brand'],
    sku_code: ['sku_code', 'sku', 'product_code', 'item_code'],
    pack_volume: ['pack_volume', 'volume', 'size', 'quantity']
  },
  geo_master: {
    zone: ['zone', 'region_zone'],
    region: ['region', 'state', 'province'],
    trade_tty: ['trade_tty', 'territory'],
    pincode: ['pincode', 'postal_code', 'zip']
  },
  sku_master: {
    sku_code: ['sku_code', 'sku', 'product_code'],
    product_group: ['product_group', 'group'],
    category: ['category', 'type'],
    sub_category: ['sub_category', 'subcategory'],
    product_name: ['product_name', 'product'],
    sub_brand: ['sub_brand', 'brand'],
    pack_volume: ['pack_volume', 'volume', 'size']
  }
};

// Data transformation helpers
const TRANSFORMERS = {
  trim: (value: any) => typeof value === 'string' ? value.trim() : value,
  lowercase: (value: any) => typeof value === 'string' ? value.toLowerCase() : value,
  uppercase: (value: any) => typeof value === 'string' ? value.toUpperCase() : value,
  pincode: (value: any) => {
    if (!value) return null;
    const str = String(value).replace(/\D/g, '');
    return str.padStart(6, '0').slice(0, 6);
  },
  sku: (value: any) => {
    if (!value) return null;
    const str = String(value).replace(/\D/g, '');
    return str.padStart(12, '0').slice(0, 12);
  },
  date: (value: any) => {
    if (!value) return null;
    try {
      return new Date(value).toISOString();
    } catch {
      return null;
    }
  }
};

export async function parseFileHeaders(filePath: string, type: string): Promise<ParseResult> {
  const ext = path.extname(filePath).toLowerCase();
  let headers: string[] = [];
  let sampleRows: any[] = [];
  let totalRows = 0;

  if (ext === '.csv') {
    // Parse CSV file
    const results: any[] = [];
    await new Promise<void>((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('headers', (headerList) => {
          headers = headerList;
        })
        .on('data', (data) => {
          results.push(data);
          if (results.length <= 200) { // Keep first 200 rows for preview
            sampleRows.push(data);
          }
        })
        .on('end', () => {
          totalRows = results.length;
          resolve();
        })
        .on('error', reject);
    });
  } else if (ext === '.xlsx' || ext === '.xls') {
    // Parse Excel file
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (data.length > 0) {
      headers = (data[0] as any[]).map(h => String(h));
      sampleRows = data.slice(1, 201).map(row => {
        const obj: any = {};
        headers.forEach((header, index) => {
          obj[header] = (row as any[])[index];
        });
        return obj;
      });
      totalRows = data.length - 1; // Subtract header row
    }
  } else {
    throw new Error('Unsupported file format');
  }

  // Detect data types
  const detectedTypes: Record<string, string> = {};
  headers.forEach(header => {
    const values = sampleRows.map(row => row[header]).filter(v => v != null);
    if (values.length === 0) {
      detectedTypes[header] = 'text';
      return;
    }

    // Check if all values are numbers
    if (values.every(v => !isNaN(Number(v)))) {
      detectedTypes[header] = 'number';
    }
    // Check if all values are dates
    else if (values.every(v => !isNaN(Date.parse(v)))) {
      detectedTypes[header] = 'date';
    }
    // Default to text
    else {
      detectedTypes[header] = 'text';
    }
  });

  // Suggest mapping based on header names
  const suggestedMapping: Record<string, string> = {};
  const fieldMap = FIELD_MAPPINGS[type as keyof typeof FIELD_MAPPINGS] || {};
  
  headers.forEach(header => {
    const cleanHeader = header.toLowerCase().replace(/[^a-z0-9_]/g, '');
    for (const [field, patterns] of Object.entries(fieldMap)) {
      if (patterns.some(pattern => cleanHeader.includes(pattern.toLowerCase()))) {
        suggestedMapping[header] = field;
        break;
      }
    }
  });

  return {
    headers,
    sampleRows: sampleRows.slice(0, 10), // Return only first 10 for preview
    totalRows,
    detectedTypes,
    suggestedMapping
  };
}

export async function validateMappedData(
  filePath: string, 
  type: string, 
  mapping: Record<string, string>
): Promise<ValidationResult> {
  const ext = path.extname(filePath).toLowerCase();
  let allRows: any[] = [];
  
  // Read all data
  if (ext === '.csv') {
    await new Promise<void>((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => allRows.push(data))
        .on('end', resolve)
        .on('error', reject);
    });
  } else if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    allRows = data as any[];
  }

  const errors: Array<{ row: number; field: string; message: string; value: any }> = [];
  const preview: any[] = [];
  let validRows = 0;

  // Validation rules by type
  const validators = getValidators(type);

  for (let i = 0; i < allRows.length; i++) {
    const row = allRows[i];
    const mappedRow: any = {};
    let rowValid = true;

    // Apply mapping and transformations
    for (const [column, field] of Object.entries(mapping)) {
      let value = row[column];
      
      // Apply transformations based on field type
      if (field === 'pincode' && value) {
        value = TRANSFORMERS.pincode(value);
      } else if (field === 'sku_code' && value) {
        value = TRANSFORMERS.sku(value);
      } else if (field.includes('_ts') || field.includes('date')) {
        value = TRANSFORMERS.date(value);
      } else if (typeof value === 'string') {
        value = TRANSFORMERS.trim(value);
      }

      mappedRow[field] = value;

      // Validate field
      const validator = validators[field];
      if (validator && !validator(value)) {
        errors.push({
          row: i + 1,
          field,
          message: getValidationMessage(field, value),
          value: row[column] // Original value
        });
        rowValid = false;
      }
    }

    if (rowValid) {
      validRows++;
    }

    // Add to preview (first 200 rows)
    if (i < 200) {
      preview.push({
        rowNumber: i + 1,
        original: row,
        mapped: mappedRow,
        valid: rowValid
      });
    }
  }

  return {
    valid: errors.length === 0,
    totalRows: allRows.length,
    validRows,
    errors: errors.slice(0, 1000), // Limit errors for performance
    preview: preview.slice(0, 10) // Return first 10 for preview
  };
}

function getValidators(type: string): Record<string, (value: any) => boolean> {
  const base = {
    user_id: (v: any) => v != null && String(v).trim().length > 0,
    event_name: (v: any) => v != null && String(v).trim().length > 0,
    event_ts: (v: any) => v != null && !isNaN(Date.parse(v)),
    pincode: (v: any) => !v || /^\d{6}$/.test(String(v)),
    email: (v: any) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)),
    phone: (v: any) => !v || /^\+?[\d\s-()]{10,}$/.test(String(v))
  };

  switch (type) {
    case 'users':
      return {
        ...base,
        user_id: (v: any) => v != null && String(v).trim().length > 0
      };
    case 'events':
      return {
        ...base,
        event_name: (v: any) => v != null && String(v).trim().length > 0,
        event_ts: (v: any) => v != null && !isNaN(Date.parse(v)),
        user_id: (v: any) => v != null && String(v).trim().length > 0
      };
    case 'geo_master':
      return {
        zone: (v: any) => v != null && String(v).trim().length > 0,
        region: (v: any) => v != null && String(v).trim().length > 0,
        trade_tty: (v: any) => v != null && String(v).trim().length > 0,
        pincode: (v: any) => v != null && /^\d{6}$/.test(String(v))
      };
    case 'sku_master':
      return {
        sku_code: (v: any) => v != null && String(v).trim().length > 0,
        product_group: (v: any) => v != null && String(v).trim().length > 0,
        category: (v: any) => v != null && String(v).trim().length > 0,
        product_name: (v: any) => v != null && String(v).trim().length > 0
      };
    default:
      return base;
  }
}

function getValidationMessage(field: string, value: any): string {
  if (value == null || String(value).trim() === '') {
    return `${field} is required`;
  }

  switch (field) {
    case 'email':
      return 'Invalid email format';
    case 'phone':
      return 'Invalid phone number format';
    case 'pincode':
      return 'Pincode must be 6 digits';
    case 'event_ts':
      return 'Invalid date format';
    default:
      return `Invalid ${field} value`;
  }
}