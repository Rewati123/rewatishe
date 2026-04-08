-- Create email OTP table for OneSignal-based email verification
-- This table stores temporary OTP codes for email verification

CREATE TABLE IF NOT EXISTS public.email_otp (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '10 minutes') NOT NULL,
  verified BOOLEAN DEFAULT false NOT NULL,
  attempts INTEGER DEFAULT 0 NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT valid_otp_code CHECK (otp_code ~ '^\d{6}$'),
  CONSTRAINT max_attempts CHECK (attempts <= 5)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_email_otp_email ON public.email_otp(email);
CREATE INDEX IF NOT EXISTS idx_email_otp_user_id ON public.email_otp(user_id);
CREATE INDEX IF NOT EXISTS idx_email_otp_created_at ON public.email_otp(created_at);
CREATE INDEX IF NOT EXISTS idx_email_otp_expires_at ON public.email_otp(expires_at);
CREATE INDEX IF NOT EXISTS idx_email_otp_verified ON public.email_otp(verified);

-- Enable Row Level Security (RLS)
ALTER TABLE public.email_otp ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can access own email OTP records" ON public.email_otp;
DROP POLICY IF EXISTS "Allow email OTP insertion for signup" ON public.email_otp;

-- Create RLS policies
-- Users can only access their own OTP records
CREATE POLICY "Users can access own email OTP records" ON public.email_otp
  FOR ALL USING (auth.uid() = user_id);

-- Allow anonymous users to insert OTP records (for signup flow)
CREATE POLICY "Allow email OTP insertion for signup" ON public.email_otp
  FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.email_otp TO authenticated;
GRANT INSERT, SELECT ON public.email_otp TO anon;

-- Function to clean up expired email OTP records
CREATE OR REPLACE FUNCTION public.cleanup_expired_email_otp()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.email_otp 
  WHERE expires_at < now() OR verified = true;
END;
$$;

-- Add comment for documentation
COMMENT ON TABLE public.email_otp IS 'Email OTP verification table for OneSignal-based email verification';
COMMENT ON FUNCTION public.cleanup_expired_email_otp() IS 'Cleans up expired and verified email OTP records';
