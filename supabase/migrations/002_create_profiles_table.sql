-- Migration: 002_create_profiles_table.sql
-- Description: Create profiles table with clean user-focused fields
-- Dependencies: 001_initial_auth_setup.sql

-- Drop existing tables if they exist
DROP TABLE IF EXISTS public.profile_status_log CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Create profiles table (cleaned version without business fields)
-- This table extends auth.users with additional profile information
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  
  -- Basic profile information
  full_name VARCHAR(100),
  username VARCHAR(30) UNIQUE NOT NULL,
  headline TEXT, -- Professional headline for LinkedIn-style functionality
  avatar_url TEXT,
  bio TEXT,
  
  -- Role-based access (A=Admin, V=Vendor, U=User)
  role CHAR(1) NOT NULL DEFAULT 'U' CHECK (role IN ('A', 'V', 'U')),
  
  -- Gender identification (true=female, false=male/other)
  gender BOOLEAN NOT NULL DEFAULT false,
  
  -- Contact information (excluding email/mobile as they're in auth.users)
  phone VARCHAR(20),
  email VARCHAR(255), -- Optional, can be null if using auth.users email
  
  -- User preferences
  notification_preferences JSONB DEFAULT '{"email": true, "push": true, "sms": false}'::jsonb NOT NULL,
  privacy_settings JSONB DEFAULT '{"profile_public": true, "show_email": false, "show_phone": false}'::jsonb NOT NULL,
  
  -- Currency preference for shopping
  preferred_currency VARCHAR(3) DEFAULT 'INR' CHECK (preferred_currency IN ('INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED')) NOT NULL,
  preferred_language VARCHAR(5) DEFAULT 'en' NOT NULL,
  
  -- Device and system information
  device_info JSONB DEFAULT '{}'::jsonb NOT NULL,
  last_login_ip VARCHAR(45),
  last_login_location JSONB DEFAULT '{}'::jsonb NOT NULL,
  login_count INTEGER DEFAULT 0 NOT NULL,
  
  -- Profile update tracking
  profile_last_updated TIMESTAMPTZ,
  profile_completion_percentage INTEGER DEFAULT 0 CHECK (profile_completion_percentage >= 0 AND profile_completion_percentage <= 100) NOT NULL,
  
  -- Account status
  is_active BOOLEAN DEFAULT true NOT NULL,
  is_verified BOOLEAN DEFAULT false NOT NULL,
  email_verified BOOLEAN DEFAULT false NOT NULL,
  phone_verified BOOLEAN DEFAULT false NOT NULL,
  account_status VARCHAR(20) DEFAULT 'pending' CHECK (account_status IN ('pending', 'active', 'suspended', 'banned', 'inactive')) NOT NULL,
  verification_attempts INTEGER DEFAULT 0 NOT NULL,
  last_verification_attempt TIMESTAMPTZ,

  -- Social media links
  social_links JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Additional profile fields
  date_of_birth DATE,
  occupation VARCHAR(100),
  interests TEXT[],
  website_url TEXT,
  
  -- Marketing and analytics
  referral_code VARCHAR(20) UNIQUE,
  referred_by UUID REFERENCES public.profiles(id),
  utm_source VARCHAR(50),
  utm_medium VARCHAR(50),
  utm_campaign VARCHAR(50),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create profile status log table for audit trail
CREATE TABLE public.profile_status_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  old_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_username ON public.profiles(username);
CREATE INDEX idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX idx_profiles_gender ON public.profiles(gender);
CREATE INDEX idx_profiles_preferred_currency ON public.profiles(preferred_currency);
CREATE INDEX idx_profiles_last_login_ip ON public.profiles(last_login_ip);
CREATE INDEX idx_profiles_profile_completion ON public.profiles(profile_completion_percentage);
CREATE INDEX idx_profiles_referral_code ON public.profiles(referral_code) WHERE referral_code IS NOT NULL;
CREATE INDEX idx_profiles_referred_by ON public.profiles(referred_by) WHERE referred_by IS NOT NULL;
CREATE INDEX idx_profiles_verification_attempts ON public.profiles(verification_attempts);
CREATE INDEX idx_profiles_last_verification_attempt ON public.profiles(last_verification_attempt);
CREATE INDEX idx_profiles_created_at ON public.profiles(created_at);

-- Partial indexes for active users only
CREATE INDEX idx_profiles_active_gender ON public.profiles(gender) WHERE is_active = true;
CREATE INDEX idx_profiles_active_role ON public.profiles(role) WHERE is_active = true;

-- Indexes for profile status log
CREATE INDEX idx_profile_status_log_profile_id ON public.profile_status_log(profile_id);
CREATE INDEX idx_profile_status_log_created_at ON public.profile_status_log(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_status_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles table
-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admin can view all profiles" ON public.profiles
  FOR SELECT
  USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Admins can update all profiles
CREATE POLICY "Admin can update all profiles" ON public.profiles
  FOR UPDATE
  USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Admins can delete profiles
CREATE POLICY "Admin can delete profiles" ON public.profiles
  FOR DELETE
  USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Public profiles can be viewed by everyone (based on privacy settings)
CREATE POLICY "Public profiles viewable by all" ON public.profiles
  FOR SELECT USING (
    privacy_settings->>'profile_public' = 'true' 
    AND is_active = true 
    AND account_status = 'active'
  );

-- Create RLS policies for profile status log
-- Users can view their own status log
CREATE POLICY "Users can view own status log" ON public.profile_status_log
  FOR SELECT USING (
    profile_id = auth.uid()
  );

-- Admins can view all status logs
CREATE POLICY "Admin can view all status logs" ON public.profile_status_log
  FOR SELECT USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Only system can insert status logs (via triggers)
CREATE POLICY "System can insert status logs" ON public.profile_status_log
  FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profile_status_log TO authenticated;

-- Create a function to validate email visibility
CREATE OR REPLACE FUNCTION public.validate_email_visibility()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if show_email is true but user has no email
  IF (NEW.privacy_settings->>'show_email')::boolean = true THEN
    -- Check if user has email in auth.users table
    IF NOT EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = NEW.id 
      AND email IS NOT NULL 
      AND email != ''
    ) THEN
      RAISE EXCEPTION 'Cannot show email publicly when no email is set in auth.users table';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ language plpgsql security definer;

-- Create trigger to validate email visibility
CREATE TRIGGER trigger_validate_email_visibility
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_email_visibility();

-- Add comments for documentation
COMMENT ON TABLE public.profiles IS 'User profiles extending auth.users with additional information';
COMMENT ON COLUMN public.profiles.role IS 'User role: A=Admin, V=Vendor, U=User';
COMMENT ON COLUMN public.profiles.gender IS 'Gender: true=female, false=male/other';
COMMENT ON COLUMN public.profiles.profile_completion_percentage IS 'Calculated percentage of profile completion';
COMMENT ON COLUMN public.profiles.account_status IS 'Account status for user management';

COMMENT ON TABLE public.profile_status_log IS 'Audit log for profile status changes';
COMMENT ON COLUMN public.profile_status_log.changed_by IS 'User who made the status change (null for system changes)';

COMMENT ON FUNCTION public.validate_email_visibility() IS 'Validates that users can only show email publicly if they have an email in auth.users';
