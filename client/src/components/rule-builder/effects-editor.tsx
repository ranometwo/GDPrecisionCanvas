import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, X, Star, Ticket, Mail, TrendingUp, Users, Info } from "lucide-react";
import FormulaEditor from "./formula-editor";
import type { Effect } from "@/types/rules";

interface EffectsEditorProps {
  effects: Effect[];
  onUpdate: (effects: Effect[]) => void;
  isElseEffects?: boolean;
}

const EFFECT_TYPES = [
  { value: 'award_points', label: 'Award Points', icon: Star, color: 'text-yellow-500' },
  { value: 'create_coupon', label: 'Create Coupon', icon: Ticket, color: 'text-blue-500' },
  { value: 'send_email', label: 'Send Email', icon: Mail, color: 'text-green-500' },
  { value: 'update_tier', label: 'Update Tier', icon: TrendingUp, color: 'text-purple-500' },
  { value: 'add_to_segment', label: 'Add to Segment', icon: Users, color: 'text-indigo-500' },
];

export default function EffectsEditor({ effects, onUpdate, isElseEffects = false }: EffectsEditorProps) {
  const [showAddMenu, setShowAddMenu] = useState(false);

  const addEffect = (type: string) => {
    const newEffect: Effect = {
      id: `effect_${Date.now()}`,
      type: type as Effect['type'],
      config: getDefaultConfig(type),
    };

    onUpdate([...effects, newEffect]);
    setShowAddMenu(false);
  };

  const updateEffect = (index: number, updates: Partial<Effect>) => {
    const updatedEffects = [...effects];
    updatedEffects[index] = { ...updatedEffects[index], ...updates };
    onUpdate(updatedEffects);
  };

  const removeEffect = (index: number) => {
    const updatedEffects = effects.filter((_, i) => i !== index);
    onUpdate(updatedEffects);
  };

  const getDefaultConfig = (type: string): Record<string, any> => {
    switch (type) {
      case 'award_points':
        return { formula: 'purchase_amount * 1' };
      case 'create_coupon':
        return {
          value: '10% off',
          codeType: 'single-use',
          validityDays: 30,
          stackability: 'stackable',
          channels: ['web', 'app', 'pos'],
          name: '',
          description: '',
        };
      case 'send_email':
        return {
          template: 'welcome',
          subject: '',
          personalizeWith: [],
        };
      case 'update_tier':
        return {
          newTier: 'Gold',
        };
      case 'add_to_segment':
        return {
          segmentId: '',
          segmentName: '',
        };
      default:
        return {};
    }
  };

  const renderEffectConfig = (effect: Effect, index: number) => {
    const effectType = EFFECT_TYPES.find(t => t.type === effect.type);
    const Icon = effectType?.icon || Star;

    switch (effect.type) {
      case 'award_points':
        return (
          <Card key={effect.id} className={`${isElseEffects ? 'bg-orange-50' : 'bg-green-50'}`}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon className={effectType?.color || 'text-gray-500'} size={16} />
                  <span className="text-sm font-medium">Award Points</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeEffect(index)}
                  className="text-destructive hover:text-destructive"
                  data-testid={`remove-effect-${effect.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Formula</Label>
                <FormulaEditor
                  value={effect.config.formula || ''}
                  onChange={(formula) => updateEffect(index, { 
                    config: { ...effect.config, formula } 
                  })}
                  data-testid={`formula-editor-${effect.id}`}
                />
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <Info className="w-3 h-3" />
                  <span>Available fields: purchase_amount, items_count, lifetime_value</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'create_coupon':
        return (
          <Card key={effect.id} className={`${isElseEffects ? 'bg-orange-50' : 'bg-blue-50'}`}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon className={effectType?.color || 'text-gray-500'} size={16} />
                  <span className="text-sm font-medium">Create Coupon</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeEffect(index)}
                  className="text-destructive hover:text-destructive"
                  data-testid={`remove-effect-${effect.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Value</Label>
                  <Input
                    value={effect.config.value || ''}
                    onChange={(e) => updateEffect(index, {
                      config: { ...effect.config, value: e.target.value }
                    })}
                    placeholder="25% off or ₹100"
                    className="text-sm"
                    data-testid={`coupon-value-${effect.id}`}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Code Type</Label>
                  <Select
                    value={effect.config.codeType || 'single-use'}
                    onValueChange={(value) => updateEffect(index, {
                      config: { ...effect.config, codeType: value }
                    })}
                  >
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single-use">Single-use</SelectItem>
                      <SelectItem value="multi-use">Multi-use</SelectItem>
                      <SelectItem value="public">Public</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Validity (days)</Label>
                  <Input
                    type="number"
                    value={effect.config.validityDays || 30}
                    onChange={(e) => updateEffect(index, {
                      config: { ...effect.config, validityDays: Number(e.target.value) }
                    })}
                    className="text-sm"
                    data-testid={`coupon-validity-${effect.id}`}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Stackability</Label>
                  <Select
                    value={effect.config.stackability || 'stackable'}
                    onValueChange={(value) => updateEffect(index, {
                      config: { ...effect.config, stackability: value }
                    })}
                  >
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stackable">Stackable</SelectItem>
                      <SelectItem value="exclusive">Exclusive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'update_tier':
        return (
          <Card key={effect.id} className={`${isElseEffects ? 'bg-orange-50' : 'bg-purple-50'}`}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon className={effectType?.color || 'text-gray-500'} size={16} />
                  <span className="text-sm font-medium">Update Tier</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeEffect(index)}
                  className="text-destructive hover:text-destructive"
                  data-testid={`remove-effect-${effect.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div>
                <Label className="text-xs text-muted-foreground">New Tier</Label>
                <Select
                  value={effect.config.newTier || 'Gold'}
                  onValueChange={(value) => updateEffect(index, {
                    config: { ...effect.config, newTier: value }
                  })}
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bronze">Bronze</SelectItem>
                    <SelectItem value="Silver">Silver</SelectItem>
                    <SelectItem value="Gold">Gold</SelectItem>
                    <SelectItem value="Platinum">Platinum</SelectItem>
                    <SelectItem value="Diamond">Diamond</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return (
          <Card key={effect.id} className={`${isElseEffects ? 'bg-orange-50' : 'bg-gray-50'}`}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Icon className={effectType?.color || 'text-gray-500'} size={16} />
                  <span className="text-sm font-medium">{effectType?.label || 'Unknown Effect'}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeEffect(index)}
                  className="text-destructive hover:text-destructive"
                  data-testid={`remove-effect-${effect.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="space-y-3" data-testid={`effects-editor-${isElseEffects ? 'else' : 'main'}`}>
      {effects.map((effect, index) => renderEffectConfig(effect, index))}

      {/* Add Effect Button */}
      {showAddMenu ? (
        <Card className="border-2 border-dashed border-primary/50">
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">Choose Effect Type:</div>
            <div className="grid grid-cols-1 gap-2">
              {EFFECT_TYPES.map((type) => {
                const Icon = type.icon;
                return (
                  <Button
                    key={type.value}
                    variant="ghost"
                    className="justify-start h-auto p-2"
                    onClick={() => addEffect(type.value)}
                    data-testid={`add-effect-${type.value}`}
                  >
                    <Icon className={`w-4 h-4 mr-2 ${type.color}`} />
                    <span className="text-sm">{type.label}</span>
                  </Button>
                );
              })}
            </div>
            <div className="flex justify-end mt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddMenu(false)}
                data-testid="cancel-add-effect"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button
          variant="outline"
          className="w-full border-2 border-dashed border-border rounded-lg p-3 h-auto hover:border-primary transition-colors"
          onClick={() => setShowAddMenu(true)}
          data-testid="button-add-effect"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Effect
        </Button>
      )}
    </div>
  );
}
