import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter, ComposedChart, Legend } from 'recharts';
import { CustomerTicket } from '@/hooks/use-dashboard-data';

interface DashboardChartsProps {
  tickets: CustomerTicket[];
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({ tickets }) => {
  // Prepare data for charts
  const ticketsByChannel = tickets.reduce((acc, ticket) => {
    const channel = ticket.chat_medium || 'Unknown';
    acc[channel] = (acc[channel] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const channelData = Object.entries(ticketsByChannel).map(([channel, count]) => ({
    channel,
    count
  }));

  const ticketsByType = tickets.reduce((acc, ticket) => {
    const type = ticket.ticket_type || 'Unknown';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const typeData = Object.entries(ticketsByType).map(([type, count]) => ({
    type,
    count
  }));

  const ticketsByStatus = tickets.reduce((acc, ticket) => {
    const status = ticket.ticket_status || 'Unknown';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusData = Object.entries(ticketsByStatus).map(([status, count]) => ({
    status,
    count
  }));

  // Pareto: categories by type sorted with cumulative percentage
  const paretoRaw = Object.entries(ticketsByType)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const totalPareto = paretoRaw.reduce((s, x) => s + x.value, 0) || 1;
  let cumul = 0;
  const paretoData = paretoRaw.map((x) => {
    cumul += x.value;
    return {
      type: x.name,
      count: x.value,
      cumulative: (cumul / totalPareto) * 100,
    };
  });

  // Histogram: resolution time hrs binned
  const resolution = tickets
    .map(t => t.actual_resolution_time_hrs)
    .filter((v): v is number => typeof v === 'number' && isFinite(v));
  const minR = resolution.length ? Math.min(...resolution) : 0;
  const maxR = resolution.length ? Math.max(...resolution) : 0;
  const binCount = 10;
  const binSize = resolution.length ? Math.max((maxR - minR) / binCount, 1) : 1;
  const bins = Array.from({ length: binCount }, (_, i) => ({
    bin: `${(minR + i * binSize).toFixed(0)}-${(minR + (i + 1) * binSize).toFixed(0)}`,
    from: minR + i * binSize,
    to: minR + (i + 1) * binSize,
    count: 0,
  }));
  for (const v of resolution) {
    const idx = Math.min(Math.floor((v - minR) / binSize), binCount - 1);
    bins[idx].count += 1;
  }

  // Resolution time vs Satisfaction scatter plot
  const scatterData = tickets
    .filter(t => t.actual_resolution_time_hrs && t.customer_satisfaction_rating)
    .map(t => ({
      resolutionTime: t.actual_resolution_time_hrs,
      satisfaction: t.customer_satisfaction_rating
    }));

  // Time series data for trends
  const timeSeriesData = tickets
    .filter(t => t.created_at)
    .reduce((acc, ticket) => {
      const date = new Date(ticket.created_at).toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, tickets: 0, avgResolution: 0, totalResolution: 0, resolvedCount: 0 };
      }
      acc[date].tickets += 1;
      if (ticket.actual_resolution_time_hrs) {
        acc[date].totalResolution += ticket.actual_resolution_time_hrs;
        acc[date].resolvedCount += 1;
        acc[date].avgResolution = acc[date].totalResolution / acc[date].resolvedCount;
      }
      return acc;
    }, {} as Record<string, any>);

  const trendData = Object.values(timeSeriesData)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-30); // Last 30 days

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))', 'hsl(var(--chart-6))'];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Tickets by Channel */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Tickets by Channel</CardTitle>
          <CardDescription>Distribution of customer service channels</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={channelData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="channel" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(var(--chart-1))" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tickets by Type */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Tickets by Type</CardTitle>
          <CardDescription>Categories of customer issues</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={typeData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              >
                {typeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tickets by Status */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Tickets by Status</CardTitle>
          <CardDescription>Current status distribution</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(var(--chart-3))" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Pareto of Ticket Types */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Pareto: Ticket Types</CardTitle>
          <CardDescription>80/20 view of issue categories</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={paretoData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="type" interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="count" fill="hsl(var(--chart-6))" name="Count" />
              <Line yAxisId="right" type="monotone" dataKey="cumulative" stroke="hsl(var(--primary))" strokeWidth={2} name="Cumulative %" />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Resolution Time vs Satisfaction */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Resolution Time vs Customer Satisfaction</CardTitle>
          <CardDescription>Correlation between response time and satisfaction</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart data={scatterData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                type="number" 
                dataKey="resolutionTime" 
                name="Resolution Time (hrs)" 
                domain={['dataMin', 'dataMax']}
              />
              <YAxis 
                type="number" 
                dataKey="satisfaction" 
                name="Satisfaction Rating" 
                domain={[1, 5]}
              />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Scatter 
                name="Tickets" 
                dataKey="satisfaction" 
                fill="hsl(var(--chart-4))" 
              />
            </ScatterChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Ticket Volume Trend */}
      <Card className="shadow-lg col-span-full">
        <CardHeader>
          <CardTitle>Ticket Volume & Resolution Time Trends</CardTitle>
          <CardDescription>Daily ticket volume and average resolution time (last 30 days)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Bar yAxisId="left" dataKey="tickets" fill="hsl(var(--chart-2))" name="Daily Tickets" />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="avgResolution" 
                stroke="hsl(var(--chart-5))" 
                strokeWidth={2}
                name="Avg Resolution Time (hrs)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Histogram of Resolution Times */}
      <Card className="shadow-lg col-span-full">
        <CardHeader>
          <CardTitle>Resolution Time Distribution</CardTitle>
          <CardDescription>Histogram of Actual Resolution Time (hrs)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bins}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="bin" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(var(--chart-2))" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};