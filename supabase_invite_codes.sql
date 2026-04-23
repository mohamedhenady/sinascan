-- Create invite codes table
CREATE TABLE IF NOT EXISTS public.invite_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    used_by_device TEXT,
    used_at TIMESTAMP WITH TIME ZONE
);

-- Policy to allow checking codes
ALTER TABLE public.invite_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anyone to check codes" ON public.invite_codes FOR SELECT USING (true);
CREATE POLICY "Allow device to update used code" ON public.invite_codes FOR UPDATE USING (is_used = false);
CREATE POLICY "Allow admin to insert codes" ON public.invite_codes FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow admin to delete codes" ON public.invite_codes FOR DELETE USING (true);

-- Function to use an invite code
-- You can run this in the SQL editor:
-- INSERT INTO public.invite_codes (code) VALUES ('START3');
