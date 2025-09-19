import type { ConditionGroup, SimpleCondition, ConditionTrace, SimulationResult, Campaign } from "../../client/src/types/rules";

export const FIELD_DEFINITIONS = {
  // Purchase fields
  purchase_amount: { name: 'Purchase Amount', type: 'number', category: 'Purchase', currency: true },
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
  
  // Special boolean fields
  first_purchase_month: { name: 'First Purchase Month', type: 'boolean', category: 'Customer' },
  birthday_month: { name: 'Birthday Month', type: 'boolean', category: 'Customer' },
};

export function evaluateCondition(condition: SimpleCondition, data: Record<string, any>): { result: boolean; trace: ConditionTrace } {
  const actualValue = data[condition.field];
  
  let result = false;
  
  try {
    switch (condition.operator) {
      case '==':
        result = actualValue === condition.value;
        break;
      case '!=':
        result = actualValue !== condition.value;
        break;
      case '>':
        result = actualValue != null && actualValue > condition.value;
        break;
      case '>=':
        result = actualValue != null && actualValue >= condition.value;
        break;
      case '<':
        result = actualValue != null && actualValue < condition.value;
        break;
      case '<=':
        result = actualValue != null && actualValue <= condition.value;
        break;
      case 'BETWEEN':
        result = actualValue != null && condition.values && 
                actualValue >= condition.values[0] && actualValue <= condition.values[1];
        break;
      case 'IN':
        result = condition.values && condition.values.includes(actualValue);
        break;
      case 'NOT_IN':
        result = condition.values && !condition.values.includes(actualValue);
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
    let expression = formula;
    
    Object.entries(data).forEach(([field, value]) => {
      if (typeof value === 'number') {
        expression = expression.replace(new RegExp(`\\b${field}\\b`, 'g'), value.toString());
      }
    });

    expression = expression.replace(/min\(/g, 'Math.min(');
    expression = expression.replace(/max\(/g, 'Math.max(');
    expression = expression.replace(/floor\(/g, 'Math.floor(');
    expression = expression.replace(/ceil\(/g, 'Math.ceil(');
    expression = expression.replace(/round\(/g, 'Math.round(');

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

export function generateIdempotencyKey(userId: string, eventId: string, ruleId: string, effectPayload: any): string {
  const crypto = require('crypto');
  const data = `${userId}_${eventId}_${ruleId}_${JSON.stringify(effectPayload)}`;
  return crypto.createHash('sha256').update(data).digest('hex');
}
