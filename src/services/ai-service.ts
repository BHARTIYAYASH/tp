import { DashboardMetrics, CustomerTicket } from '@/hooks/use-dashboard-data';

export interface AIImprovementResponse {
  content: string;
  timestamp: string;
  analysis_type: 'automated' | 'manual';
}

export interface KPIAnalysisData {
  sigmaLevel: number;
  artHours: number;
  csatPercent: number;
  fcrPercent: number;
  chartStatus: 'STABLE' | 'UNSTABLE' | 'IN-CONTROL' | 'OUT-OF-CONTROL';
  paretoCause: string;
  paretoVolume: number;
  highVariabilityChannel: string;
  totalTickets: number;
  slaAdherence: number;
  dpmo: number;
  processYield: number;
}

export class AIService {
  private static readonly API_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
  private static readonly GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  private static readonly GROK_ENDPOINT = 'https://api.x.ai/v1/chat/completions';
  
  // Default to Gemini API - users will need to provide their API key
  private static apiKey: string | null = null;
  private static provider: 'openai' | 'gemini' | 'grok' = 'gemini';

  static setApiConfiguration(provider: 'openai' | 'gemini' | 'grok', apiKey: string) {
    this.provider = provider;
    this.apiKey = apiKey;
  }

  static getApiConfiguration() {
    return { provider: this.provider, hasApiKey: !!this.apiKey };
  }

  static async generateImprovementSuggestions(
    metrics: DashboardMetrics,
    tickets: CustomerTicket[],
    analysisType: 'automated' | 'manual' = 'manual',
    section: 'full' | 'summary' | 'findings' | 'recommendations' = 'full'
  ): Promise<AIImprovementResponse> {
    if (!this.apiKey) {
      throw new Error('API key not configured. Please set up your AI API key in the settings.');
    }

    const kpiData = this.extractKPIData(metrics, tickets);
    const prompt = this.assembleSystemPrompt(kpiData, section);

    try {
      let content: string;
      
      if (this.provider === 'gemini') {
        content = await this.callGeminiAPI(prompt);
      } else if (this.provider === 'grok') {
        content = await this.callGrokAPI(prompt);
      } else {
        content = await this.callOpenAIAPI(prompt);
      }

      return {
        content,
        timestamp: new Date().toISOString(),
        analysis_type: analysisType
      };
    } catch (error) {
      console.error('AI API call failed:', error);
      throw new Error(`Failed to generate AI suggestions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private static extractKPIData(metrics: DashboardMetrics, tickets: CustomerTicket[]): KPIAnalysisData {
    // Determine chart status based on process stability metrics
    const resolutionTimes = tickets
      .filter(t => t.actual_resolution_time_hrs && t.actual_resolution_time_hrs > 0)
      .map(t => t.actual_resolution_time_hrs!);
    
    const avgResolution = resolutionTimes.reduce((sum, time) => sum + time, 0) / resolutionTimes.length;
    const variance = resolutionTimes.reduce((sum, time) => sum + Math.pow(time - avgResolution, 2), 0) / resolutionTimes.length;
    const stdDev = Math.sqrt(variance);
    const ucl = avgResolution + (3 * stdDev);
    
    // Check for out-of-control points
    const outOfControlPoints = resolutionTimes.filter(time => time > ucl).length;
    const chartStatus = outOfControlPoints > 0 ? 'OUT-OF-CONTROL' : 
                       stdDev > avgResolution * 0.3 ? 'UNSTABLE' : 'IN-CONTROL';

    // Find top Pareto cause (most common ticket type)
    const ticketTypeCounts = tickets.reduce((acc, ticket) => {
      const type = ticket.ticket_type || 'Unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const sortedTypes = Object.entries(ticketTypeCounts)
      .sort(([,a], [,b]) => b - a);
    const topPareto = sortedTypes[0] || ['Unknown', 0];

    // Find channel with highest variability
    const channelResolutionTimes = tickets.reduce((acc, ticket) => {
      const channel = ticket.chat_medium || 'Unknown';
      if (!acc[channel]) acc[channel] = [];
      if (ticket.actual_resolution_time_hrs) {
        acc[channel].push(ticket.actual_resolution_time_hrs);
      }
      return acc;
    }, {} as Record<string, number[]>);

    let highVariabilityChannel = 'Unknown';
    let highestCV = 0;

    Object.entries(channelResolutionTimes).forEach(([channel, times]) => {
      if (times.length > 2) {
        const channelMean = times.reduce((sum, time) => sum + time, 0) / times.length;
        const channelStdDev = Math.sqrt(times.reduce((sum, time) => sum + Math.pow(time - channelMean, 2), 0) / times.length);
        const cv = channelStdDev / channelMean; // Coefficient of variation
        
        if (cv > highestCV) {
          highestCV = cv;
          highVariabilityChannel = channel;
        }
      }
    });

    return {
      sigmaLevel: metrics.sigmaLevel,
      artHours: metrics.avgResolutionTime,
      csatPercent: metrics.avgSatisfactionRating * 20, // Convert 5-point scale to percentage
      fcrPercent: metrics.firstContactResolution,
      chartStatus,
      paretoCause: topPareto[0],
      paretoVolume: topPareto[1],
      highVariabilityChannel,
      totalTickets: metrics.totalTickets,
      slaAdherence: metrics.slaAdherence,
      dpmo: metrics.dpmo,
      processYield: metrics.yield
    };
  }

  private static assembleSystemPrompt(kpiData: KPIAnalysisData, section: 'full' | 'summary' | 'findings' | 'recommendations' = 'full'): string {
    const baseContext = `You are a Senior Six Sigma Black Belt Consultant, expert in Customer Service optimization. Your tone should be professional, direct, and data-driven.

**ANALYSIS DATA:**
KPIs: Current Sigma Level (${kpiData.sigmaLevel.toFixed(2)}), Current ART in hours (${kpiData.artHours.toFixed(2)}), Current CSAT Score (${kpiData.csatPercent.toFixed(1)}%), FCR Rate (${kpiData.fcrPercent.toFixed(1)}%).

Insights: Control Chart Status (${kpiData.chartStatus}), Top Pareto Defect (${kpiData.paretoCause} with ${kpiData.paretoVolume} incidents), Highest Variability Channel (${kpiData.highVariabilityChannel}), Total Tickets (${kpiData.totalTickets}), SLA Adherence (${kpiData.slaAdherence.toFixed(1)}%), DPMO (${Math.round(kpiData.dpmo)}), Process Yield (${kpiData.processYield.toFixed(2)}%).`;

    switch (section) {
      case 'summary':
        return `${baseContext}

**TASK:** Generate ONLY an Executive Summary (max 150 words).
Focus on: Current process state, critical performance gaps, and overall assessment.
Format: Brief, bullet-pointed summary without section headers.`;

      case 'findings':
        return `${baseContext}

**TASK:** Generate ONLY Key Findings & Process Health analysis (max 200 words).
Focus on: Statistical insights, process stability issues, root cause indicators.
Format: Specific findings with data points, no recommendations.`;

      case 'recommendations':
        return `${baseContext}

**TASK:** Generate ONLY Actionable Recommendations (max 250 words).
Structure: 
• **Measure:** Data collection improvements
• **Analyze:** Investigation strategies  
• **Improve:** Specific action plans
Focus: Concrete, implementable steps addressing the identified ${kpiData.paretoCause} defect.`;

      default: // 'full'
        return `${baseContext}

**CRITICAL OUTPUT REQUIREMENTS:**
Your response MUST be structured into exactly three distinct sections:

## Executive Summary
## Key Findings & Process Health  
## Actionable Recommendations (by DMAIC Phase)

**CONSTRAINTS:**
- Keep TOTAL response under 500 words
- Be specific and actionable
- Focus on the ${kpiData.paretoCause} defect (${kpiData.paretoVolume} incidents)
- No unnecessary words or filler content

Generate the complete Improvement Report based only on the provided data.`;
    }
  }

  private static async callGeminiAPI(prompt: string): Promise<string> {
    const response = await fetch(`${this.GEMINI_ENDPOINT}?key=${this.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024, // Optimized for concise responses
          candidateCount: 1
        },
        safetySettings: [
          {
            category: 'HARM_CATEGORY_HARASSMENT',
            threshold: 'BLOCK_NONE'
          },
          {
            category: 'HARM_CATEGORY_HATE_SPEECH', 
            threshold: 'BLOCK_NONE'
          },
          {
            category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
            threshold: 'BLOCK_NONE'
          },
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_NONE'
          }
        ]
      }),
    });

    if (!response.ok) {
      let errorMessage = 'Unknown error';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error?.message || errorData.message || 'Unknown error';
        
        // If it's a model not found error, try to list available models
        if (errorMessage.includes('not found') || errorMessage.includes('not supported')) {
          try {
            const availableModels = await this.listGeminiModels();
            errorMessage += `. Available models: ${availableModels.join(', ')}`;
          } catch (e) {
            // Ignore if we can't list models
          }
        }
      } catch (e) {
        errorMessage = `HTTP ${response.status} - ${response.statusText}`;
      }
      throw new Error(`Gemini API error: ${response.status} - ${errorMessage}`);
    }

    const data = await response.json();
    
    // Debug: Log the full response structure
    console.log('Gemini API response:', data);
    console.log('Candidates:', data.candidates);
    
    // Handle different response formats
    if (!data.candidates || data.candidates.length === 0) {
      console.error('No candidates in Gemini response:', data);
      throw new Error('No response candidates from Gemini API. The model may be unavailable or your prompt may be filtered.');
    }
    
    const candidate = data.candidates[0];
    console.log('First candidate:', candidate);
    
    // Check for content blocking or safety issues
    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
      console.error('Response blocked or incomplete:', candidate.finishReason);
      throw new Error(`Gemini API response blocked: ${candidate.finishReason}. Try rephrasing your request.`);
    }
    
    // Extract text from different possible structures
    let responseText = null;
    
    if (candidate.content?.parts?.[0]?.text) {
      responseText = candidate.content.parts[0].text;
    } else if (candidate.text) {
      responseText = candidate.text;
    } else if (candidate.output) {
      responseText = candidate.output;
    }
    
    if (!responseText) {
      console.error('No text content found in candidate:', candidate);
      throw new Error('Invalid response format from Gemini API. Please check your API key and try again.');
    }

    return responseText;
  }

  private static async callOpenAIAPI(prompt: string): Promise<string> {
    const response = await fetch(this.API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: prompt
          }
        ],
        max_tokens: 2048,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Invalid response format from OpenAI API');
    }

    return data.choices[0].message.content;
  }

  private static async callGrokAPI(prompt: string): Promise<string> {
    const response = await fetch(this.GROK_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'grok-beta',
        messages: [
          {
            role: 'system',
            content: prompt
          }
        ],
        max_tokens: 2048,
        temperature: 0.7,
        stream: false
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Grok API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Invalid response format from Grok API');
    }

    return data.choices[0].message.content;
  }

  static async testAPIConnection(): Promise<boolean> {
    if (!this.apiKey) return false;

    try {
      const testPrompt = "Respond with 'API connection successful' if you can read this message.";
      
      if (this.provider === 'gemini') {
        await this.callGeminiAPI(testPrompt);
      } else if (this.provider === 'grok') {
        await this.callGrokAPI(testPrompt);
      } else {
        await this.callOpenAIAPI(testPrompt);
      }
      
      return true;
    } catch (error) {
      console.error('API connection test failed:', error);
      return false;
    }
  }

  static async listGeminiModels(): Promise<string[]> {
    if (!this.apiKey) {
      throw new Error('API key not configured');
    }

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${this.apiKey}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to list models: ${response.status}`);
      }

      const data = await response.json();
      return data.models?.map((model: any) => model.name) || [];
    } catch (error) {
      console.error('Failed to list Gemini models:', error);
      throw error;
    }
  }
}