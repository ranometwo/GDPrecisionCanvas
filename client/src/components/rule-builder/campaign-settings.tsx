import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Info } from "lucide-react";
import type { Campaign } from "@/types/rules";

interface CampaignSettingsProps {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CampaignSettings({ campaign, open, onOpenChange }: CampaignSettingsProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    conflictPolicy: campaign.conflictPolicy || 'allow_all',
    timezone: campaign.timezone || 'Asia/Kolkata',
    holidayCalendar: campaign.holidayCalendar || 'India',
    budgets: campaign.budgets || {},
  });

  const updateCampaignMutation = useMutation({
    mutationFn: async (updates: Partial<Campaign>) => {
      const response = await fetch(`/api/campaigns/${campaign.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaign.id] });
      toast({
        title: "Settings Updated",
        description: "Campaign settings have been successfully updated",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update campaign settings",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateCampaignMutation.mutate({
      conflictPolicy: formData.conflictPolicy as Campaign['conflictPolicy'],
      timezone: formData.timezone,
      holidayCalendar: formData.holidayCalendar,
      budgets: formData.budgets,
    });
  };

  const updateBudget = (key: string, enabled: boolean, value?: number) => {
    setFormData(prev => ({
      ...prev,
      budgets: {
        ...prev.budgets,
        [key]: enabled ? { enabled: true, value: value || 0 } : { enabled: false }
      }
    }));
  };

  const conflictPolicies = [
    {
      value: 'allow_all',
      label: 'Allow all (default)',
      description: 'Apply every matching rule. All true rules\' effects will run.'
    },
    {
      value: 'first_match',
      label: 'First match',
      description: 'Stop after first true rule (rule order matters).'
    },
    {
      value: 'highest_payout',
      label: 'Highest payout wins',
      description: 'Select the effects bundle with maximum computed points.'
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="campaign-settings-modal">
        <DialogHeader>
          <DialogTitle data-testid="settings-title">Campaign Settings</DialogTitle>
          <DialogDescription>
            Configure campaign-level settings including conflict resolution, timezone, and budgeting
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Core Settings */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium text-foreground">Conflict Policy</Label>
              <Select 
                value={formData.conflictPolicy} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, conflictPolicy: value }))}
              >
                <SelectTrigger className="mt-1" data-testid="select-conflict-policy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {conflictPolicies.map(policy => (
                    <SelectItem key={policy.value} value={policy.value}>
                      {policy.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="mt-2 p-2 bg-muted rounded-md">
                <div className="flex items-start space-x-2">
                  <Info className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    {conflictPolicies.find(p => p.value === formData.conflictPolicy)?.description}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium text-foreground">Timezone</Label>
              <Select 
                value={formData.timezone} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}
              >
                <SelectTrigger className="mt-1" data-testid="select-timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">Customer timezone (auto)</SelectItem>
                  <SelectItem value="Asia/Kolkata">Asia/Kolkata</SelectItem>
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">America/New_York</SelectItem>
                  <SelectItem value="Europe/London">Europe/London</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium text-foreground">Holiday Calendar</Label>
              <Select 
                value={formData.holidayCalendar} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, holidayCalendar: value }))}
              >
                <SelectTrigger className="mt-1" data-testid="select-holiday-calendar">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="India">India (National)</SelectItem>
                  <SelectItem value="Custom">Custom</SelectItem>
                  <SelectItem value="None">None</SelectItem>
                </SelectContent>
              </Select>
              {formData.holidayCalendar === 'India' && (
                <Badge className="mt-2 bg-green-100 text-green-800" data-testid="holiday-indicator">
                  <Calendar className="w-3 h-3 mr-1" />
                  Indian Holidays
                </Badge>
              )}
            </div>
          </div>

          <Separator />

          {/* Budgeting & Throttles */}
          <div>
            <h3 className="text-lg font-medium text-foreground mb-4" data-testid="budgeting-title">
              Budgeting & Throttles
            </h3>
            
            <div className="grid grid-cols-2 gap-6">
              {/* Per User Caps */}
              <div>
                <h4 className="text-sm font-medium text-foreground mb-3">Per User Caps</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.dailyPointsCap?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('dailyPointsCap', !!checked, formData.budgets.dailyPointsCap?.value)
                      }
                      data-testid="checkbox-daily-points-cap"
                    />
                    <Label className="text-sm flex-1">Daily points cap</Label>
                    <Input
                      type="number"
                      placeholder="1000"
                      value={formData.budgets.dailyPointsCap?.value || ''}
                      onChange={(e) => 
                        updateBudget('dailyPointsCap', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.dailyPointsCap?.enabled}
                      className="w-24"
                      data-testid="input-daily-points-cap"
                    />
                  </div>

                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.weeklyCouponLimit?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('weeklyCouponLimit', !!checked, formData.budgets.weeklyCouponLimit?.value)
                      }
                      data-testid="checkbox-weekly-coupon-limit"
                    />
                    <Label className="text-sm flex-1">Weekly coupon limit</Label>
                    <Input
                      type="number"
                      placeholder="5"
                      value={formData.budgets.weeklyCouponLimit?.value || ''}
                      onChange={(e) => 
                        updateBudget('weeklyCouponLimit', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.weeklyCouponLimit?.enabled}
                      className="w-24"
                      data-testid="input-weekly-coupon-limit"
                    />
                  </div>

                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.monthlyPointsCap?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('monthlyPointsCap', !!checked, formData.budgets.monthlyPointsCap?.value)
                      }
                      data-testid="checkbox-monthly-points-cap"
                    />
                    <Label className="text-sm flex-1">Monthly points cap</Label>
                    <Input
                      type="number"
                      placeholder="10000"
                      value={formData.budgets.monthlyPointsCap?.value || ''}
                      onChange={(e) => 
                        updateBudget('monthlyPointsCap', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.monthlyPointsCap?.enabled}
                      className="w-24"
                      data-testid="input-monthly-points-cap"
                    />
                  </div>
                </div>
              </div>

              {/* Campaign Budget */}
              <div>
                <h4 className="text-sm font-medium text-foreground mb-3">Campaign Budget</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.totalPointsBudget?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('totalPointsBudget', !!checked, formData.budgets.totalPointsBudget?.value)
                      }
                      data-testid="checkbox-total-points-budget"
                    />
                    <Label className="text-sm flex-1">Total points budget</Label>
                    <Input
                      type="number"
                      placeholder="100000"
                      value={formData.budgets.totalPointsBudget?.value || ''}
                      onChange={(e) => 
                        updateBudget('totalPointsBudget', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.totalPointsBudget?.enabled}
                      className="w-28"
                      data-testid="input-total-points-budget"
                    />
                  </div>

                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.couponIssuanceCap?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('couponIssuanceCap', !!checked, formData.budgets.couponIssuanceCap?.value)
                      }
                      data-testid="checkbox-coupon-issuance-cap"
                    />
                    <Label className="text-sm flex-1">Coupon issuance cap</Label>
                    <Input
                      type="number"
                      placeholder="1000"
                      value={formData.budgets.couponIssuanceCap?.value || ''}
                      onChange={(e) => 
                        updateBudget('couponIssuanceCap', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.couponIssuanceCap?.enabled}
                      className="w-24"
                      data-testid="input-coupon-issuance-cap"
                    />
                  </div>

                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.budgets.softCapWarning?.enabled || false}
                      onCheckedChange={(checked) => 
                        updateBudget('softCapWarning', !!checked, formData.budgets.softCapWarning?.value || 80)
                      }
                      data-testid="checkbox-soft-cap-warning"
                    />
                    <Label className="text-sm flex-1">Soft cap warning at</Label>
                    <Input
                      type="number"
                      placeholder="80"
                      value={formData.budgets.softCapWarning?.value || ''}
                      onChange={(e) => 
                        updateBudget('softCapWarning', true, Number(e.target.value))
                      }
                      disabled={!formData.budgets.softCapWarning?.enabled}
                      className="w-16"
                      data-testid="input-soft-cap-warning"
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Budget Warning */}
            {Object.values(formData.budgets).some((budget: any) => budget?.enabled) && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                <div className="flex items-start space-x-2">
                  <Info className="w-4 h-4 text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Budget Monitoring Active</p>
                    <p className="text-xs text-amber-700 mt-1">
                      Configured caps will be enforced during rule execution. 
                      Monitor usage through the execution logs.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-settings"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={updateCampaignMutation.isPending}
            data-testid="button-save-settings"
          >
            {updateCampaignMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
