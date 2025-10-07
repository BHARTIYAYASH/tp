import React, { useRef } from 'react';
import { parse, isValid } from 'date-fns';
import Papa from 'papaparse';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileText } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface CSVUploadProps {
  onUpload: (data: any[]) => void;
}

export const CSVUpload: React.FC<CSVUploadProps> = ({ onUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV file",
        variant: "destructive"
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text || text.trim().length === 0) {
          toast({
            title: "Empty File",
            description: "The CSV file appears to be empty",
            variant: "destructive"
          });
          return;
        }

        // Better CSV parsing - handle quoted values and commas within quotes
        const parseCSVLine = (line: string) => {
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim().replace(/^"|"$/g, ''));
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim().replace(/^"|"$/g, ''));
          return values;
        };

        // Flexible date parser supporting multiple common formats
        const parseDateFlexible = (input: string): string | null => {
          const raw = input?.trim();
          if (!raw) return null;
          const candidates = [
            'yyyy-MM-dd',
            'dd-MM-yyyy',
            'MM-dd-yyyy',
            'MM/dd/yyyy',
            'dd/MM/yyyy',
            'yyyy/MM/dd',
            'dd-MMM-yyyy',
            'dd.MM.yyyy',
            'd-MMM-yyyy',
            'd/M/yyyy',
            'M/d/yyyy',
            'dd MMM yyyy',
            'MMM d, yyyy'
          ];
          for (const fmt of candidates) {
            const dt = parse(raw, fmt, new Date());
            if (isValid(dt)) return dt.toISOString();
          }
          // Fallback: Date constructor
          const d = new Date(raw);
          return isValid(d) ? d.toISOString() : null;
        };

        // Use PapaParse for robust CSV parsing
        const result = Papa.parse(text, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: false,
          transformHeader: (h) => h?.toLowerCase().trim().replace(/['"]/g, '').replace(/[\s-]+/g, '_'),
        });

        if (result.errors && result.errors.length > 0) {
          console.warn('CSV parse warnings:', result.errors);
        }

        const rows = (result.data as any[]).filter(r => r && Object.keys(r).length > 0);
        if (rows.length === 0) {
          toast({
            title: 'Invalid CSV',
            description: 'No data rows detected in the CSV',
            variant: 'destructive',
          });
          return;
        }

        const normalize = (s?: string) => s?.toLowerCase().trim().replace(/[\s-]+/g, '_') || '';
        const getVal = (row: any, ...keys: string[]) => {
          for (const key of keys) {
            const k = normalize(key);
            const candidates = [k, k.replace(/_/g, ''), key];
            for (const c of candidates) {
              const v = row[c];
              if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
            }
          }
          return '';
        };
        const toInt = (v: string) => (v ? parseInt(v) : null);
        const toFloat = (v: string) => (v ? parseFloat(v) : null);

        // Parse durations from strings like "1d 3h 20m", "5:30", "36h", "2.5h"
        const parseDurationToHours = (input: string): number | null => {
          if (!input) return null;
          const raw = input.trim().toLowerCase();
          // HH:MM format
          const hhmm = raw.match(/^(\d{1,3}):(\d{2})$/);
          if (hhmm) {
            const h = parseInt(hhmm[1]);
            const m = parseInt(hhmm[2]);
            return h + m / 60;
          }
          // Xd Yh Zm
          let total = 0;
          const dayMatch = raw.match(/(\d+(?:\.\d+)?)\s*d/);
          const hourMatch = raw.match(/(\d+(?:\.\d+)?)\s*h/);
          const minMatch = raw.match(/(\d+(?:\.\d+)?)\s*m/);
          if (dayMatch || hourMatch || minMatch) {
            if (dayMatch) total += parseFloat(dayMatch[1]) * 24;
            if (hourMatch) total += parseFloat(hourMatch[1]);
            if (minMatch) total += parseFloat(minMatch[1]) / 60;
            return total;
          }
          // Plain number possibly with unit
          const num = raw.match(/^(\d+(?:\.\d+)?)(\s*[a-z]+)?$/i);
          if (num) {
            const value = parseFloat(num[1]);
            const unit = (num[2] || 'h').trim();
            if (unit.startsWith('h')) return value;
            if (unit.startsWith('d')) return value * 24;
            if (unit.startsWith('m')) return value / 60;
            return value; // assume hours
          }
          return null;
        };

        const data = rows.map((row, index) => {
          const rowData: any = {};

          rowData.customer_id = getVal(row, 'customer_id', 'customerid');
          rowData.ticket_id = getVal(row, 'ticket_id', 'ticketid', 'ticket');
          rowData.customer_name = getVal(row, 'customer_name', 'customername');
          rowData.customer_email = getVal(row, 'customer_email', 'customeremail');
          rowData.customer_age = toInt(getVal(row, 'customer_age', 'customerage'));
          rowData.customer_gender = getVal(row, 'customer_gender', 'customergender');
          rowData.product_purchased = getVal(row, 'product_purchased', 'productpurchased');
          rowData.date_of_purchase = parseDateFlexible(
            getVal(row, 'date_of_purchase', 'dateofpurchase', 'date of purchase')
          );
          rowData.ticket_type = getVal(row, 'ticket_type', 'tickettype') || 'General';
          rowData.ticket_subject = getVal(row, 'ticket_subject', 'ticketsubject') || 'No Subject';
          rowData.ticket_description = getVal(row, 'ticket_description', 'ticketdescription', 'description');
          rowData.ticket_status = getVal(row, 'ticket_status', 'ticketstatus') || 'Open';
          rowData.resolution = getVal(row, 'resolution');
          rowData.ticket_priority = getVal(row, 'ticket_priority', 'ticketpriority');
          rowData.chat_medium = getVal(row, 'chat_medium', 'chat', 'chatmedium');
          const frtRaw = getVal(row, 'first_response_time_hrs', 'first_response_time', 'first response time', 'frt');
          rowData.first_response_time_hrs = toFloat(frtRaw) ?? parseDurationToHours(frtRaw);
          rowData.customer_satisfaction_rating = toInt(getVal(row, 'customer_satisfaction_rating'));
          const artRaw = getVal(
            row,
            'actual_resolution_time_hrs',
            'actual_resolution_time',
            'actual resolution time hrs',
            'time_to_resolution',
            'ttr',
            'resolution_time',
          );
          rowData.actual_resolution_time_hrs = toFloat(artRaw) ?? parseDurationToHours(artRaw);

          // timestamps
          const createdAtRaw = getVal(row, 'created_at', 'createdat', 'ticket_created_at', 'ticket_created');
          const updatedAtRaw = getVal(row, 'updated_at', 'updatedat', 'ticket_updated_at', 'ticket_updated');
          rowData.created_at = parseDateFlexible(createdAtRaw) || new Date().toISOString();
          rowData.updated_at = parseDateFlexible(updatedAtRaw) || rowData.created_at;

          // Ensure required fields have defaults
          if (!rowData.customer_id)
            rowData.customer_id = `CUST_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          if (!rowData.ticket_id)
            rowData.ticket_id = `TIK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          if (!rowData.customer_name) rowData.customer_name = 'Unknown Customer';
          if (!rowData.customer_email) rowData.customer_email = 'unknown@example.com';
          if (!rowData.ticket_type) rowData.ticket_type = 'General';
          if (!rowData.ticket_subject) rowData.ticket_subject = 'No Subject';
          if (!rowData.ticket_status) rowData.ticket_status = 'Open';

          return rowData;
        });

        // Validation: ensure key analytical fields exist in at least some rows
        const hasResolution = data.some((r: any) => typeof r.actual_resolution_time_hrs === 'number');
        if (!hasResolution) {
          toast({
            title: 'Missing Field',
            description: 'Expected a resolution time column (e.g., Time to Resolution). Parsed none.',
            variant: 'destructive',
          });
        }

        onUpload(data);
        
        console.log(`✅ CSV Upload completed successfully:`);
        console.log(`- Parsed ${data.length} rows`);
        console.log(`- Sample data:`, data.slice(0, 2));
        
        // Show detailed success message
        toast({
          title: "CSV Upload Successful!",
          description: `Parsed ${data.length} customer service tickets. Processing upload to database...`,
          duration: 3000,
        });
        
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (error) {
        console.error('Error parsing CSV:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown parsing error';
        toast({
          title: "CSV Parsing Error",
          description: `Failed to parse CSV file: ${errorMessage}`,
          variant: "destructive"
        });
      }
    };

    reader.readAsText(file);
  };

  return (
    <Card className="border-dashed border-2 border-muted-foreground/25 hover:border-primary/50 transition-colors">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <FileText className="h-5 w-5" />
          Upload Customer Service Data
        </CardTitle>
        <CardDescription>
          Upload a CSV file containing your customer service tickets and metrics
        </CardDescription>
      </CardHeader>
      <CardContent className="text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          className="hidden"
        />
        <Button 
          onClick={() => fileInputRef.current?.click()}
          className="bg-gradient-to-r from-primary to-primary-glow hover:opacity-90 transition-opacity"
        >
          <Upload className="h-4 w-4 mr-2" />
          Choose CSV File
        </Button>
        <p className="text-sm text-muted-foreground mt-4">
          Expected columns: Customer ID, Ticket ID, Customer Name, Customer Email, Ticket Type, 
          Ticket Subject, Ticket Status, Resolution Time (hrs), Customer Satisfaction Rating, etc.
        </p>
      </CardContent>
    </Card>
  );
};