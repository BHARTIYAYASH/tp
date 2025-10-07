import { useState, useEffect, useCallback } from 'react';
import { AIService, AIImprovementResponse } from '@/services/ai-service';
import { AutomationService, AutomationSchedule, AutomationTrigger } from '@/services/automation-service';
import { DashboardMetrics, CustomerTicket } from '@/hooks/use-dashboard-data';
import { toast } from '@/hooks/use-toast';

export interface AIAnalysisHistory {
  id: string;
  response: AIImprovementResponse;
  metrics: DashboardMetrics;
  ticketCount: number;
}

export interface APIConfiguration {
  provider: 'openai' | 'gemini' | 'grok';
  apiKey: string;
  hasValidKey: boolean;
}

export const useAIImprovements = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisHistory, setAnalysisHistory] = useState<AIAnalysisHistory[]>([]);
  const [currentSuggestions, setCurrentSuggestions] = useState<AIImprovementResponse | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [apiConfig, setApiConfig] = useState<APIConfiguration>({
    provider: 'gemini',
    apiKey: '',
    hasValidKey: false
  });
  const [automationSchedule, setAutomationSchedule] = useState<AutomationSchedule>(AutomationService.getSchedule());
  const [automationTriggers, setAutomationTriggers] = useState<AutomationTrigger[]>(AutomationService.getTriggers());

  // Load saved configuration and history from localStorage
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem('ai-service-config');
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        setApiConfig(config);
        if (config.apiKey && config.provider) {
          AIService.setApiConfiguration(config.provider, config.apiKey);
        }
      }

      const savedHistory = localStorage.getItem('ai-analysis-history');
      if (savedHistory) {
        const history = JSON.parse(savedHistory);
        setAnalysisHistory(history);
        // Set the most recent analysis as current suggestions
        if (history.length > 0) {
          setCurrentSuggestions(history[0].response);
        }
      }
    } catch (error) {
      console.error('Error loading AI service data from localStorage:', error);
    }
  }, []);

  // Save configuration to localStorage whenever it changes
  const updateApiConfiguration = useCallback((provider: 'openai' | 'gemini' | 'grok', apiKey: string) => {
    const newConfig = { provider, apiKey, hasValidKey: !!apiKey };
    setApiConfig(newConfig);
    
    try {
      localStorage.setItem('ai-service-config', JSON.stringify(newConfig));
      AIService.setApiConfiguration(provider, apiKey);
      setLastError(null);
    } catch (error) {
      console.error('Error saving AI service configuration:', error);
      toast({
        title: 'Configuration Error',
        description: 'Failed to save API configuration',
        variant: 'destructive'
      });
    }
  }, []);

  // Test API connection
  const testAPIConnection = useCallback(async () => {
    if (!apiConfig.apiKey) {
      setLastError('No API key configured');
      return false;
    }

    try {
      setIsAnalyzing(true);
      const isConnected = await AIService.testAPIConnection();
      
      if (isConnected) {
        setLastError(null);
        toast({
          title: 'API Connection Successful',
          description: `Successfully connected to ${apiConfig.provider.toUpperCase()} API`,
          duration: 3000
        });
        return true;
      } else {
        setLastError('API connection test failed');
        toast({
          title: 'API Connection Failed',
          description: 'Unable to connect to the AI service. Please check your API key.',
          variant: 'destructive'
        });
        return false;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setLastError(errorMessage);
      toast({
        title: 'Connection Test Failed',
        description: errorMessage,
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsAnalyzing(false);
    }
  }, [apiConfig]);

  // Generate AI improvement suggestions
  const generateSuggestions = useCallback(async (
    metrics: DashboardMetrics,
    tickets: CustomerTicket[],
    analysisType: 'automated' | 'manual' = 'manual',
    section: 'full' | 'summary' | 'findings' | 'recommendations' = 'full'
  ) => {
    if (!apiConfig.apiKey) {
      setLastError('AI API key not configured. Please set up your API key in the settings.');
      toast({
        title: 'Configuration Required',
        description: 'Please configure your AI API key to generate suggestions.',
        variant: 'destructive'
      });
      return;
    }

    try {
      setIsAnalyzing(true);
      setLastError(null);

      const response = await AIService.generateImprovementSuggestions(metrics, tickets, analysisType, section);
      
      // Create analysis history entry
      const historyEntry: AIAnalysisHistory = {
        id: `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        response,
        metrics,
        ticketCount: tickets.length
      };

      // Update state
      setCurrentSuggestions(response);
      setAnalysisHistory(prev => [historyEntry, ...prev.slice(0, 9)]); // Keep last 10 analyses

      // Save to localStorage
      try {
        const newHistory = [historyEntry, ...analysisHistory.slice(0, 9)];
        localStorage.setItem('ai-analysis-history', JSON.stringify(newHistory));
      } catch (error) {
        console.error('Error saving analysis history:', error);
      }

      toast({
        title: 'AI Analysis Complete',
        description: `Generated ${section === 'full' ? 'complete' : section} ${analysisType} analysis based on current KPIs`,
        duration: 4000
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setLastError(errorMessage);
      console.error('AI suggestion generation failed:', error);
      
      toast({
        title: 'AI Analysis Failed',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [apiConfig.apiKey, analysisHistory]);

  // Clear analysis history
  const clearAnalysisHistory = useCallback(() => {
    setAnalysisHistory([]);
    setCurrentSuggestions(null);
    try {
      localStorage.removeItem('ai-analysis-history');
    } catch (error) {
      console.error('Error clearing analysis history:', error);
    }
    
    toast({
      title: 'History Cleared',
      description: 'All AI analysis history has been cleared',
      duration: 2000
    });
  }, []);

  // Load a specific analysis from history
  const loadAnalysisFromHistory = useCallback((analysisId: string) => {
    const analysis = analysisHistory.find(item => item.id === analysisId);
    if (analysis) {
      setCurrentSuggestions(analysis.response);
      toast({
        title: 'Analysis Loaded',
        description: `Loaded analysis from ${new Date(analysis.response.timestamp).toLocaleDateString()}`,
        duration: 2000
      });
    }
  }, [analysisHistory]);

  // Check for automated analysis conditions
  const checkAutomatedAnalysis = useCallback((metrics: DashboardMetrics, tickets: CustomerTicket[]) => {
    if (!apiConfig.hasValidKey) return;

    const automationCheck = AutomationService.shouldRunAutomatedAnalysis(metrics);
    
    if (automationCheck.shouldRun) {
      toast({
        title: 'Automated Analysis Triggered',
        description: automationCheck.reason,
        duration: 8000
      });
      
      // Auto-generate analysis
      generateSuggestions(metrics, tickets, 'automated');
    }
  }, [apiConfig.hasValidKey]);

  // Update automation schedule
  const updateAutomationSchedule = useCallback((updates: Partial<AutomationSchedule>) => {
    const updated = AutomationService.updateSchedule(updates);
    setAutomationSchedule(updated);
    
    toast({
      title: 'Automation Settings Updated',
      description: `Daily analysis is now ${updated.enabled ? 'enabled' : 'disabled'}`,
      duration: 3000
    });
  }, []);

  // Update automation triggers
  const updateAutomationTriggers = useCallback((triggers: AutomationTrigger[]) => {
    AutomationService.saveTriggers(triggers);
    setAutomationTriggers(triggers);
    
    toast({
      title: 'Automation Triggers Updated',
      description: `${triggers.filter(t => t.enabled).length} triggers are now active`,
      duration: 3000
    });
  }, []);

  return {
    // State
    isAnalyzing,
    analysisHistory,
    currentSuggestions,
    lastError,
    apiConfig,
    
    // Actions
    generateSuggestions,
    updateApiConfiguration,
    testAPIConnection,
    clearAnalysisHistory,
    loadAnalysisFromHistory,
    checkAutomatedAnalysis,
    updateAutomationSchedule,
    updateAutomationTriggers,
    
    // Automation state
    automationSchedule,
    automationTriggers
  };
};