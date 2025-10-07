import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface CustomerTicket {
  id: string;
  customer_id: string;
  ticket_id: string;
  customer_name: string;
  customer_email: string;
  customer_age?: number;
  customer_gender?: string;
  product_purchased?: string;
  date_of_purchase?: string;
  ticket_type: string;
  ticket_subject: string;
  ticket_description?: string;
  ticket_status: string;
  resolution?: string;
  ticket_priority?: string;
  chat_medium?: string;
  first_response_time_hrs?: number;
  customer_satisfaction_rating?: number;
  actual_resolution_time_hrs?: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardMetrics {
  avgResolutionTime: number;
  firstContactResolution: number;
  totalTickets: number;
  avgSatisfactionRating: number;
  dpmo: number;
  sigmaLevel: number;
  yield: number;
  slaAdherence: number;
}

export const useDashboardData = () => {
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);

  const fetchTickets = async () => {
    try {
      console.log('Fetching tickets from database...');
      
      // First, get the total count
      const { count, error: countError } = await supabase
        .from('customer_tickets')
        .select('*', { count: 'exact', head: true });
      
      if (countError) {
        console.warn('Could not get count:', countError);
      } else {
        console.log(`Total records in database: ${count}`);
      }
      
      // Fetch ALL records without arbitrary limits
      const { data, error } = await supabase
        .from('customer_tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const ticketData = data || [];
      setTickets(ticketData);
      
      console.log(`✅ Successfully fetched ${ticketData.length} tickets from database`);
      
      // Verify data consistency
      if (count && count === ticketData.length) {
        console.log(`✅ Perfect match: Database contains ${count} records, fetched ${ticketData.length}`);
      } else if (count && ticketData.length < count) {
        console.warn(`⚠️ Data mismatch: Database has ${count} records but only fetched ${ticketData.length}`);
      }
      
      console.log('Sample ticket data:', ticketData.slice(0, 2));
      
      // Log key fields for debugging
      if (ticketData.length > 0) {
        const sampleTicket = ticketData[0];
        console.log('Sample ticket fields:', {
          ticket_id: sampleTicket.ticket_id,
          customer_name: sampleTicket.customer_name,
          ticket_type: sampleTicket.ticket_type,
          actual_resolution_time_hrs: sampleTicket.actual_resolution_time_hrs,
          customer_satisfaction_rating: sampleTicket.customer_satisfaction_rating,
          created_at: sampleTicket.created_at
        });
      }
      
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast({
        title: "Database Error",
        description: "Failed to fetch ticket data from database",
        variant: "destructive"
      });
    }
  };

  const calculateMetrics = (ticketData: CustomerTicket[]): DashboardMetrics => {
    if (ticketData.length === 0) {
      return {
        avgResolutionTime: 0,
        firstContactResolution: 0,
        totalTickets: 0,
        avgSatisfactionRating: 0,
        dpmo: 0,
        sigmaLevel: 0,
        yield: 0,
        slaAdherence: 0
      };
    }

    // Calculate average resolution time
    const resolvedTickets = ticketData.filter(t => t.actual_resolution_time_hrs && t.actual_resolution_time_hrs > 0);
    const avgResolutionTime = resolvedTickets.length > 0 
      ? resolvedTickets.reduce((sum, t) => sum + (t.actual_resolution_time_hrs || 0), 0) / resolvedTickets.length
      : 0;

    // Calculate First Contact Resolution (assuming resolved tickets with response time <= 2 hours)
    const fcrTickets = resolvedTickets.filter(t => (t.first_response_time_hrs || 0) <= 2);
    const firstContactResolution = resolvedTickets.length > 0 ? (fcrTickets.length / resolvedTickets.length) * 100 : 0;

    // Calculate average satisfaction rating
    const ratedTickets = ticketData.filter(t => t.customer_satisfaction_rating && t.customer_satisfaction_rating > 0);
    const avgSatisfactionRating = ratedTickets.length > 0
      ? ratedTickets.reduce((sum, t) => sum + (t.customer_satisfaction_rating || 0), 0) / ratedTickets.length
      : 0;

    // Calculate DPMO (defects per million opportunities)
    // Define defect as resolution time > 24 hours or satisfaction rating < 3
    const defects = ticketData.filter(t => 
      (t.actual_resolution_time_hrs && t.actual_resolution_time_hrs > 24) ||
      (t.customer_satisfaction_rating && t.customer_satisfaction_rating < 3)
    ).length;
    
    const opportunities = ticketData.length;
    const dpmo = opportunities > 0 ? (defects / opportunities) * 1000000 : 0;

    // Calculate Sigma Level from DPMO
    const yield_percentage = ((opportunities - defects) / opportunities) * 100;
    let sigmaLevel = 0;
    if (dpmo <= 3.4) sigmaLevel = 6.0;
    else if (dpmo <= 233) sigmaLevel = 5.0;
    else if (dpmo <= 6210) sigmaLevel = 4.0;
    else if (dpmo <= 66807) sigmaLevel = 3.0;
    else if (dpmo <= 308537) sigmaLevel = 2.0;
    else sigmaLevel = 1.0;

    // Calculate SLA adherence (assuming SLA is 24 hours)
    const slaCompliantTickets = resolvedTickets.filter(t => (t.actual_resolution_time_hrs || 0) <= 24);
    const slaAdherence = resolvedTickets.length > 0 ? (slaCompliantTickets.length / resolvedTickets.length) * 100 : 0;

    return {
      avgResolutionTime,
      firstContactResolution,
      totalTickets: ticketData.length,
      avgSatisfactionRating,
      dpmo,
      sigmaLevel,
      yield: yield_percentage,
      slaAdherence
    };
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchTickets();
      setLoading(false);
    };

    loadData();
  }, []);

  useEffect(() => {
    if (tickets.length > 0) {
      const calculatedMetrics = calculateMetrics(tickets);
      setMetrics(calculatedMetrics);
      console.log(`✅ Calculated metrics for ${tickets.length} tickets:`);
      console.log('Metrics summary:', {
        avgResolutionTime: calculatedMetrics.avgResolutionTime.toFixed(2),
        totalTickets: calculatedMetrics.totalTickets,
        sigmaLevel: calculatedMetrics.sigmaLevel.toFixed(2),
        dpmo: Math.round(calculatedMetrics.dpmo),
        slaAdherence: calculatedMetrics.slaAdherence.toFixed(1) + '%'
      });
    } else {
      setMetrics(null);
      console.log('❌ No tickets available, metrics set to null');
    }
  }, [tickets]);

  const uploadCSV = async (csvData: any[]) => {
    try {
      console.log(`Starting CSV upload process with ${csvData.length} rows`);
      
      // Deduplicate by ticket_id within the same file (last one wins)
      const dedupedMap: Record<string, any> = {};
      for (const row of csvData) {
        if (row && row.ticket_id) dedupedMap[row.ticket_id] = row;
      }
      const payload = Object.values(dedupedMap).map((row: any) => ({
        ...row,
        // Ensure correct nullability for timestamp column
        date_of_purchase: row.date_of_purchase || null,
      }));
      
      console.log(`Processed ${payload.length} unique tickets for upload`);
      
      // CLEAR ALL EXISTING DATA FIRST - Fresh start with only current upload
      console.log('🗑️ Clearing existing data from database...');
      const { error: deleteError } = await supabase
        .from('customer_tickets')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all records
      
      if (deleteError) {
        console.warn('Warning: Could not clear existing data:', deleteError);
      } else {
        console.log('✅ Successfully cleared all existing data');
      }
      
      // Insert ONLY the new data
      console.log(`📤 Uploading ${payload.length} new records...`);
      const { data: uploadedData, error } = await supabase
        .from('customer_tickets')
        .insert(payload) // Use insert instead of upsert for fresh data
        .select('*');

      if (error) throw error;
      
      console.log(`✅ Database upload successful: ${uploadedData?.length || payload.length} records processed`);

      // Immediately refresh data from database to ensure consistency
      console.log('🔄 Refreshing data from database...');
      await fetchTickets();
      
      setLastError(null);
      
      toast({
        title: 'Success - Fresh Data Loaded!',
        description: `Successfully uploaded ${payload.length} tickets! Old data cleared, dashboard shows only your current data.`,
        duration: 5000,
      });
      
      console.log('✅ CSV upload and data refresh completed successfully');
    } catch (error) {
      console.error('Error uploading CSV:', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      setLastError(message);
      toast({
        title: 'Upload Failed',
        description: `Failed to upload CSV data: ${message}`,
        variant: 'destructive',
        duration: 7000,
      });
    }
  };

  return {
    tickets,
    metrics,
    loading,
    uploadCSV,
    refreshData: fetchTickets,
    lastError,
  };
};