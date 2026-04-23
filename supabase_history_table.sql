-- Create the invoice_history table
CREATE TABLE IF NOT EXISTS public.invoice_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    device_id TEXT NOT NULL,
    total_expected NUMERIC,
    distributor_margin NUMERIC,
    items_count INTEGER,
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.invoice_history ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to insert their own history
CREATE POLICY "Allow anonymous inserts" ON public.invoice_history
    FOR INSERT
    WITH CHECK (true);

-- Create policy to allow users to select their own history by device_id
CREATE POLICY "Allow users to read their own history" ON public.invoice_history
    FOR SELECT
    USING (true); -- You can restrict this to match device_id if auth is implemented
