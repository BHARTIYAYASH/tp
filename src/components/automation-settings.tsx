import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Clock, 
  Zap, 
  Settings, 
  CheckCircle, 
  AlertTriangle,
  Play,
  Pause,
  History,
  Save
} from 'lucide-react';
import { AutomationSchedule, AutomationTrigger } from '@/services/automation-service';

interface AutomationSettingsProps {
  schedule: AutomationSchedule;
  triggers: AutomationTrigger[];
  onUpdateSchedule: (updates: Partial<AutomationSchedule>) => void;
  onUpdateTriggers: (triggers: AutomationTrigger[]) => void;
}

export const AutomationSettings: React.FC<AutomationSettingsProps> = ({
  schedule,
  triggers,
  onUpdateSchedule,
  onUpdateTriggers
}) => {
  const [tempSchedule, setTempSchedule] = useState<AutomationSchedule>(schedule);
  const [tempTriggers, setTempTriggers] = useState<AutomationTrigger[]>(triggers);
  const [hasChanges, setHasChanges] = useState(false);

  const handleScheduleChange = (updates: Partial<AutomationSchedule>) => {
    const updated = { ...tempSchedule, ...updates };
    setTempSchedule(updated);
    setHasChanges(true);
  };

  const handleTriggerToggle = (triggerId: string, enabled: boolean) => {
    const updated = tempTriggers.map(trigger =>
      trigger.id === triggerId ? { ...trigger, enabled } : trigger
    );
    setTempTriggers(updated);
    setHasChanges(true);
  };

  const handleSaveChanges = () => {
    onUpdateSchedule(tempSchedule);
    onUpdateTriggers(tempTriggers);
    setHasChanges(false);
  };

  const handleResetChanges = () => {
    setTempSchedule(schedule);
    setTempTriggers(triggers);
    setHasChanges(false);
  };

  const formatNextRun = (nextRun?: string) => {
    if (!nextRun) return 'Not scheduled';
    return new Date(nextRun).toLocaleString();
  };

  const formatLastRun = (lastRun?: string) => {
    if (!lastRun) return 'Never';
    return new Date(lastRun).toLocaleString();
  };

  const getTriggerStatusColor = (trigger: AutomationTrigger) => {
    if (!trigger.enabled) return 'text-muted-foreground';
    if (trigger.lastTriggered) {
      const lastTriggered = new Date(trigger.lastTriggered);
      const hoursAgo = (Date.now() - lastTriggered.getTime()) / (1000 * 60 * 60);
      return hoursAgo < 24 ? 'text-warning' : 'text-success';
    }
    return 'text-success';
  };

  return (
    <div className="space-y-6">
      {/* Schedule Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Analysis Schedule
          </CardTitle>
          <CardDescription>
            Configure when automated AI analysis should run
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="text-base font-medium">Enable Scheduled Analysis</Label>
              <p className="text-sm text-muted-foreground">
                Automatically run AI analysis at specified intervals
              </p>
            </div>
            <Switch
              checked={tempSchedule.enabled}
              onCheckedChange={(enabled) => handleScheduleChange({ enabled })}
            />
          </div>

          {tempSchedule.enabled && (
            <>
              <Separator />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={tempSchedule.frequency}
                    onValueChange={(frequency: 'daily' | 'weekly') => handleScheduleChange({ frequency })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={tempSchedule.time}
                    onChange={(e) => handleScheduleChange({ time: e.target.value })}
                  />
                </div>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Next Run:</span>
                    <p className="text-muted-foreground">{formatNextRun(tempSchedule.nextRun)}</p>
                  </div>
                  <div>
                    <span className="font-medium">Last Run:</span>
                    <p className="text-muted-foreground">{formatLastRun(tempSchedule.lastRun)}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Trigger Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Smart Triggers
          </CardTitle>
          <CardDescription>
            Automatically trigger analysis when process conditions are met
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tempTriggers.map((trigger) => (
              <div key={trigger.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={trigger.enabled}
                      onCheckedChange={(enabled) => handleTriggerToggle(trigger.id, enabled)}
                    />
                    <div>
                      <h4 className="font-medium">{trigger.name}</h4>
                      <p className="text-sm text-muted-foreground">{trigger.description}</p>
                      <code className="text-xs bg-muted px-2 py-1 rounded mt-1 inline-block">
                        {trigger.condition}
                      </code>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge
                    variant={trigger.enabled ? 'default' : 'secondary'}
                    className={trigger.enabled ? 'bg-success' : ''}
                  >
                    {trigger.enabled ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <Pause className="h-3 w-3 mr-1" />
                    )}
                    {trigger.enabled ? 'Active' : 'Inactive'}
                  </Badge>
                  {trigger.lastTriggered && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Last: {new Date(trigger.lastTriggered).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Current Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Automation Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {schedule.enabled ? 'ON' : 'OFF'}
              </div>
              <p className="text-sm text-muted-foreground">Scheduled Analysis</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-success">
                {triggers.filter(t => t.enabled).length}
              </div>
              <p className="text-sm text-muted-foreground">Active Triggers</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-chart-2">
                {schedule.frequency.toUpperCase()}
              </div>
              <p className="text-sm text-muted-foreground">Frequency</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Changes */}
      {hasChanges && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>You have unsaved changes to your automation settings.</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleResetChanges}>
                Reset
              </Button>
              <Button size="sm" onClick={handleSaveChanges}>
                <Save className="h-4 w-4 mr-1" />
                Save Changes
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};