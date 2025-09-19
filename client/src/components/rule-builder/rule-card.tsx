import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { GripVertical, Copy, Trash2, Check, X } from "lucide-react";
import ConditionGroup from "./condition-group";
import EffectsEditor from "./effects-editor";
import type { Rule } from "@/types/rules";

interface RuleCardProps {
  rule: Rule;
  campaignId: string;
}

export default function RuleCard({ rule, campaignId }: RuleCardProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(rule.name);

  const updateRuleMutation = useMutation({
    mutationFn: async (updates: Partial<Rule>) => {
      const response = await fetch(`/api/rules/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "rules"] });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update rule",
        variant: "destructive",
      });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/rules/${rule.id}`, {
        method: "DELETE",
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "rules"] });
      toast({
        title: "Rule Deleted",
        description: "Rule has been successfully deleted",
      });
    },
  });

  const handleNameSave = () => {
    if (editedName.trim() && editedName !== rule.name) {
      updateRuleMutation.mutate({ name: editedName.trim() });
    } else {
      setIsEditing(false);
      setEditedName(rule.name);
    }
  };

  const handleConditionsUpdate = (conditions: any) => {
    updateRuleMutation.mutate({ conditions });
  };

  const handleEffectsUpdate = (effects: any) => {
    updateRuleMutation.mutate({ effects });
  };

  const handleElseEffectsUpdate = (elseEffects: any) => {
    updateRuleMutation.mutate({ elseEffects });
  };

  const isValid = rule.conditions && 
    Array.isArray(rule.conditions.children) && 
    rule.conditions.children.length > 0;

  return (
    <Card className="shadow-sm" data-testid={`rule-card-${rule.id}`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="drag-handle text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing" data-testid={`rule-drag-handle-${rule.id}`}>
            <GripVertical className="w-4 h-4" />
          </div>
          
          {isEditing ? (
            <div className="flex items-center space-x-2">
              <Input
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="h-8"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleNameSave();
                  if (e.key === 'Escape') {
                    setIsEditing(false);
                    setEditedName(rule.name);
                  }
                }}
                autoFocus
                data-testid={`rule-name-input-${rule.id}`}
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={handleNameSave}
                disabled={updateRuleMutation.isPending}
                data-testid={`rule-save-name-${rule.id}`}
              >
                <Check className="w-3 h-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIsEditing(false);
                  setEditedName(rule.name);
                }}
                data-testid={`rule-cancel-name-${rule.id}`}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ) : (
            <h3 
              className="font-medium text-foreground cursor-pointer hover:text-primary"
              onClick={() => setIsEditing(true)}
              data-testid={`rule-name-${rule.id}`}
            >
              {rule.name}
            </h3>
          )}
          
          <Badge variant={isValid ? "default" : "destructive"} data-testid={`rule-status-${rule.id}`}>
            {isValid ? (
              <>
                <Check className="w-3 h-3 mr-1" />
                Valid
              </>
            ) : (
              <>
                <X className="w-3 h-3 mr-1" />
                Invalid
              </>
            )}
          </Badge>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            data-testid={`rule-copy-${rule.id}`}
          >
            <Copy className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => deleteRuleMutation.mutate()}
            disabled={deleteRuleMutation.isPending}
            className="text-destructive hover:text-destructive"
            data-testid={`rule-delete-${rule.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <CardContent className="p-4 space-y-6">
        {/* Conditions Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-foreground" data-testid={`rule-conditions-title-${rule.id}`}>
              Conditions
            </h4>
            <span className="text-xs text-muted-foreground">
              All conditions must be true
            </span>
          </div>
          
          <ConditionGroup
            group={rule.conditions || { id: 'root', type: 'group', operator: 'ALL', children: [] }}
            onUpdate={handleConditionsUpdate}
            data-testid={`rule-conditions-${rule.id}`}
          />
        </div>

        {/* Effects Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-foreground" data-testid={`rule-effects-title-${rule.id}`}>
              Effects
            </h4>
            <span className="text-xs text-green-600">
              Runs when conditions are TRUE
            </span>
          </div>
          
          <EffectsEditor
            effects={rule.effects || []}
            onUpdate={handleEffectsUpdate}
            data-testid={`rule-effects-${rule.id}`}
          />
        </div>

        {/* Else Effects Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-foreground" data-testid={`rule-else-effects-title-${rule.id}`}>
              Else Effects
            </h4>
            <span className="text-xs text-red-600">
              Runs when conditions are FALSE
            </span>
          </div>
          
          <EffectsEditor
            effects={rule.elseEffects || []}
            onUpdate={handleElseEffectsUpdate}
            isElseEffects
            data-testid={`rule-else-effects-${rule.id}`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
