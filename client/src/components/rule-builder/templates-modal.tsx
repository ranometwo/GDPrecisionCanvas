import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import type { Template } from "@/types/rules";

interface TemplatesModalProps {
  campaignId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function TemplatesModal({ campaignId, open, onOpenChange }: TemplatesModalProps) {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  const { data: templates = [], isLoading } = useQuery<Template[]>({
    queryKey: ["/api/templates"],
    enabled: open,
  });

  const applyTemplateMutation = useMutation({
    mutationFn: async (template: Template) => {
      const response = await fetch(`/api/campaigns/${campaignId}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...template.rule,
          name: template.rule.name || template.name,
          orderIndex: 0,
          isActive: true,
        }),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "rules"] });
      toast({
        title: "Template Applied",
        description: "Rule has been created from template successfully",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Template Failed",
        description: "Failed to apply template",
        variant: "destructive",
      });
    },
  });

  const getIconClass = (iconString: string) => {
    // Convert Font Awesome classes to appropriate styling
    const iconMap: Record<string, string> = {
      'fas fa-birthday-cake': '🎂',
      'fas fa-gift': '🎁',
      'fas fa-crown': '👑',
      'fas fa-trending-up': '📈',
    };
    return iconMap[iconString] || '⭐';
  };

  const renderTemplateConditions = (conditions: any) => {
    if (!conditions) return 'No conditions';
    
    const renderCondition = (condition: any): string => {
      if (condition.type === 'group') {
        const childrenDesc = condition.children?.map(renderCondition).join(` ${condition.operator} `) || '';
        return condition.operator === 'NOT' ? `NOT (${childrenDesc})` : `(${childrenDesc})`;
      }
      
      if (condition.values) {
        return `${condition.field} ${condition.operator} [${condition.values.join(', ')}]`;
      }
      
      return `${condition.field} ${condition.operator} ${condition.value}`;
    };

    return renderCondition(conditions);
  };

  const renderTemplateEffects = (effects: any[]) => {
    if (!effects || effects.length === 0) return 'No effects';
    
    return effects.map(effect => {
      switch (effect.type) {
        case 'award_points':
          return `Award points: ${effect.config?.formula || 'formula'}`;
        case 'create_coupon':
          return `Create coupon: ${effect.config?.value || 'discount'}`;
        case 'update_tier':
          return `Update tier to: ${effect.config?.newTier || 'tier'}`;
        case 'send_email':
          return `Send email: ${effect.config?.template || 'template'}`;
        case 'add_to_segment':
          return `Add to segment: ${effect.config?.segmentName || 'segment'}`;
        default:
          return effect.type;
      }
    }).join(', ');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-hidden" data-testid="templates-modal">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle data-testid="templates-title">Rule Templates</DialogTitle>
              <DialogDescription>
                Get started quickly with pre-built rule templates
              </DialogDescription>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onOpenChange(false)}
              data-testid="close-templates-modal"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="overflow-y-auto py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4" data-testid="templates-grid">
              {templates.map((template) => (
                <Card 
                  key={template.id} 
                  className="cursor-pointer hover:border-primary transition-colors"
                  onClick={() => setSelectedTemplate(template)}
                  data-testid={`template-card-${template.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-2xl" data-testid={`template-icon-${template.id}`}>
                            {getIconClass(template.icon)}
                          </span>
                          <h3 className="font-medium text-foreground" data-testid={`template-name-${template.id}`}>
                            {template.name}
                          </h3>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3" data-testid={`template-description-${template.id}`}>
                          {template.description}
                        </p>
                        <Badge variant="outline" className="text-xs" data-testid={`template-category-${template.id}`}>
                          {template.category}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3 text-xs">
                      {/* Conditions Preview */}
                      <div>
                        <div className="text-muted-foreground font-medium mb-1">Conditions:</div>
                        <div className="bg-muted rounded p-2 font-mono text-xs break-words" data-testid={`template-conditions-${template.id}`}>
                          {renderTemplateConditions(template.rule.conditions)}
                        </div>
                      </div>

                      {/* Effects Preview */}
                      {template.rule.effects && template.rule.effects.length > 0 && (
                        <div>
                          <div className="text-muted-foreground font-medium mb-1">Effects:</div>
                          <div className="bg-green-50 rounded p-2 text-green-800 text-xs" data-testid={`template-effects-${template.id}`}>
                            {renderTemplateEffects(template.rule.effects)}
                          </div>
                        </div>
                      )}

                      {/* Else Effects Preview */}
                      {template.rule.elseEffects && template.rule.elseEffects.length > 0 && (
                        <div>
                          <div className="text-muted-foreground font-medium mb-1">Else Effects:</div>
                          <div className="bg-orange-50 rounded p-2 text-orange-800 text-xs" data-testid={`template-else-effects-${template.id}`}>
                            {renderTemplateEffects(template.rule.elseEffects)}
                          </div>
                        </div>
                      )}
                    </div>

                    <Button
                      className="w-full mt-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        applyTemplateMutation.mutate(template);
                      }}
                      disabled={applyTemplateMutation.isPending}
                      data-testid={`apply-template-${template.id}`}
                    >
                      {applyTemplateMutation.isPending ? 'Applying...' : 'Use Template'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!isLoading && templates.length === 0 && (
            <div className="text-center py-8 text-muted-foreground" data-testid="no-templates">
              <p>No templates available</p>
            </div>
          )}
        </div>

        {/* Template Details Modal */}
        {selectedTemplate && (
          <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
            <DialogContent className="max-w-2xl" data-testid="template-details-modal">
              <DialogHeader>
                <DialogTitle data-testid="template-details-title">
                  {selectedTemplate.name} - Details
                </DialogTitle>
                <DialogDescription>
                  Review the template configuration before applying
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Conditions Structure</h4>
                  <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
                    {JSON.stringify(selectedTemplate.rule.conditions, null, 2)}
                  </pre>
                </div>

                {selectedTemplate.rule.effects && selectedTemplate.rule.effects.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Effects Configuration</h4>
                    <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
                      {JSON.stringify(selectedTemplate.rule.effects, null, 2)}
                    </pre>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedTemplate(null)}
                  data-testid="close-template-details"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    applyTemplateMutation.mutate(selectedTemplate);
                    setSelectedTemplate(null);
                  }}
                  disabled={applyTemplateMutation.isPending}
                  data-testid="apply-template-from-details"
                >
                  {applyTemplateMutation.isPending ? 'Applying...' : 'Apply Template'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
}
