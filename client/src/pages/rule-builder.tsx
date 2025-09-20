import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Settings, Rocket, History, Wand2, ArrowLeft } from "lucide-react";
import RuleCard from "@/components/rule-builder/rule-card";
import TestPanel from "@/components/rule-builder/test-panel";
import CampaignSettings from "@/components/rule-builder/campaign-settings";
import TemplatesModal from "@/components/rule-builder/templates-modal";
import type { Campaign, Rule } from "@/types/rules";

export default function RuleBuilder() {
  const { id: campaignId } = useParams<{ id?: string }>();
  const { toast } = useToast();
  const [showTestPanel, setShowTestPanel] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  // If no campaign ID, create a default campaign
  const createCampaignMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "VIP Weekend Purchase Rewards",
          status: "draft",
          timezone: "Asia/Kolkata",
          holidayCalendar: "India",
          conflictPolicy: "allow_all",
        }),
      });
      return response.json();
    },
    onSuccess: (campaign: Campaign) => {
      window.history.replaceState({}, '', `/campaigns/${campaign.id}`);
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
    },
  });

  const currentCampaignId = campaignId || createCampaignMutation.data?.id;

  // Create default campaign if none exists
  useEffect(() => {
    if (!campaignId && !createCampaignMutation.data && !createCampaignMutation.isPending) {
      createCampaignMutation.mutate();
    }
  }, [campaignId]);

  const { data: campaign, isLoading: campaignLoading } = useQuery<Campaign>({
    queryKey: ["/api/campaigns", currentCampaignId],
    enabled: !!currentCampaignId,
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery<Rule[]>({
    queryKey: ["/api/campaigns", currentCampaignId, "rules"],
    enabled: !!currentCampaignId,
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/campaigns/${currentCampaignId}/publish`, {
        method: "POST",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({
        title: "Campaign Published",
        description: "Your campaign has been successfully published and is now live.",
      });
    },
    onError: () => {
      toast({
        title: "Publish Failed",
        description: "Failed to publish campaign. Please check validation errors.",
        variant: "destructive",
      });
    },
  });

  const addRuleMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/campaigns/${currentCampaignId}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Rule ${rules.length + 1}`,
          orderIndex: rules.length,
          isActive: true,
          conditions: {
            id: 'root',
            type: 'group',
            operator: 'ALL',
            children: []
          },
          effects: [],
          elseEffects: [],
        }),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", currentCampaignId, "rules"] });
    },
  });

  if (campaignLoading || rulesLoading || createCampaignMutation.isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading rule builder...</p>
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Failed to load campaign</p>
        </div>
      </div>
    );
  }

  const validRulesCount = rules.filter(rule => rule.isActive).length;
  const isReadyToPublish = validRulesCount > 0;

  return (
    <div className="min-h-screen flex flex-col bg-background" data-testid="rule-builder-container">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4" data-testid="header">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="sm" 
              asChild
              data-testid="back-to-campaigns"
            >
              <Link href="/campaigns">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Campaigns
              </Link>
            </Button>
            <div className="h-4 w-px bg-border" />
            <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
              Advanced Builder Mode
            </h1>
            <div className="flex items-center space-x-2">
              <Badge variant={campaign.status === 'published' ? 'default' : 'secondary'} data-testid="campaign-status">
                <Calendar className="w-3 h-3 mr-1" />
                {campaign.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
              <span className="text-sm text-muted-foreground" data-testid="campaign-name">
                {campaign.name}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" size="sm" data-testid="button-version-history">
              <History className="w-4 h-4 mr-2" />
              Version History
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowSettings(true)}
              data-testid="button-campaign-settings"
            >
              <Settings className="w-4 h-4 mr-2" />
              Campaign Settings
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowTemplates(true)}
              data-testid="button-templates"
            >
              <Wand2 className="w-4 h-4 mr-2" />
              Templates
            </Button>
            <Button 
              onClick={() => publishMutation.mutate()}
              disabled={!isReadyToPublish || publishMutation.isPending}
              data-testid="button-publish-campaign"
            >
              <Rocket className="w-4 h-4 mr-2" />
              {publishMutation.isPending ? 'Publishing...' : 'Publish Campaign'}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Builder Canvas */}
        <main className="flex-1 p-6 overflow-y-auto" data-testid="builder-canvas">
          <div className="space-y-6">
            {/* Rules Section */}
            {rules.map((rule) => (
              <RuleCard 
                key={rule.id} 
                rule={rule} 
                campaignId={currentCampaignId!}
                data-testid={`rule-card-${rule.id}`}
              />
            ))}

            {/* Add Rule Button */}
            <Button
              variant="outline"
              className="w-full border-2 border-dashed border-border rounded-lg p-6 h-auto hover:border-primary transition-colors"
              onClick={() => addRuleMutation.mutate()}
              disabled={addRuleMutation.isPending}
              data-testid="button-add-rule"
            >
              <div className="text-center">
                <div className="text-2xl mb-2">+</div>
                <div className="font-medium">Add New Rule</div>
                <div className="text-sm text-muted-foreground">
                  Create a new loyalty rule with conditions and effects
                </div>
              </div>
            </Button>
          </div>
        </main>

        {/* Test Panel */}
        {showTestPanel && (
          <TestPanel
            campaignId={currentCampaignId!}
            onClose={() => setShowTestPanel(false)}
            data-testid="test-panel"
          />
        )}
      </div>

      {/* Validation Panel */}
      <div className="bg-card border-t border-border p-4" data-testid="validation-panel">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-foreground">Validation Status</span>
            <Badge variant={isReadyToPublish ? 'default' : 'destructive'} data-testid="validation-status">
              {isReadyToPublish ? `${validRulesCount} rule${validRulesCount !== 1 ? 's' : ''} valid` : 'No valid rules'}
            </Badge>
            <span className="text-xs text-muted-foreground" data-testid="publish-readiness">
              {isReadyToPublish ? 'Ready to publish' : 'Add rules to enable publishing'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {!showTestPanel && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowTestPanel(true)}
                data-testid="button-show-test-panel"
              >
                Show Test Panel
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              data-testid="button-view-validation-details"
            >
              View Details
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CampaignSettings
        campaign={campaign}
        open={showSettings}
        onOpenChange={setShowSettings}
      />

      <TemplatesModal
        campaignId={currentCampaignId!}
        open={showTemplates}
        onOpenChange={setShowTemplates}
      />
    </div>
  );
}
