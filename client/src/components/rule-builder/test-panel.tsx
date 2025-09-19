import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { X, Play, Save, Check, Info, Star, Ticket } from "lucide-react";
import type { TestCase, SimulationResult } from "@/types/rules";

interface TestPanelProps {
  campaignId: string;
  onClose: () => void;
}

export default function TestPanel({ campaignId, onClose }: TestPanelProps) {
  const { toast } = useToast();
  const [testData, setTestData] = useState({
    purchase_amount: 250,
    member_tier: 'Gold',
    day_of_week: 'Saturday',
    first_purchase_month: false,
    birthday_month: true,
    product_category: 'Electronics',
    items_count: 2,
    lifetime_value: 5000,
    account_age_days: 180,
    hour_of_day: 14,
    is_holiday: false,
  });
  
  const [simulationResults, setSimulationResults] = useState<SimulationResult[]>([]);
  const [newTestCaseName, setNewTestCaseName] = useState("");

  const { data: testCases = [] } = useQuery<TestCase[]>({
    queryKey: ["/api/campaigns", campaignId, "test-cases"],
  });

  const simulateMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testData }),
      });
      return response.json();
    },
    onSuccess: (results: SimulationResult[]) => {
      setSimulationResults(results);
    },
    onError: () => {
      toast({
        title: "Simulation Failed",
        description: "Failed to run simulation",
        variant: "destructive",
      });
    },
  });

  const saveTestCaseMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/test-cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTestCaseName,
          testData,
          expectedResults: simulationResults,
        }),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "test-cases"] });
      setNewTestCaseName("");
      toast({
        title: "Test Case Saved",
        description: "Test case has been saved successfully",
      });
    },
  });

  const loadTestCase = (testCase: TestCase) => {
    setTestData(testCase.testData);
    if (testCase.expectedResults) {
      setSimulationResults(testCase.expectedResults as SimulationResult[]);
    }
  };

  const updateTestData = (field: string, value: any) => {
    setTestData(prev => ({ ...prev, [field]: value }));
  };

  const renderConditionTrace = (trace: any, level = 0) => {
    const indent = level * 12;
    
    if (trace.type === 'group') {
      return (
        <div key={trace.id} style={{ marginLeft: `${indent}px` }} className="text-xs space-y-1">
          <div className="font-medium">
            Group ({trace.operator}): {trace.result ? '✓' : '✗'}
          </div>
          {trace.children?.map((child: any) => renderConditionTrace(child, level + 1))}
        </div>
      );
    }
    
    return (
      <div key={trace.id} style={{ marginLeft: `${indent}px` }} className="flex items-center space-x-2 text-xs">
        {trace.result ? (
          <Check className="w-3 h-3 text-green-500" />
        ) : (
          <X className="w-3 h-3 text-red-500" />
        )}
        <span>
          {trace.field} {trace.operator} {Array.isArray(trace.value) ? `[${trace.value.join(', ')}]` : trace.value} → <strong>{trace.actualValue}</strong>
        </span>
      </div>
    );
  };

  return (
    <aside className="w-96 bg-card border-l border-border flex flex-col" data-testid="test-panel">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h3 className="font-medium text-foreground" data-testid="test-panel-title">Test Panel</h3>
        <Button variant="ghost" size="sm" onClick={onClose} data-testid="close-test-panel">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Test Data Input */}
        <div>
          <h4 className="text-sm font-medium text-foreground mb-2" data-testid="test-data-title">
            Test Event Data
          </h4>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">Purchase Amount (INR)</Label>
              <Input
                type="number"
                value={testData.purchase_amount}
                onChange={(e) => updateTestData('purchase_amount', Number(e.target.value))}
                data-testid="input-purchase-amount"
              />
            </div>
            
            <div>
              <Label className="text-xs text-muted-foreground">Member Tier</Label>
              <Select
                value={testData.member_tier}
                onValueChange={(value) => updateTestData('member_tier', value)}
              >
                <SelectTrigger data-testid="select-member-tier">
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

            <div>
              <Label className="text-xs text-muted-foreground">Day of Week</Label>
              <Select
                value={testData.day_of_week}
                onValueChange={(value) => updateTestData('day_of_week', value)}
              >
                <SelectTrigger data-testid="select-day-of-week">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Monday">Monday</SelectItem>
                  <SelectItem value="Tuesday">Tuesday</SelectItem>
                  <SelectItem value="Wednesday">Wednesday</SelectItem>
                  <SelectItem value="Thursday">Thursday</SelectItem>
                  <SelectItem value="Friday">Friday</SelectItem>
                  <SelectItem value="Saturday">Saturday</SelectItem>
                  <SelectItem value="Sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={testData.first_purchase_month}
                  onCheckedChange={(checked) => updateTestData('first_purchase_month', checked)}
                  data-testid="checkbox-first-purchase"
                />
                <Label className="text-xs">First Purchase Month</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={testData.birthday_month}
                  onCheckedChange={(checked) => updateTestData('birthday_month', checked)}
                  data-testid="checkbox-birthday"
                />
                <Label className="text-xs">Birthday Month</Label>
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Lifetime Value (INR)</Label>
              <Input
                type="number"
                value={testData.lifetime_value}
                onChange={(e) => updateTestData('lifetime_value', Number(e.target.value))}
                data-testid="input-lifetime-value"
              />
            </div>
          </div>
        </div>

        {/* Test Controls */}
        <div className="space-y-2">
          <Button
            className="w-full"
            onClick={() => simulateMutation.mutate()}
            disabled={simulateMutation.isPending}
            data-testid="button-run-simulation"
          >
            <Play className="w-4 h-4 mr-2" />
            {simulateMutation.isPending ? 'Running...' : 'Run Simulation'}
          </Button>
          
          {simulationResults.length > 0 && (
            <div className="flex space-x-2">
              <Input
                value={newTestCaseName}
                onChange={(e) => setNewTestCaseName(e.target.value)}
                placeholder="Test case name"
                className="text-sm"
                data-testid="input-test-case-name"
              />
              <Button
                variant="outline"
                onClick={() => saveTestCaseMutation.mutate()}
                disabled={!newTestCaseName.trim() || saveTestCaseMutation.isPending}
                data-testid="button-save-test-case"
              >
                <Save className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Test Results */}
        {simulationResults.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2" data-testid="simulation-results-title">
              Simulation Results
            </h4>
            
            <div className="space-y-3">
              {simulationResults.map((result) => (
                <Card key={result.ruleId} className="border" data-testid={`result-${result.ruleId}`}>
                  <CardContent className="p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium" data-testid={`result-rule-name-${result.ruleId}`}>
                        {result.ruleName}
                      </span>
                      <Badge 
                        variant={result.result ? "default" : "secondary"}
                        data-testid={`result-status-${result.ruleId}`}
                      >
                        {result.result ? (
                          <>
                            <Check className="w-3 h-3 mr-1" />
                            TRUE
                          </>
                        ) : (
                          <>
                            <X className="w-3 h-3 mr-1" />
                            FALSE
                          </>
                        )}
                      </Badge>
                    </div>

                    {/* Condition Trace */}
                    <div className="text-xs space-y-1">
                      <div className="text-muted-foreground">Condition Trace:</div>
                      <div className="pl-2 space-y-1" data-testid={`trace-${result.ruleId}`}>
                        {result.trace.map((trace) => renderConditionTrace(trace))}
                      </div>
                    </div>

                    {/* Effects Produced */}
                    {(result.effectsProduced.length > 0 || result.elseEffectsProduced?.length) && (
                      <div className="text-xs space-y-1">
                        <div className="text-muted-foreground">Effects Produced:</div>
                        <div className="pl-2 space-y-1" data-testid={`effects-${result.ruleId}`}>
                          {result.result ? (
                            result.effectsProduced.map((effect, idx) => (
                              <div key={idx} className="flex items-center space-x-2">
                                {effect.type === 'award_points' ? (
                                  <Star className="w-3 h-3 text-yellow-500" />
                                ) : (
                                  <Ticket className="w-3 h-3 text-blue-500" />
                                )}
                                <span>
                                  {effect.type === 'award_points' 
                                    ? `Award Points: ${result.computedPoints || 0}`
                                    : `Create Coupon: ${effect.config?.value || 'N/A'}`
                                  }
                                </span>
                              </div>
                            ))
                          ) : (
                            result.elseEffectsProduced?.map((effect, idx) => (
                              <div key={idx} className="flex items-center space-x-2">
                                <Star className="w-3 h-3 text-orange-500" />
                                <span>
                                  {effect.type === 'award_points' 
                                    ? `Standard Points: ${result.computedPoints || 0}`
                                    : effect.type
                                  }
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Saved Test Cases */}
        {testCases.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2" data-testid="saved-test-cases-title">
              Saved Test Cases
            </h4>
            <div className="space-y-2">
              {testCases.slice(0, 5).map((testCase) => (
                <Card key={testCase.id} className="border cursor-pointer hover:bg-accent/50" onClick={() => loadTestCase(testCase)}>
                  <CardContent className="p-2">
                    <div className="flex items-center justify-between" data-testid={`test-case-${testCase.id}`}>
                      <div>
                        <div className="text-sm font-medium">{testCase.name}</div>
                        <div className="text-xs text-muted-foreground">
                          ₹{testCase.testData.purchase_amount}, {testCase.testData.member_tier}, {testCase.testData.day_of_week}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="text-xs">
                        Load
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
