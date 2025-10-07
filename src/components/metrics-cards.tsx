import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  CheckCircle, 
  Users, 
  Star, 
  Target, 
  TrendingUp, 
  Award,
  Timer
} from 'lucide-react';
import { DashboardMetrics } from '@/hooks/use-dashboard-data';

interface MetricsCardsProps {
  metrics: DashboardMetrics | null;
}

export const MetricsCards: React.FC<MetricsCardsProps> = ({ metrics }) => {
  if (!metrics) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded w-24"></div>
              <div className="h-4 w-4 bg-muted rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-16 mb-2"></div>
              <div className="h-3 bg-muted rounded w-20"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const getSigmaLevelColor = (level: number) => {
    if (level >= 6) return 'bg-success text-success-foreground';
    if (level >= 4) return 'bg-chart-2 text-white';
    if (level >= 3) return 'bg-warning text-warning-foreground';
    return 'bg-destructive text-destructive-foreground';
  };

  const getSLAColor = (percentage: number) => {
    if (percentage >= 95) return 'text-success';
    if (percentage >= 80) return 'text-warning';
    return 'text-destructive';
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Average Resolution Time */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Resolution Time</CardTitle>
          <Clock className="h-4 w-4 text-chart-1" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-chart-1">
            {metrics.avgResolutionTime.toFixed(1)}h
          </div>
          <p className="text-xs text-muted-foreground">
            Average time to resolve tickets
          </p>
        </CardContent>
      </Card>

      {/* First Contact Resolution */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">First Contact Resolution</CardTitle>
          <CheckCircle className="h-4 w-4 text-success" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-success">
            {metrics.firstContactResolution.toFixed(1)}%
          </div>
          <p className="text-xs text-muted-foreground">
            Issues resolved on first contact
          </p>
        </CardContent>
      </Card>

      {/* Total Tickets */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
          <Users className="h-4 w-4 text-chart-3" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-chart-3">
            {metrics.totalTickets.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground">
            Customer service requests
          </p>
        </CardContent>
      </Card>

      {/* Customer Satisfaction */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Customer Satisfaction</CardTitle>
          <Star className="h-4 w-4 text-chart-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-chart-4">
            {metrics.avgSatisfactionRating.toFixed(1)}/5
          </div>
          <p className="text-xs text-muted-foreground">
            Average satisfaction rating
          </p>
        </CardContent>
      </Card>

      {/* DPMO */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">DPMO</CardTitle>
          <Target className="h-4 w-4 text-chart-5" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-chart-5">
            {Math.round(metrics.dpmo).toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground">
            Defects per million opportunities
          </p>
        </CardContent>
      </Card>

      {/* Sigma Level */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Sigma Level</CardTitle>
          <Award className="h-4 w-4 text-foreground" />
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold">
              {metrics.sigmaLevel.toFixed(1)}σ
            </div>
            <Badge className={getSigmaLevelColor(metrics.sigmaLevel)}>
              {metrics.sigmaLevel >= 6 ? 'World Class' : 
               metrics.sigmaLevel >= 4 ? 'Good' : 
               metrics.sigmaLevel >= 3 ? 'Average' : 'Needs Improvement'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Process capability level
          </p>
        </CardContent>
      </Card>

      {/* Process Yield */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Process Yield</CardTitle>
          <TrendingUp className="h-4 w-4 text-success" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-success">
            {metrics.yield.toFixed(2)}%
          </div>
          <p className="text-xs text-muted-foreground">
            Defect-free performance
          </p>
        </CardContent>
      </Card>

      {/* SLA Adherence */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">SLA Adherence</CardTitle>
          <Timer className="h-4 w-4 text-chart-6" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${getSLAColor(metrics.slaAdherence)}`}>
            {metrics.slaAdherence.toFixed(1)}%
          </div>
          <p className="text-xs text-muted-foreground">
            Tickets resolved within SLA
          </p>
        </CardContent>
      </Card>
    </div>
  );
};