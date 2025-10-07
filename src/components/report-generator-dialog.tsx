import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  FileDown, 
  FileText, 
  Download, 
  Printer,
  CheckCircle,
  AlertCircle 
} from 'lucide-react';
import { ReportGenerator, ReportData } from '@/services/report-generator';
import { DashboardMetrics, CustomerTicket } from '@/hooks/use-dashboard-data';
import { toast } from '@/hooks/use-toast';

interface ReportGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  aiSuggestions: string;
  metrics: DashboardMetrics;
  tickets: CustomerTicket[];
}

export const ReportGeneratorDialog: React.FC<ReportGeneratorDialogProps> = ({
  open,
  onOpenChange,
  aiSuggestions,
  metrics,
  tickets
}) => {
  const [reportTitle, setReportTitle] = useState(
    `Six Sigma Process Improvement Report - ${new Date().toLocaleDateString()}`
  );
  const [reportFormat, setReportFormat] = useState<'html' | 'markdown' | 'pdf'>('html');
  const [customFilename, setCustomFilename] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true);

      const reportData: ReportData = {
        aiSuggestions: aiSuggestions + (nextSteps ? `

## Manual Next Steps

${nextSteps}` : ''),
        metrics,
        tickets,
        generatedAt: new Date().toISOString(),
        reportTitle
      };

      const filename = customFilename || `six-sigma-report-${Date.now()}`;

      switch (reportFormat) {
        case 'html':
          await ReportGenerator.downloadHTMLReport(reportData, `${filename}.html`);
          break;
        case 'markdown':
          await ReportGenerator.downloadMarkdownReport(reportData, `${filename}.md`);
          break;
        case 'pdf':
          await ReportGenerator.downloadPDFReport(reportData, `${filename}.pdf`);
          break;
      }

      toast({
        title: 'Report Generated Successfully',
        description: `${reportFormat.toUpperCase()} report has been downloaded`,
        duration: 4000
      });

      onOpenChange(false);
    } catch (error) {
      console.error('Report generation failed:', error);
      toast({
        title: 'Report Generation Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const getFormatDescription = (format: string) => {
    switch (format) {
      case 'html':
        return 'Interactive web format with styling and charts';
      case 'markdown':
        return 'Plain text format compatible with documentation systems';
      case 'pdf':
        return 'Print-ready format (opens browser print dialog)';
      default:
        return '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileDown className="h-5 w-5" />
            Generate Formal Report
          </DialogTitle>
          <DialogDescription>
            Compile AI suggestions and process metrics into a professional improvement report
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Report Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Report Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="reportTitle">Report Title</Label>
                <Input
                  id="reportTitle"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="Enter report title"
                />
              </div>

              <div>
                <Label htmlFor="filename">Custom Filename (optional)</Label>
                <Input
                  id="filename"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="Leave empty for auto-generated filename"
                />
              </div>

              <div>
                <Label htmlFor="format">Report Format</Label>
                <Select value={reportFormat} onValueChange={(value: 'html' | 'markdown' | 'pdf') => setReportFormat(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="html">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        HTML Report
                      </div>
                    </SelectItem>
                    <SelectItem value="markdown">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Markdown Report
                      </div>
                    </SelectItem>
                    <SelectItem value="pdf">
                      <div className="flex items-center gap-2">
                        <Printer className="h-4 w-4" />
                        PDF Report
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground mt-1">
                  {getFormatDescription(reportFormat)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Report Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Report Content Preview</CardTitle>
              <CardDescription>
                Review what will be included in your report
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span className="text-sm">AI Recommendations</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span className="text-sm">Process KPIs</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span className="text-sm">Executive Summary</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-warning" />
                  <span className="text-sm">Manual Next Steps</span>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="font-semibold">{metrics.sigmaLevel.toFixed(2)}σ</div>
                  <div className="text-muted-foreground">Sigma Level</div>
                </div>
                <div>
                  <div className="font-semibold">{metrics.totalTickets.toLocaleString()}</div>
                  <div className="text-muted-foreground">Total Tickets</div>
                </div>
                <div>
                  <div className="font-semibold">{metrics.avgResolutionTime.toFixed(1)}h</div>
                  <div className="text-muted-foreground">Avg Resolution</div>
                </div>
                <div>
                  <div className="font-semibold">{metrics.slaAdherence.toFixed(1)}%</div>
                  <div className="text-muted-foreground">SLA Adherence</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps Input */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Manual Next Steps</CardTitle>
              <CardDescription>
                Add specific action items and next steps for your team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="Enter specific next steps, action items, responsibilities, timelines, etc."
                rows={6}
                className="resize-none"
              />
              <p className="text-sm text-muted-foreground mt-2">
                This section will be added to your report for manual completion by your team.
              </p>
            </CardContent>
          </Card>

          {/* Generate Button */}
          <div className="flex justify-between items-center pt-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {reportFormat.toUpperCase()} Format
              </Badge>
              <span className="text-sm text-muted-foreground">
                Ready to generate report
              </span>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isGenerating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleGenerateReport}
                disabled={isGenerating || !reportTitle.trim()}
                className="bg-gradient-to-r from-primary to-primary-glow"
              >
                {isGenerating ? (
                  <>
                    <Download className="h-4 w-4 mr-2 animate-pulse" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Generate & Download Report
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};