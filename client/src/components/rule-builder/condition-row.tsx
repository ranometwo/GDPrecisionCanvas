import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { GripVertical, X, Plus } from "lucide-react";
import { FIELD_DEFINITIONS, OPERATORS } from "@/lib/rule-engine";
import type { SimpleCondition } from "@/types/rules";

interface ConditionRowProps {
  condition: SimpleCondition;
  onUpdate: (condition: SimpleCondition) => void;
  onRemove: () => void;
}

export default function ConditionRow({ condition, onUpdate, onRemove }: ConditionRowProps) {
  const [selectedValues, setSelectedValues] = useState<string[]>(condition.values || []);
  const [newValue, setNewValue] = useState("");

  const fieldDef = FIELD_DEFINITIONS[condition.field as keyof typeof FIELD_DEFINITIONS];
  const availableOperators = OPERATORS.filter(op => 
    op.types.includes(fieldDef?.type || 'any') || op.types.includes('any')
  );

  const currentOperator = OPERATORS.find(op => op.value === condition.operator);
  const requiresMultipleValues = ['IN', 'NOT_IN'].includes(condition.operator);
  const requiresTwoValues = condition.operator === 'BETWEEN';
  const requiresNoValue = ['EXISTS', 'NOT_EXISTS'].includes(condition.operator);

  const updateField = (field: string) => {
    const newFieldDef = FIELD_DEFINITIONS[field as keyof typeof FIELD_DEFINITIONS];
    const compatibleOperators = OPERATORS.filter(op => 
      op.types.includes(newFieldDef.type) || op.types.includes('any')
    );
    
    const newOperator = compatibleOperators.find(op => op.value === condition.operator) ? 
      condition.operator : compatibleOperators[0]?.value || '==';

    onUpdate({
      ...condition,
      field,
      operator: newOperator,
      value: undefined,
      values: undefined,
    });
  };

  const updateOperator = (operator: string) => {
    const updates: Partial<SimpleCondition> = { operator };
    
    if (requiresNoValue) {
      updates.value = undefined;
      updates.values = undefined;
    } else if (requiresMultipleValues) {
      updates.values = selectedValues.length > 0 ? selectedValues : [];
      updates.value = undefined;
    } else if (requiresTwoValues) {
      updates.values = condition.values?.slice(0, 2) || [0, 100];
      updates.value = undefined;
    } else {
      updates.value = condition.value ?? (fieldDef?.type === 'number' ? 0 : '');
      updates.values = undefined;
    }

    onUpdate({ ...condition, ...updates });
  };

  const updateSingleValue = (value: any) => {
    onUpdate({ ...condition, value, values: undefined });
  };

  const updateBetweenValues = (index: number, value: any) => {
    const values = condition.values || [0, 100];
    values[index] = Number(value);
    onUpdate({ ...condition, values, value: undefined });
  };

  const addMultiValue = () => {
    if (newValue.trim()) {
      const processedValue = fieldDef?.type === 'number' ? Number(newValue) : newValue.trim();
      const newValues = [...selectedValues, processedValue.toString()];
      setSelectedValues(newValues);
      onUpdate({ ...condition, values: newValues, value: undefined });
      setNewValue("");
    }
  };

  const removeMultiValue = (index: number) => {
    const newValues = selectedValues.filter((_, i) => i !== index);
    setSelectedValues(newValues);
    onUpdate({ ...condition, values: newValues, value: undefined });
  };

  const getFieldsByCategory = () => {
    const categories: Record<string, Record<string, any>> = {};
    Object.entries(FIELD_DEFINITIONS).forEach(([key, field]) => {
      if (!categories[field.category]) {
        categories[field.category] = {};
      }
      categories[field.category][key] = field;
    });
    return categories;
  };

  const fieldsByCategory = getFieldsByCategory();

  return (
    <div className="flex items-center space-x-3 p-2 bg-card border border-border rounded-md" data-testid={`condition-row-${condition.id}`}>
      <div className="drag-handle text-muted-foreground cursor-grab active:cursor-grabbing" data-testid={`condition-drag-${condition.id}`}>
        <GripVertical className="w-4 h-4" />
      </div>

      {/* Field Selector */}
      <Select value={condition.field} onValueChange={updateField}>
        <SelectTrigger className="w-40" data-testid={`field-select-${condition.id}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(fieldsByCategory).map(([category, fields]) => (
            <div key={category}>
              <div className="px-2 py-1 text-xs font-medium text-muted-foreground border-b">
                {category}
              </div>
              {Object.entries(fields).map(([key, field]) => (
                <SelectItem key={key} value={key}>
                  {field.name}
                </SelectItem>
              ))}
            </div>
          ))}
        </SelectContent>
      </Select>

      {/* Operator Selector */}
      <Select value={condition.operator} onValueChange={updateOperator}>
        <SelectTrigger className="w-32" data-testid={`operator-select-${condition.id}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {availableOperators.map(op => (
            <SelectItem key={op.value} value={op.value}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Value Editor */}
      <div className="flex items-center space-x-1 min-w-[200px]" data-testid={`value-editor-${condition.id}`}>
        {requiresNoValue ? (
          <span className="text-sm text-muted-foreground">No value required</span>
        ) : requiresTwoValues ? (
          <>
            <Input
              type="number"
              value={condition.values?.[0] || 0}
              onChange={(e) => updateBetweenValues(0, e.target.value)}
              className="w-20"
              placeholder="Min"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="number"
              value={condition.values?.[1] || 100}
              onChange={(e) => updateBetweenValues(1, e.target.value)}
              className="w-20"
              placeholder="Max"
            />
          </>
        ) : requiresMultipleValues ? (
          <div className="flex flex-wrap items-center gap-1">
            {selectedValues.map((value, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {value}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto w-auto p-0 ml-1"
                  onClick={() => removeMultiValue(index)}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            ))}
            <div className="flex items-center space-x-1">
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Add value"
                className="w-24 h-6 text-xs"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addMultiValue();
                  }
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={addMultiValue}
                disabled={!newValue.trim()}
                className="h-6 w-6 p-0"
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
          </div>
        ) : fieldDef?.type === 'boolean' ? (
          <Select value={condition.value?.toString()} onValueChange={(v) => updateSingleValue(v === 'true')}>
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">true</SelectItem>
              <SelectItem value="false">false</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <div className="flex items-center space-x-1">
            <Input
              type={fieldDef?.type === 'number' ? 'number' : 'text'}
              value={condition.value || ''}
              onChange={(e) => updateSingleValue(
                fieldDef?.type === 'number' ? Number(e.target.value) : e.target.value
              )}
              className="w-24"
              placeholder="Value"
            />
            {fieldDef && 'currency' in fieldDef && fieldDef.currency && (
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700">
                INR
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Remove Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onRemove}
        className="text-destructive hover:text-destructive"
        data-testid={`remove-condition-${condition.id}`}
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
