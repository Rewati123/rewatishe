-- Create OTP table for Twilio-based phone number verification
-- This table stores temporary OTP codes for phone verification

CREATE TABLE public.phone_otp (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number VARCHAR(20) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '10 minutes') NOT NULL,
  verified BOOLEAN DEFAULT false NOT NULL,
  attempts INTEGER DEFAULT 0 NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_phone_number CHECK (phone_number ~ '^\+[1-9]\d{1,14}$'),
  CONSTRAINT valid_otp_code CHECK (otp_code ~ '^\d{6}$'),
  CONSTRAINT max_attempts CHECK (attempts <= 5)
);

-- Create indexes for better performance
CREATE INDEX idx_phone_otp_phone_number ON public.phone_otp(phone_number);
CREATE INDEX idx_phone_otp_user_id ON public.phone_otp(user_id);
CREATE INDEX idx_phone_otp_created_at ON public.phone_otp(created_at);
CREATE INDEX idx_phone_otp_expires_at ON public.phone_otp(expires_at);
CREATE INDEX idx_phone_otp_verified ON public.phone_otp(verified);

-- Enable Row Level Security (RLS)
ALTER TABLE public.phone_otp ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only access their own OTP records
CREATE POLICY "Users can access own OTP records" ON public.phone_otp
  FOR ALL USING (auth.uid() = user_id);

-- Allow anonymous users to insert OTP records (for signup flow)
CREATE POLICY "Allow OTP insertion for signup" ON public.phone_otp
  FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.phone_otp TO authenticated;
GRANT INSERT, SELECT ON public.phone_otp TO anon;

-- Function to clean up expired OTP records
CREATE OR REPLACE FUNCTION public.cleanup_expired_otp()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.phone_otp 
  WHERE expires_at < now() OR verified = true;
END;
$$;

-- Create a scheduled job to clean up expired OTP records (every 30 minutes)
-- Note: This requires pg_cron extension to be enabled in Supabase
-- SELECT cron.schedule('cleanup-expired-otp', '*/30 * * * *', 'SELECT public.cleanup_expired_otp();');
