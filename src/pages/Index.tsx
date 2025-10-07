import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, TrendingUp, Upload, Settings, Brain } from 'lucide-react';
import { CSVUpload } from '@/components/csv-upload';
import { MetricsCards } from '@/components/metrics-cards';
import { DashboardCharts } from '@/components/dashboard-charts';
import { ControlCharts } from '@/components/control-charts';
import { AIImprovementSuggestions } from '@/components/ai-improvement-suggestions';
import { ReportGeneratorDialog } from '@/components/report-generator-dialog';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TriangleAlert } from 'lucide-react';

const Index = () => {
  const { tickets, metrics, loading, uploadCSV } = useDashboardData();
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [aiSuggestionsForReport, setAiSuggestionsForReport] = useState<string>('');

  // Debug information to help track data flow
  React.useEffect(() => {
    console.log('📊 Dashboard render update:');
    console.log(`- Loading: ${loading}`);
    console.log(`- Tickets count: ${tickets.length}`);
    console.log(`- Metrics available: ${metrics ? 'Yes' : 'No'}`);
    if (metrics) {
      console.log(`- Key metrics: \n  * Total Tickets: ${metrics.totalTickets}\n  * Avg Resolution: ${metrics.avgResolutionTime.toFixed(2)}h\n  * Sigma Level: ${metrics.sigmaLevel.toFixed(2)}`);
    }
  }, [loading, tickets.length, metrics]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="p-2 bg-gradient-to-r from-primary to-primary-glow rounded-lg">
              <BarChart3 className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
              CareTime
            </h1>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Badge variant="outline" className="border-primary text-primary">
              Six Sigma DMAIC
            </Badge>
            <Badge variant="outline" className="border-chart-2 text-chart-2">
              Real-time Analytics
            </Badge>
            <Badge variant="outline" className="border-success text-success">
              Customer Service
            </Badge>
            {/* Data Status Indicator */}
            <Badge 
              variant={tickets.length > 0 ? "default" : "secondary"} 
              className={tickets.length > 0 ? "bg-success text-success-foreground" : ""}
            >
              {loading ? "Loading..." : `${tickets.length} Records`}
            </Badge>
          </div>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Comprehensive Six Sigma DMAIC dashboard for customer service response time optimization with real-time metrics, 
            DPMO calculations, process capability analysis, and statistical process control.
          </p>
        </div>

        {/* Main Dashboard */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-[800px] mx-auto">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="control" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Control Charts
            </TabsTrigger>
            <TabsTrigger value="ai-insights" className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              AI Insights
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Data Upload
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading dashboard data...</p>
              </div>
            ) : tickets.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
                  <p className="text-muted-foreground mb-4">
                    Upload your customer service data to see comprehensive Six Sigma DMAIC analytics
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Switch to the "Data Upload" tab to get started
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {metrics && (
                  <Alert className="border-warning/30 bg-warning/5">
                    <TriangleAlert className="h-4 w-4" />
                    <AlertDescription className="flex flex-wrap gap-4 items-center">
                      <span>
                        Current Sigma Level: <span className="font-semibold">{metrics.sigmaLevel.toFixed(2)}</span>
                      </span>
                      <span>
                        SLA Adherence: <span className="font-semibold">{metrics.slaAdherence.toFixed(1)}%</span>
                      </span>
                      {metrics.sigmaLevel < 3 && (
                        <span className="text-destructive font-medium">Off Target – investigate long resolution times</span>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
                {/* Key Metrics */}
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold">Six Sigma Key Performance Indicators</h2>
                  <MetricsCards metrics={metrics} />
                </div>

                {/* Quick Summary */}
                <Card className="bg-gradient-to-r from-primary/5 to-primary-glow/5 border-primary/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      Process Summary
                    </CardTitle>
                    <CardDescription>
                      Current state of your customer service process performance
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">
                          {metrics?.sigmaLevel.toFixed(1) || '0'}σ
                        </div>
                        <p className="text-sm text-muted-foreground">Current Sigma Level</p>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-chart-2">
                          {metrics?.yield.toFixed(1) || '0'}%
                        </div>
                        <p className="text-sm text-muted-foreground">Process Yield</p>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-success">
                          {metrics?.slaAdherence.toFixed(0) || '0'}%
                        </div>
                        <p className="text-sm text-muted-foreground">SLA Compliance</p>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-chart-4">
                          {Math.round(metrics?.dpmo || 0).toLocaleString()}
                        </div>
                        <p className="text-sm text-muted-foreground">DPMO</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            {tickets.length > 0 ? (
              <>
                <h2 className="text-2xl font-bold">Advanced Analytics & Visualizations</h2>
                <DashboardCharts tickets={tickets} />
              </>
            ) : (
              <Card className="text-center py-12">
                <CardContent>
                  <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Analytics Data</h3>
                  <p className="text-muted-foreground">
                    Upload customer service data to view detailed analytics and charts
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Control Charts Tab */}
          <TabsContent value="control" className="space-y-6">
            {tickets.length > 0 ? (
              <>
                <h2 className="text-2xl font-bold">Statistical Process Control</h2>
                <ControlCharts tickets={tickets} />
              </>
            ) : (
              <Card className="text-center py-12">
                <CardContent>
                  <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Control Chart Data</h3>
                  <p className="text-muted-foreground">
                    Upload customer service data to view statistical process control charts
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="ai-insights" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">AI-Powered Process Intelligence</h2>
              <Badge variant="outline" className="border-primary text-primary">
                Digital Black Belt
              </Badge>
            </div>
            <AIImprovementSuggestions 
              metrics={metrics} 
              tickets={tickets}
              onGenerateReport={(content) => {
                setAiSuggestionsForReport(content);
                setReportDialogOpen(true);
              }}
            />
          </TabsContent>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-6">
            <h2 className="text-2xl font-bold">Data Management</h2>
            <CSVUpload onUpload={uploadCSV} />
            
            {tickets.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Current Dataset</CardTitle>
                  <CardDescription>
                    Overview of your uploaded customer service data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{tickets.length}</div>
                      <p className="text-sm text-muted-foreground">Total Tickets</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {new Set(tickets.map(t => t.customer_id)).size}
                      </div>
                      <p className="text-sm text-muted-foreground">Unique Customers</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {new Set(tickets.map(t => t.ticket_type)).size}
                      </div>
                      <p className="text-sm text-muted-foreground">Ticket Types</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Report Generation Dialog */}
        {metrics && (
          <ReportGeneratorDialog
            open={reportDialogOpen}
            onOpenChange={setReportDialogOpen}
            aiSuggestions={aiSuggestionsForReport}
            metrics={metrics}
            tickets={tickets}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
