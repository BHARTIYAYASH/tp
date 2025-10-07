import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Sparkles, 
  Settings, 
  RefreshCw, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  History,
  Trash2,
  TestTube,
  FileDown,
  Bot,
  User,
  Zap,
  Cog
} from 'lucide-react';
import { useAIImprovements } from '@/hooks/use-ai-improvements';
import { AutomationSettings } from '@/components/automation-settings';
import { DashboardMetrics, CustomerTicket } from '@/hooks/use-dashboard-data';

interface AIImprovementSuggestionsProps {
  metrics: DashboardMetrics | null;
  tickets: CustomerTicket[];
  onGenerateReport?: (content: string) => void;
}

export const AIImprovementSuggestions: React.FC<AIImprovementSuggestionsProps> = ({ 
  metrics, 
  tickets,
  onGenerateReport 
}) => {
  const {
    isAnalyzing,
    analysisHistory,
    currentSuggestions,
    lastError,
    apiConfig,
    generateSuggestions,
    updateApiConfiguration,
    testAPIConnection,
    clearAnalysisHistory,
    loadAnalysisFromHistory,
    checkAutomatedAnalysis,
    updateAutomationSchedule,
    updateAutomationTriggers,
    automationSchedule,
    automationTriggers
  } = useAIImprovements();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(apiConfig.apiKey);
  const [tempProvider, setTempProvider] = useState<'openai' | 'gemini' | 'grok'>(apiConfig.provider);
  const [activeSettingsTab, setActiveSettingsTab] = useState('api');

  // Check for automated analysis when data changes
  useEffect(() => {
    if (metrics && tickets.length > 0) {
      checkAutomatedAnalysis(metrics, tickets);
    }
  }, [metrics, tickets, checkAutomatedAnalysis]);

  const handleGenerateAnalysis = async (analysisType: 'automated' | 'manual' = 'manual', section: 'full' | 'summary' | 'findings' | 'recommendations' = 'full') => {
    if (!metrics) {
      return;
    }
    await generateSuggestions(metrics, tickets, analysisType, section);
  };

  const handleSaveSettings = () => {
    updateApiConfiguration(tempProvider, tempApiKey);
    setSettingsOpen(false);
  };

  const handleTestConnection = async () => {
    updateApiConfiguration(tempProvider, tempApiKey);
    await testAPIConnection();
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getAnalysisTypeColor = (type: 'automated' | 'manual') => {
    return type === 'automated' ? 'bg-blue-500' : 'bg-green-500';
  };

  if (!metrics) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            AI Improvement Consultant
          </CardTitle>
          <CardDescription>
            Digital Black Belt analysis requires data to be loaded
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center space-y-4">
            <Bot className="h-12 w-12 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground">
              Upload customer service data to enable AI-powered process improvement suggestions
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Control Panel */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <CardTitle>Digital Black Belt</CardTitle>
              <Badge variant="outline" className="ml-2">
                AI-Powered
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              {/* History Dialog */}
              <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <History className="h-4 w-4 mr-1" />
                    History ({analysisHistory.length})
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle>Analysis History</DialogTitle>
                    <DialogDescription>
                      View and load previous AI improvement analyses
                    </DialogDescription>
                  </DialogHeader>
                  <ScrollArea className="h-96">
                    <div className="space-y-4">
                      {analysisHistory.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">
                          No analysis history available
                        </p>
                      ) : (
                        analysisHistory.map((analysis) => (
                          <Card key={analysis.id} className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <Badge className={getAnalysisTypeColor(analysis.response.analysis_type)}>
                                  {analysis.response.analysis_type}
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                  {formatTimestamp(analysis.response.timestamp)}
                                </span>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  loadAnalysisFromHistory(analysis.id);
                                  setHistoryOpen(false);
                                }}
                              >
                                Load
                              </Button>
                            </div>
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              <div>Sigma Level: {analysis.metrics.sigmaLevel.toFixed(2)}</div>
                              <div>ART: {analysis.metrics.avgResolutionTime.toFixed(1)}h</div>
                              <div>Tickets: {analysis.ticketCount}</div>
                            </div>
                          </Card>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                  <div className="flex justify-between pt-4">
                    <Button
                      variant="destructive"
                      onClick={clearAnalysisHistory}
                      disabled={analysisHistory.length === 0}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Clear All
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4 mr-1" />
                    Settings
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>AI System Configuration</DialogTitle>
                    <DialogDescription>
                      Configure AI service provider, automation settings, and triggers
                    </DialogDescription>
                  </DialogHeader>
                  
                  <Tabs value={activeSettingsTab} onValueChange={setActiveSettingsTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="api" className="flex items-center gap-2">
                        <Cog className="h-4 w-4" />
                        API Settings
                      </TabsTrigger>
                      <TabsTrigger value="automation" className="flex items-center gap-2">
                        <Zap className="h-4 w-4" />
                        Automation
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="api" className="space-y-4">
                      <div>
                        <Label htmlFor="provider">AI Provider</Label>
                        <Select value={tempProvider} onValueChange={(value: string) => setTempProvider(value as 'openai' | 'gemini' | 'grok')}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gemini">Google Gemini</SelectItem>
                            <SelectItem value="openai">OpenAI GPT-4</SelectItem>
                            <SelectItem value="grok">xAI Grok</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="apikey">API Key</Label>
                        <Input
                          id="apikey"
                          type="password"
                          value={tempApiKey}
                          onChange={(e) => setTempApiKey(e.target.value)}
                          placeholder="Enter your API key"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handleTestConnection} variant="outline" className="flex-1">
                          <TestTube className="h-4 w-4 mr-1" />
                          Test Connection
                        </Button>
                        <Button onClick={handleSaveSettings} className="flex-1">
                          Save Configuration
                        </Button>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="automation">
                      <AutomationSettings
                        schedule={automationSchedule}
                        triggers={automationTriggers}
                        onUpdateSchedule={updateAutomationSchedule}
                        onUpdateTriggers={updateAutomationTriggers}
                      />
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <CardDescription>
            AI-powered Six Sigma process improvement recommendations based on your KPIs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Main Analysis Buttons */}
            <div className="flex items-center gap-4 flex-wrap">
              <Button
                onClick={() => handleGenerateAnalysis('manual', 'full')}
                disabled={isAnalyzing || !apiConfig.hasValidKey}
                className="bg-gradient-to-r from-primary to-primary-glow"
              >
                {isAnalyzing ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                {isAnalyzing ? 'Analyzing...' : 'Complete Analysis'}
              </Button>
              
              <Button
                variant="outline"
                onClick={() => handleGenerateAnalysis('automated')}
                disabled={isAnalyzing || !apiConfig.hasValidKey}
              >
                <Zap className="h-4 w-4 mr-2" />
                Daily Analysis
              </Button>

              {currentSuggestions && onGenerateReport && (
                <Button
                  variant="outline"
                  onClick={() => onGenerateReport(currentSuggestions.content)}
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              )}
            </div>

            {/* Section-Specific Buttons */}
            <div className="border-t pt-4">
              <p className="text-sm text-muted-foreground mb-3">Or generate specific sections (optimized for token limits):</p>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateAnalysis('manual', 'summary')}
                  disabled={isAnalyzing || !apiConfig.hasValidKey}
                >
                  📋 Executive Summary
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateAnalysis('manual', 'findings')}
                  disabled={isAnalyzing || !apiConfig.hasValidKey}
                >
                  🔍 Key Findings
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateAnalysis('manual', 'recommendations')}
                  disabled={isAnalyzing || !apiConfig.hasValidKey}
                >
                  🎯 Recommendations
                </Button>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-4">
              <div className="text-sm text-muted-foreground">
                {apiConfig.hasValidKey ? (
                  <div className="flex items-center gap-1 text-success">
                    <CheckCircle className="h-4 w-4" />
                    {apiConfig.provider.toUpperCase()} Connected
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                    API Key Required
                  </div>
                )}
              </div>
              
              {automationSchedule.enabled && (
                <Badge variant="outline" className="border-success text-success">
                  <Zap className="h-3 w-3 mr-1" />
                  Auto-Analysis ON
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {lastError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{lastError}</AlertDescription>
        </Alert>
      )}

      {/* AI Suggestions Display */}
      <Card className="min-h-[500px]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-blue-500" />
            AI Improvement Recommendations
          </CardTitle>
          {currentSuggestions && (
            <div className="flex items-center gap-2">
              <Badge className={getAnalysisTypeColor(currentSuggestions.analysis_type)}>
                {currentSuggestions.analysis_type}
              </Badge>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-3 w-3" />
                {formatTimestamp(currentSuggestions.timestamp)}
              </div>
            </div>
          )}
        </CardHeader>
        <Separator />
        <CardContent className="p-0">
          <div className="min-h-[400px]">
            {isAnalyzing ? (
              <div className="flex items-center justify-center h-96">
                <div className="text-center space-y-4">
                  <RefreshCw className="h-12 w-12 text-primary animate-spin mx-auto" />
                  <div className="space-y-2">
                    <p className="text-lg font-semibold">AI Analysis in Progress</p>
                    <p className="text-muted-foreground">
                      Our Digital Black Belt is analyzing your process data...
                    </p>
                  </div>
                </div>
              </div>
            ) : currentSuggestions ? (
              <ScrollArea className="h-96 p-6">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <pre className="whitespace-pre-wrap text-sm">{currentSuggestions.content}</pre>
                </div>
              </ScrollArea>
            ) : (
              <div className="flex items-center justify-center h-96">
                <div className="text-center space-y-4">
                  <Brain className="h-12 w-12 text-muted-foreground mx-auto" />
                  <div className="space-y-2">
                    <p className="text-lg font-semibold">Ready for AI Analysis</p>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      Click "Generate AI Analysis" to get comprehensive Six Sigma improvement 
                      recommendations based on your current KPIs and process data.
                    </p>
                    {!apiConfig.hasValidKey && (
                      <p className="text-sm text-destructive">
                        Please configure your AI API key in settings first.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick KPI Summary for AI Context */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Current Process State</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-lg">{metrics.sigmaLevel.toFixed(1)}σ</div>
              <p className="text-muted-foreground">Sigma Level</p>
            </div>
            <div className="text-center">
              <div className="font-semibold text-lg">{metrics.avgResolutionTime.toFixed(1)}h</div>
              <p className="text-muted-foreground">Avg Resolution</p>
            </div>
            <div className="text-center">
              <div className="font-semibold text-lg">{metrics.avgSatisfactionRating.toFixed(1)}/5</div>
              <p className="text-muted-foreground">CSAT</p>
            </div>
            <div className="text-center">
              <div className="font-semibold text-lg">{metrics.slaAdherence.toFixed(0)}%</div>
              <p className="text-muted-foreground">SLA Adherence</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};