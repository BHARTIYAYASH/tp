import { DashboardMetrics, CustomerTicket } from '@/hooks/use-dashboard-data';
import { AIService } from './ai-service';

export interface AutomationSchedule {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'manual';
  time: string; // HH:MM format
  lastRun?: string; // ISO string
  nextRun?: string; // ISO string
}

export interface AutomationTrigger {
  id: string;
  name: string;
  condition: string;
  description: string;
  enabled: boolean;
  lastTriggered?: string;
}

export class AutomationService {
  private static readonly STORAGE_KEY = 'ai-automation-config';
  private static readonly TRIGGERS_KEY = 'ai-automation-triggers';
  
  private static defaultSchedule: AutomationSchedule = {
    enabled: false,
    frequency: 'daily',
    time: '09:00',
  };

  private static defaultTriggers: AutomationTrigger[] = [
    {
      id: 'sigma_level_drop',
      name: 'Sigma Level Drop',
      condition: 'sigmaLevel < 3.0',
      description: 'Trigger when Sigma level drops below 3.0',
      enabled: true
    },
    {
      id: 'sla_breach',
      name: 'SLA Adherence Critical',
      condition: 'slaAdherence < 80',
      description: 'Trigger when SLA adherence falls below 80%',
      enabled: true
    },
    {
      id: 'high_resolution_time',
      name: 'High Resolution Time',
      condition: 'avgResolutionTime > 48',
      description: 'Trigger when average resolution time exceeds 48 hours',
      enabled: true
    },
    {
      id: 'low_satisfaction',
      name: 'Low Customer Satisfaction',
      condition: 'avgSatisfactionRating < 3.5',
      description: 'Trigger when average satisfaction drops below 3.5',
      enabled: true
    }
  ];

  static getSchedule(): AutomationSchedule {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const schedule = JSON.parse(saved);
        return { ...this.defaultSchedule, ...schedule };
      }
    } catch (error) {
      console.error('Error loading automation schedule:', error);
    }
    return { ...this.defaultSchedule };
  }

  static saveSchedule(schedule: AutomationSchedule): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(schedule));
    } catch (error) {
      console.error('Error saving automation schedule:', error);
    }
  }

  static getTriggers(): AutomationTrigger[] {
    try {
      const saved = localStorage.getItem(this.TRIGGERS_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error loading automation triggers:', error);
    }
    return [...this.defaultTriggers];
  }

  static saveTriggers(triggers: AutomationTrigger[]): void {
    try {
      localStorage.setItem(this.TRIGGERS_KEY, JSON.stringify(triggers));
    } catch (error) {
      console.error('Error saving automation triggers:', error);
    }
  }

  static updateSchedule(updates: Partial<AutomationSchedule>): AutomationSchedule {
    const current = this.getSchedule();
    const updated = { ...current, ...updates };
    
    // Calculate next run time if enabled
    if (updated.enabled && updated.frequency !== 'manual') {
      updated.nextRun = this.calculateNextRun(updated);
    } else {
      updated.nextRun = undefined;
    }
    
    this.saveSchedule(updated);
    return updated;
  }

  static checkScheduledAnalysis(): boolean {
    const schedule = this.getSchedule();
    
    if (!schedule.enabled || !schedule.nextRun) {
      return false;
    }

    const now = new Date();
    const nextRun = new Date(schedule.nextRun);
    
    if (now >= nextRun) {
      // Update last run and calculate next run
      const updated = {
        ...schedule,
        lastRun: now.toISOString(),
        nextRun: this.calculateNextRun(schedule)
      };
      this.saveSchedule(updated);
      return true;
    }

    return false;
  }

  static checkTriggerConditions(metrics: DashboardMetrics): AutomationTrigger[] {
    const triggers = this.getTriggers();
    const triggeredConditions: AutomationTrigger[] = [];

    for (const trigger of triggers) {
      if (!trigger.enabled) continue;

      try {
        const isTriggered = this.evaluateCondition(trigger.condition, metrics);
        if (isTriggered) {
          triggeredConditions.push({
            ...trigger,
            lastTriggered: new Date().toISOString()
          });
        }
      } catch (error) {
        console.error(`Error evaluating trigger condition: ${trigger.condition}`, error);
      }
    }

    // Update triggers with last triggered times
    if (triggeredConditions.length > 0) {
      const updatedTriggers = triggers.map(trigger => {
        const triggered = triggeredConditions.find(t => t.id === trigger.id);
        return triggered || trigger;
      });
      this.saveTriggers(updatedTriggers);
    }

    return triggeredConditions;
  }

  static shouldRunAutomatedAnalysis(metrics: DashboardMetrics): {
    shouldRun: boolean;
    reason: string;
    triggers?: AutomationTrigger[];
  } {
    // Check scheduled analysis
    if (this.checkScheduledAnalysis()) {
      return {
        shouldRun: true,
        reason: 'Scheduled daily analysis is due'
      };
    }

    // Check trigger conditions
    const triggeredConditions = this.checkTriggerConditions(metrics);
    if (triggeredConditions.length > 0) {
      return {
        shouldRun: true,
        reason: `Process conditions triggered: ${triggeredConditions.map(t => t.name).join(', ')}`,
        triggers: triggeredConditions
      };
    }

    return {
      shouldRun: false,
      reason: 'No automation conditions met'
    };
  }

  static async runAutomatedAnalysis(
    metrics: DashboardMetrics,
    tickets: CustomerTicket[],
    generateSuggestionsFn: (metrics: DashboardMetrics, tickets: CustomerTicket[], type: 'automated') => Promise<void>
  ): Promise<void> {
    const { shouldRun, reason, triggers } = this.shouldRunAutomatedAnalysis(metrics);
    
    if (!shouldRun) {
      console.log('Automated analysis skipped:', reason);
      return;
    }

    console.log('Running automated analysis:', reason);
    
    try {
      await generateSuggestionsFn(metrics, tickets, 'automated');
      
      // Log successful automation run
      const logEntry = {
        timestamp: new Date().toISOString(),
        reason,
        triggers: triggers?.map(t => t.name) || [],
        success: true
      };
      
      this.logAutomationRun(logEntry);
    } catch (error) {
      console.error('Automated analysis failed:', error);
      
      const logEntry = {
        timestamp: new Date().toISOString(),
        reason,
        triggers: triggers?.map(t => t.name) || [],
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      
      this.logAutomationRun(logEntry);
    }
  }

  private static calculateNextRun(schedule: AutomationSchedule): string {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    let nextRun = new Date(now);
    nextRun.setHours(hours, minutes, 0, 0);
    
    // If the time has already passed today, schedule for tomorrow
    if (nextRun <= now) {
      nextRun.setDate(nextRun.getDate() + 1);
    }
    
    // For weekly frequency, find next occurrence
    if (schedule.frequency === 'weekly') {
      const daysUntilNextWeek = 7 - now.getDay();
      nextRun.setDate(nextRun.getDate() + daysUntilNextWeek);
    }
    
    return nextRun.toISOString();
  }

  private static evaluateCondition(condition: string, metrics: DashboardMetrics): boolean {
    // Simple condition evaluator - in production, use a safer expression evaluator
    const context = {
      sigmaLevel: metrics.sigmaLevel,
      avgResolutionTime: metrics.avgResolutionTime,
      slaAdherence: metrics.slaAdherence,
      avgSatisfactionRating: metrics.avgSatisfactionRating,
      firstContactResolution: metrics.firstContactResolution,
      dpmo: metrics.dpmo,
      yield: metrics.yield
    };

    try {
      // Replace variable names with actual values
      let evaluableCondition = condition;
      Object.entries(context).forEach(([key, value]) => {
        evaluableCondition = evaluableCondition.replace(
          new RegExp(key, 'g'),
          value.toString()
        );
      });

      // Use Function constructor for safe evaluation (limited to simple expressions)
      return new Function('return ' + evaluableCondition)();
    } catch (error) {
      console.error('Condition evaluation error:', error);
      return false;
    }
  }

  private static logAutomationRun(logEntry: any): void {
    try {
      const logs = JSON.parse(localStorage.getItem('automation-logs') || '[]');
      logs.push(logEntry);
      
      // Keep only last 50 log entries
      if (logs.length > 50) {
        logs.splice(0, logs.length - 50);
      }
      
      localStorage.setItem('automation-logs', JSON.stringify(logs));
    } catch (error) {
      console.error('Error logging automation run:', error);
    }
  }

  static getAutomationLogs(): any[] {
    try {
      return JSON.parse(localStorage.getItem('automation-logs') || '[]');
    } catch (error) {
      console.error('Error loading automation logs:', error);
      return [];
    }
  }

  static clearAutomationLogs(): void {
    try {
      localStorage.removeItem('automation-logs');
    } catch (error) {
      console.error('Error clearing automation logs:', error);
    }
  }
}