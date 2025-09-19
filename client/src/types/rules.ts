export interface FieldDefinition {
  name: string;
  type: 'number' | 'string' | 'boolean' | 'array';
  category: 'Purchase' | 'Customer' | 'Time';
  nullable?: boolean;
  currency?: boolean;
}

export interface OperatorDefinition {
  value: string;
  label: string;
  types: string[];
  requiresValue?: boolean;
  requiresTwoValues?: boolean;
}

export interface SimpleCondition {
  id: string;
  field: string;
  operator: string;
  value?: any;
  values?: any[];
  type?: 'condition';
}

export interface ConditionGroup {
  id: string;
  type: 'group';
  operator: 'ALL' | 'ANY' | 'NOT';
  children: (SimpleCondition | ConditionGroup)[];
}

export interface Effect {
  id: string;
  type: 'award_points' | 'create_coupon' | 'send_email' | 'update_tier' | 'add_to_segment';
  config: Record<string, any>;
}

export interface Rule {
  id: string;
  name: string;
  campaignId: string;
  orderIndex: number;
  isActive: boolean;
  conditions: ConditionGroup;
  effects: Effect[];
  elseEffects: Effect[];
  budgets?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'published';
  version: number;
  timezone: string;
  holidayCalendar: string;
  conflictPolicy: 'allow_all' | 'first_match' | 'highest_payout';
  settings?: Record<string, any>;
  budgets?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface TestCase {
  id: string;
  name: string;
  campaignId: string;
  testData: Record<string, any>;
  expectedResults?: Record<string, any>;
  createdAt: string;
}

export interface SimulationResult {
  ruleId: string;
  ruleName: string;
  result: boolean;
  trace: ConditionTrace[];
  effectsProduced: Effect[];
  elseEffectsProduced?: Effect[];
  computedPoints?: number;
}

export interface ConditionTrace {
  id: string;
  type: 'condition' | 'group';
  field?: string;
  operator?: string;
  value?: any;
  actualValue?: any;
  result: boolean;
  shortCircuited?: boolean;
  children?: ConditionTrace[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  rule: Partial<Rule>;
}
