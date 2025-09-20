import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ChevronDown, X } from "lucide-react";
import ConditionRow from "./condition-row";
import FiltersPanel from "./filters-panel";
import type { ConditionGroup as ConditionGroupType, SimpleCondition } from "@/types/rules";

interface ConditionGroupProps {
  group: ConditionGroupType;
  onUpdate: (group: ConditionGroupType) => void;
  onRemove?: () => void;
  level?: number;
}

export default function ConditionGroup({ group, onUpdate, onRemove, level = 0 }: ConditionGroupProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const operatorColors = {
    ALL: 'bg-green-100 text-green-800 border-green-200',
    ANY: 'bg-amber-100 text-amber-800 border-amber-200',
    NOT: 'bg-red-100 text-red-800 border-red-200',
  };

  const operatorDescriptions = {
    ALL: 'Every condition must be true',
    ANY: 'At least one condition must be true',
    NOT: 'Logical negation (single child only)',
  };

  const addCondition = () => {
    const newCondition: SimpleCondition = {
      id: `condition_${Date.now()}`,
      field: 'purchase_amount',
      operator: '>=',
      value: 0,
    };

    const updatedGroup = {
      ...group,
      children: [...group.children, newCondition],
    };
    onUpdate(updatedGroup);
  };

  const addGroup = () => {
    const newGroup: ConditionGroupType = {
      id: `group_${Date.now()}`,
      type: 'group',
      operator: 'ALL',
      children: [],
    };

    const updatedGroup = {
      ...group,
      children: [...group.children, newGroup],
    };
    onUpdate(updatedGroup);
  };

  const updateChild = (index: number, child: SimpleCondition | ConditionGroupType) => {
    const updatedChildren = [...group.children];
    updatedChildren[index] = child;
    
    const updatedGroup = {
      ...group,
      children: updatedChildren,
    };
    onUpdate(updatedGroup);
  };

  const removeChild = (index: number) => {
    const updatedChildren = group.children.filter((_, i) => i !== index);
    const updatedGroup = {
      ...group,
      children: updatedChildren,
    };
    onUpdate(updatedGroup);
  };

  const updateOperator = (operator: 'ALL' | 'ANY' | 'NOT') => {
    let updatedGroup = { ...group, operator };
    
    // If changing to NOT, ensure only one child
    if (operator === 'NOT' && group.children.length > 1) {
      updatedGroup.children = group.children.slice(0, 1);
    }
    
    onUpdate(updatedGroup);
  };

  const borderStyle = level > 0 ? `border-l-2 ml-3 pl-4 ${
    group.operator === 'ALL' ? 'border-green-300' :
    group.operator === 'ANY' ? 'border-amber-300' :
    'border-red-300'
  }` : '';

  return (
    <div className={`space-y-3 ${borderStyle}`} data-testid={`condition-group-${group.id}`}>
      {/* Group Header */}
      <div className="border border-border rounded-lg p-3 bg-accent/30">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Select value={group.operator} onValueChange={updateOperator}>
              <SelectTrigger className={`w-auto h-auto px-2 py-1 text-xs font-medium border ${operatorColors[group.operator]}`}>
                <SelectValue />
                <ChevronDown className="w-3 h-3 ml-1" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">ALL</SelectItem>
                <SelectItem value="ANY">ANY</SelectItem>
                <SelectItem value="NOT">NOT</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground" data-testid={`operator-description-${group.id}`}>
              {operatorDescriptions[group.operator]}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <FiltersPanel
              onAddCondition={(condition) => {
                const updatedGroup = {
                  ...group,
                  children: [...group.children, condition],
                };
                onUpdate(updatedGroup);
              }}
              onAddGroup={(newGroup) => {
                const updatedGroup = {
                  ...group,
                  children: [...group.children, newGroup],
                };
                onUpdate(updatedGroup);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={addCondition}
              disabled={group.operator === 'NOT' && group.children.length >= 1}
              className="text-xs"
              data-testid={`add-condition-${group.id}`}
            >
              <Plus className="w-3 h-3 mr-1" />
              Add Condition
            </Button>
            {level < 3 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={addGroup}
                disabled={group.operator === 'NOT' && group.children.length >= 1}
                className="text-xs"
                data-testid={`add-group-${group.id}`}
              >
                <Plus className="w-3 h-3 mr-1" />
                Add Group
              </Button>
            )}
            {level > 0 && onRemove && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRemove}
                className="text-xs text-destructive hover:text-destructive"
                data-testid={`remove-group-${group.id}`}
              >
                <X className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Children */}
        {isExpanded && (
          <div className="space-y-2" data-testid={`group-children-${group.id}`}>
            {group.children.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm border-2 border-dashed border-border rounded-md">
                <p>No conditions added yet</p>
                <p className="text-xs">Click "Add Condition" to get started</p>
              </div>
            ) : (
              group.children.map((child, index) => (
                <div key={child.id} className="relative">
                  {child.type === 'group' ? (
                    <ConditionGroup
                      group={child as ConditionGroupType}
                      onUpdate={(updatedChild) => updateChild(index, updatedChild)}
                      onRemove={() => removeChild(index)}
                      level={level + 1}
                    />
                  ) : (
                    <ConditionRow
                      condition={child as SimpleCondition}
                      onUpdate={(updatedChild) => updateChild(index, updatedChild)}
                      onRemove={() => removeChild(index)}
                    />
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
