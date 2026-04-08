-- Create vendor_oauth_tokens table
-- This table stores OAuth tokens for vendors to access Zoom/Google Meet APIs
-- NOT for authenticating vendors into our app, but for API access on their behalf

CREATE TABLE public.vendor_oauth_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Platform information
  platform TEXT NOT NULL CHECK (platform IN ('zoom', 'google')),
  
  -- OAuth token data
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  
  -- Token metadata
  scope TEXT, -- OAuth scopes granted
  token_type TEXT DEFAULT 'Bearer',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_user_platform UNIQUE(user_id, platform)
);

-- Create indexes for better performance
CREATE INDEX idx_vendor_oauth_tokens_user_id ON public.vendor_oauth_tokens(user_id);
CREATE INDEX idx_vendor_oauth_tokens_platform ON public.vendor_oauth_tokens(platform);
CREATE INDEX idx_vendor_oauth_tokens_expires_at ON public.vendor_oauth_tokens(expires_at);

-- Enable Row Level Security (RLS)
ALTER TABLE public.vendor_oauth_tokens ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only access their own tokens
CREATE POLICY "Users can view their own oauth tokens" ON public.vendor_oauth_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own oauth tokens" ON public.vendor_oauth_tokens
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own oauth tokens" ON public.vendor_oauth_tokens
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own oauth tokens" ON public.vendor_oauth_tokens
  FOR DELETE USING (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_vendor_oauth_tokens_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER vendor_oauth_tokens_updated_at
  BEFORE UPDATE ON public.vendor_oauth_tokens
  FOR EACH ROW
  EXECUTE FUNCTION public.update_vendor_oauth_tokens_updated_at();

-- Grant permissions (adjust as needed for your setup)
GRANT ALL ON public.vendor_oauth_tokens TO authenticated;
GRANT ALL ON public.vendor_oauth_tokens TO service_role;

-- Add helpful comments
COMMENT ON TABLE public.vendor_oauth_tokens IS 'Stores OAuth tokens for vendors to access third-party APIs (Zoom, Google Meet) on their behalf';
COMMENT ON COLUMN public.vendor_oauth_tokens.user_id IS 'References the vendor user who owns these tokens';
COMMENT ON COLUMN public.vendor_oauth_tokens.platform IS 'Platform provider: zoom or google';
COMMENT ON COLUMN public.vendor_oauth_tokens.access_token IS 'OAuth access token for API calls';
COMMENT ON COLUMN public.vendor_oauth_tokens.refresh_token IS 'OAuth refresh token to renew access token';
COMMENT ON COLUMN public.vendor_oauth_tokens.expires_at IS 'When the access token expires';
