import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { CustomerTicket } from '@/hooks/use-dashboard-data';

interface ControlChartsProps {
  tickets: CustomerTicket[];
}

export const ControlCharts: React.FC<ControlChartsProps> = ({ tickets }) => {
  // Prepare control chart data for resolution time
  const resolutionTimeData = tickets
    .filter(t => t.actual_resolution_time_hrs && t.created_at)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((ticket, index) => ({
      index: index + 1,
      resolutionTime: ticket.actual_resolution_time_hrs,
      date: new Date(ticket.created_at).toLocaleDateString()
    }));

  // Calculate control limits for resolution time
  const resolutionTimes = resolutionTimeData.map(d => d.resolutionTime);
  const avgResolutionTime = resolutionTimes.reduce((sum, time) => sum + time, 0) / resolutionTimes.length;
  
  // Calculate standard deviation
  const variance = resolutionTimes.reduce((sum, time) => sum + Math.pow(time - avgResolutionTime, 2), 0) / resolutionTimes.length;
  const stdDev = Math.sqrt(variance);
  
  const upperControlLimit = avgResolutionTime + (3 * stdDev);
  const lowerControlLimit = Math.max(0, avgResolutionTime - (3 * stdDev));

  // Prepare satisfaction rate control chart
  const satisfactionData = tickets
    .filter(t => t.customer_satisfaction_rating && t.created_at)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .reduce((acc, ticket, index) => {
      const weekNumber = Math.floor(index / 7); // Group by weeks
      if (!acc[weekNumber]) {
        acc[weekNumber] = {
          week: weekNumber + 1,
          totalRatings: 0,
          satisfactoryCount: 0,
          satisfactionRate: 0
        };
      }
      acc[weekNumber].totalRatings += 1;
      if (ticket.customer_satisfaction_rating >= 4) {
        acc[weekNumber].satisfactoryCount += 1;
      }
      acc[weekNumber].satisfactionRate = (acc[weekNumber].satisfactoryCount / acc[weekNumber].totalRatings) * 100;
      return acc;
    }, {} as Record<number, any>);

  const satisfactionRateData = Object.values(satisfactionData);
  
  // Calculate control limits for satisfaction rate (p-chart)
  const avgSatisfactionRate = satisfactionRateData.reduce((sum: number, item: any) => sum + item.satisfactionRate, 0) / satisfactionRateData.length;
  const avgP = avgSatisfactionRate / 100;
  const avgN = satisfactionRateData.reduce((sum: number, item: any) => sum + item.totalRatings, 0) / satisfactionRateData.length;
  
  const satisfactionStdDev = Math.sqrt((avgP * (1 - avgP)) / avgN) * 100;
  const satisfactionUCL = avgSatisfactionRate + (3 * satisfactionStdDev);
  const satisfactionLCL = Math.max(0, avgSatisfactionRate - (3 * satisfactionStdDev));

  return (
    <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
      {/* X-Bar Chart for Resolution Time */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Resolution Time Control Chart (X-Bar)</CardTitle>
          <CardDescription>
            Statistical process control for resolution time stability
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={resolutionTimeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="index" />
              <YAxis />
              <Tooltip 
                labelFormatter={(value) => `Sample #${value}`}
                formatter={(value: number, name: string) => [
                  `${value.toFixed(2)} hrs`,
                  'Resolution Time'
                ]}
              />
              
              {/* Control Lines */}
              <ReferenceLine 
                y={upperControlLimit} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="5 5"
                label={{ value: `UCL: ${upperControlLimit.toFixed(1)}h`, position: "left" }}
              />
              <ReferenceLine 
                y={avgResolutionTime} 
                stroke="hsl(var(--success))" 
                strokeDasharray="5 5"
                label={{ value: `CL: ${avgResolutionTime.toFixed(1)}h`, position: "left" }}
              />
              <ReferenceLine 
                y={lowerControlLimit} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="5 5"
                label={{ value: `LCL: ${lowerControlLimit.toFixed(1)}h`, position: "left" }}
              />
              
              <Line 
                type="monotone" 
                dataKey="resolutionTime" 
                stroke="hsl(var(--chart-1))" 
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Process Mean:</span>
              <span className="font-semibold">{avgResolutionTime.toFixed(2)} hrs</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Standard Deviation:</span>
              <span className="font-semibold">{stdDev.toFixed(2)} hrs</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Control Limits:</span>
              <span className="font-semibold">{lowerControlLimit.toFixed(1)} - {upperControlLimit.toFixed(1)} hrs</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* P-Chart for Customer Satisfaction */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Customer Satisfaction Control Chart (P-Chart)</CardTitle>
          <CardDescription>
            Proportion of satisfied customers (rating ≥ 4) by week
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={satisfactionRateData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis domain={[0, 100]} />
              <Tooltip 
                formatter={(value: number, name: string) => [
                  `${value.toFixed(1)}%`,
                  'Satisfaction Rate'
                ]}
              />
              
              {/* Control Lines */}
              <ReferenceLine 
                y={satisfactionUCL} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="5 5"
                label={{ value: `UCL: ${satisfactionUCL.toFixed(1)}%`, position: "left" }}
              />
              <ReferenceLine 
                y={avgSatisfactionRate} 
                stroke="hsl(var(--success))" 
                strokeDasharray="5 5"
                label={{ value: `CL: ${avgSatisfactionRate.toFixed(1)}%`, position: "left" }}
              />
              <ReferenceLine 
                y={satisfactionLCL} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="5 5"
                label={{ value: `LCL: ${satisfactionLCL.toFixed(1)}%`, position: "left" }}
              />
              
              <Line 
                type="monotone" 
                dataKey="satisfactionRate" 
                stroke="hsl(var(--chart-4))" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Average Satisfaction Rate:</span>
              <span className="font-semibold">{avgSatisfactionRate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Sample Size (Avg):</span>
              <span className="font-semibold">{avgN.toFixed(0)} tickets/week</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Control Limits:</span>
              <span className="font-semibold">{satisfactionLCL.toFixed(1)}% - {satisfactionUCL.toFixed(1)}%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Process Capability Analysis */}
      <Card className="shadow-lg col-span-full">
        <CardHeader>
          <CardTitle>Process Capability Analysis</CardTitle>
          <CardDescription>
            Histogram of resolution times with specification limits
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <h4 className="font-semibold">Process Statistics</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Mean (μ):</span>
                  <span>{avgResolutionTime.toFixed(2)} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>Std Dev (σ):</span>
                  <span>{stdDev.toFixed(2)} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>Min:</span>
                  <span>{Math.min(...resolutionTimes).toFixed(2)} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>Max:</span>
                  <span>{Math.max(...resolutionTimes).toFixed(2)} hrs</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold">Specification Limits</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Target:</span>
                  <span>≤ 24 hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>USL:</span>
                  <span>24 hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>LSL:</span>
                  <span>0 hrs</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold">Capability Indices</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Cp:</span>
                  <span>{((24 - 0) / (6 * stdDev)).toFixed(3)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cpk:</span>
                  <span>{Math.min((24 - avgResolutionTime) / (3 * stdDev), (avgResolutionTime - 0) / (3 * stdDev)).toFixed(3)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pp:</span>
                  <span>{((24 - 0) / (6 * stdDev)).toFixed(3)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ppk:</span>
                  <span>{Math.min((24 - avgResolutionTime) / (3 * stdDev), (avgResolutionTime - 0) / (3 * stdDev)).toFixed(3)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};