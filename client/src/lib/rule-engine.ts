import type { Rule, ConditionGroup, SimpleCondition, ConditionTrace, SimulationResult, Campaign } from "@/types/rules";

export const FIELD_DEFINITIONS = {
  // Purchase fields
  purchase_amount: { name: 'Purchase Amount', type: 'number', category: 'Purchase', currency: true },
  purchase_date: { name: 'Purchase Date', type: 'date', category: 'Purchase' },
  product_category: { name: 'Product Category', type: 'string', category: 'Purchase' },
  items_count: { name: 'Items Count', type: 'number', category: 'Purchase' },
  
  // Customer fields
  member_tier: { name: 'Member Tier', type: 'string', category: 'Customer' },
  lifetime_value: { name: 'Lifetime Value', type: 'number', category: 'Customer', currency: true },
  account_age_days: { name: 'Account Age (Days)', type: 'number', category: 'Customer' },
  
  // Time fields
  day_of_week: { name: 'Day of Week', type: 'string', category: 'Time' },
  hour_of_day: { name: 'Hour of Day', type: 'number', category: 'Time' },
  is_holiday: { name: 'Is Holiday', type: 'boolean', category: 'Time' },
  
  // Geographic fields
  zone: { name: 'Zone', type: 'string', category: 'Geographic' },
  region: { name: 'Region (State)', type: 'string', category: 'Geographic' },
  territory: { name: 'Trade TTY (Territory)', type: 'string', category: 'Geographic' },
  pincode: { name: 'Pincode', type: 'string', category: 'Geographic' },
  
  // Product fields
  product_group: { name: 'Product Group', type: 'string', category: 'Product' },
  category: { name: 'Category', type: 'string', category: 'Product' },
  sub_category: { name: 'Sub-category', type: 'string', category: 'Product' },
  product_name: { name: 'Product Name', type: 'string', category: 'Product' },
  sub_brand: { name: 'Sub-Brand', type: 'string', category: 'Product' },
  sku_code: { name: 'SKU Code', type: 'string', category: 'Product' },
  pack_volume: { name: 'Pack Volume', type: 'string', category: 'Product' },
  
  // Special boolean fields
  first_purchase_month: { name: 'First Purchase Month', type: 'boolean', category: 'Customer' },
  birthday_month: { name: 'Birthday Month', type: 'boolean', category: 'Customer' },
};

export const OPERATORS = [
  { value: '==', label: 'Equals', types: ['number', 'string', 'boolean'] },
  { value: '!=', label: 'Not Equals', types: ['number', 'string', 'boolean'] },
  { value: '>', label: 'Greater Than', types: ['number', 'date'] },
  { value: '>=', label: 'Greater or Equal', types: ['number', 'date'] },
  { value: '<', label: 'Less Than', types: ['number', 'date'] },
  { value: '<=', label: 'Less or Equal', types: ['number', 'date'] },
  { value: 'BETWEEN', label: 'Between', types: ['number', 'date'], requiresTwoValues: true },
  { value: 'IN', label: 'In', types: ['string', 'number'] },
  { value: 'NOT_IN', label: 'Not In', types: ['string', 'number'] },
  { value: 'EXISTS', label: 'Exists', types: ['any'], requiresValue: false },
  { value: 'NOT_EXISTS', label: 'Not Exists', types: ['any'], requiresValue: false },
];

export function evaluateCondition(condition: SimpleCondition, data: Record<string, any>): { result: boolean; trace: ConditionTrace } {
  const fieldDef = FIELD_DEFINITIONS[condition.field as keyof typeof FIELD_DEFINITIONS];
  const actualValue = data[condition.field];
  
  let result = false;
  
  try {
    // Handle date comparisons
    const isDateField = fieldDef?.type === 'date';
    let processedActualValue = actualValue;
    let processedCompareValue = condition.value;
    let processedCompareValues = condition.values;

    if (isDateField) {
      processedActualValue = actualValue ? new Date(actualValue).getTime() : null;
      processedCompareValue = condition.value ? new Date(condition.value).getTime() : null;
      processedCompareValues = condition.values?.map(v => new Date(v).getTime());
    }

    switch (condition.operator) {
      case '==':
        result = processedActualValue === processedCompareValue;
        break;
      case '!=':
        result = processedActualValue !== processedCompareValue;
        break;
      case '>':
        result = processedActualValue != null && processedActualValue > processedCompareValue;
        break;
      case '>=':
        result = processedActualValue != null && processedActualValue >= processedCompareValue;
        break;
      case '<':
        result = processedActualValue != null && processedActualValue < processedCompareValue;
        break;
      case '<=':
        result = processedActualValue != null && processedActualValue <= processedCompareValue;
        break;
      case 'BETWEEN':
        if (isDateField && processedCompareValues?.length === 2) {
          result = processedActualValue != null && 
                  processedActualValue >= processedCompareValues[0] && 
                  processedActualValue <= processedCompareValues[1];
        } else {
          result = actualValue != null && condition.values?.length === 2 && 
                  actualValue >= condition.values[0] && actualValue <= condition.values[1];
        }
        break;
      case 'IN':
        result = !!(condition.values && condition.values.includes(actualValue));
        break;
      case 'NOT_IN':
        result = !!(condition.values && !condition.values.includes(actualValue));
        break;
      case 'EXISTS':
        result = actualValue != null;
        break;
      case 'NOT_EXISTS':
        result = actualValue == null;
        break;
      default:
        result = false;
    }
  } catch (error) {
    result = false;
  }

  return {
    result,
    trace: {
      id: condition.id,
      type: 'condition',
      field: condition.field,
      operator: condition.operator,
      value: condition.value || condition.values,
      actualValue,
      result,
    }
  };
}

export function evaluateConditionGroup(group: ConditionGroup, data: Record<string, any>): { result: boolean; trace: ConditionTrace } {
  const childTraces: ConditionTrace[] = [];
  let result = false;

  switch (group.operator) {
    case 'ALL':
      result = true;
      for (const child of group.children) {
        const childResult = child.type === 'group' 
          ? evaluateConditionGroup(child as ConditionGroup, data)
          : evaluateCondition(child as SimpleCondition, data);
        
        childTraces.push(childResult.trace);
        
        if (!childResult.result) {
          result = false;
          // Mark remaining as short-circuited
          break;
        }
      }
      break;

    case 'ANY':
      result = false;
      for (const child of group.children) {
        const childResult = child.type === 'group'
          ? evaluateConditionGroup(child as ConditionGroup, data)
          : evaluateCondition(child as SimpleCondition, data);
        
        childTraces.push(childResult.trace);
        
        if (childResult.result) {
          result = true;
          // Mark remaining as short-circuited
          break;
        }
      }
      break;

    case 'NOT':
      if (group.children.length === 1) {
        const child = group.children[0];
        const childResult = child.type === 'group'
          ? evaluateConditionGroup(child as ConditionGroup, data)
          : evaluateCondition(child as SimpleCondition, data);
        
        result = !childResult.result;
        childTraces.push(childResult.trace);
      }
      break;
  }

  return {
    result,
    trace: {
      id: group.id,
      type: 'group',
      result,
      children: childTraces,
    }
  };
}

export function evaluateFormula(formula: string, data: Record<string, any>): number {
  try {
    // Simple formula evaluator - replace field names with values
    let expression = formula;
    
    Object.entries(data).forEach(([field, value]) => {
      if (typeof value === 'number') {
        expression = expression.replace(new RegExp(`\\b${field}\\b`, 'g'), value.toString());
      }
    });

    // Support basic math functions
    expression = expression.replace(/min\(/g, 'Math.min(');
    expression = expression.replace(/max\(/g, 'Math.max(');
    expression = expression.replace(/floor\(/g, 'Math.floor(');
    expression = expression.replace(/ceil\(/g, 'Math.ceil(');
    expression = expression.replace(/round\(/g, 'Math.round(');

    // Evaluate the expression (in production, use a safer evaluator)
    return Function(`"use strict"; return (${expression})`)();
  } catch (error) {
    console.error('Formula evaluation error:', error);
    return 0;
  }
}

export function evaluateRules(rules: any[], testData: Record<string, any>, campaign: Campaign): SimulationResult[] {
  const results: SimulationResult[] = [];

  for (const rule of rules) {
    if (!rule.conditionsData || !rule.isActive) continue;

    const conditions = rule.conditionsData as ConditionGroup;
    const { result, trace } = evaluateConditionGroup(conditions, testData);

    const effectsToRun = result ? rule.effectsData : rule.elseEffectsData;
    const effectsProduced = effectsToRun || [];
    
    // Calculate points for effects that award points
    let computedPoints = 0;
    effectsProduced.forEach((effect: any) => {
      if (effect.type === 'award_points' && effect.config?.formula) {
        computedPoints += evaluateFormula(effect.config.formula, testData);
      }
    });

    results.push({
      ruleId: rule.id,
      ruleName: rule.name,
      result,
      trace: [trace],
      effectsProduced: result ? effectsProduced : [],
      elseEffectsProduced: !result ? effectsProduced : [],
      computedPoints,
    });
  }

  return results;
}

export function validateFormula(formula: string): { isValid: boolean; error?: string } {
  try {
    // Check for valid field names
    const fieldNames = Object.keys(FIELD_DEFINITIONS);
    const tokens = formula.match(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g) || [];
    
    for (const token of tokens) {
      if (!fieldNames.includes(token) && !['min', 'max', 'floor', 'ceil', 'round', 'Math'].includes(token)) {
        return { isValid: false, error: `Unknown field: ${token}` };
      }
    }

    // Try to evaluate with dummy data
    const dummyData: Record<string, any> = {};
    fieldNames.forEach(field => {
      const fieldDef = FIELD_DEFINITIONS[field as keyof typeof FIELD_DEFINITIONS];
      dummyData[field] = fieldDef.type === 'number' ? 100 : 'test';
    });

    evaluateFormula(formula, dummyData);
    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: (error as Error).message };
  }
}
