-- Create customer service tickets table for CareTime dashboard
CREATE TABLE public.customer_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id TEXT NOT NULL,
  ticket_id TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_age INTEGER,
  customer_gender TEXT,
  product_purchased TEXT,
  date_of_purchase TIMESTAMP WITH TIME ZONE,
  ticket_type TEXT NOT NULL,
  ticket_subject TEXT NOT NULL,
  ticket_description TEXT,
  ticket_status TEXT NOT NULL,
  resolution TEXT,
  ticket_priority TEXT,
  chat_medium TEXT,
  first_response_time_hrs DECIMAL,
  customer_satisfaction_rating INTEGER,
  actual_resolution_time_hrs DECIMAL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.customer_tickets ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations for now (no auth required)
CREATE POLICY "Allow all operations on customer_tickets" 
ON public.customer_tickets 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create index for better performance
CREATE INDEX idx_customer_tickets_ticket_id ON public.customer_tickets(ticket_id);
CREATE INDEX idx_customer_tickets_status ON public.customer_tickets(ticket_status);
CREATE INDEX idx_customer_tickets_created_at ON public.customer_tickets(created_at);
CREATE INDEX idx_customer_tickets_resolution_time ON public.customer_tickets(actual_resolution_time_hrs);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_customer_tickets_updated_at
  BEFORE UPDATE ON public.customer_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create table for storing dashboard metrics cache
CREATE TABLE public.dashboard_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_name TEXT NOT NULL,
  metric_value DECIMAL NOT NULL,
  metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(metric_name, metric_date)
);

-- Enable RLS for dashboard metrics
ALTER TABLE public.dashboard_metrics ENABLE ROW LEVEL SECURITY;

-- Create policy for dashboard metrics
CREATE POLICY "Allow all operations on dashboard_metrics" 
ON public.dashboard_metrics 
FOR ALL 
USING (true)
WITH CHECK (true);