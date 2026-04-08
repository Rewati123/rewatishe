-- Migration: 003_create_functions.sql
-- Description: Create utility functions for profile management
-- Dependencies: 002_create_profiles_table.sql

-- Function to get profile role (needed for RLS policies)
CREATE OR REPLACE FUNCTION public.get_profile_role(uid UUID)
RETURNS TEXT AS $$
DECLARE
  r TEXT;
BEGIN
  SELECT role INTO r
  FROM public.profiles
  WHERE id = uid;

  RETURN r;
END;
$$ LANGUAGE plpgsql
STABLE
SECURITY DEFINER;

-- Function to generate unique username
CREATE OR REPLACE FUNCTION public.generate_unique_username(user_full_name TEXT DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
  counter INTEGER := 1;
  random_suffix TEXT;
BEGIN
  -- Create base username from full name or use default
  IF user_full_name IS NOT NULL AND user_full_name != '' THEN
    -- Extract first part of name, remove spaces and special characters
    base_username := 'SHE' || lower(regexp_replace(split_part(user_full_name, ' ', 1), '[^a-zA-Z0-9]', '', 'g'));
  ELSE
    base_username := 'SHEuser';
  END IF;
  
  -- Ensure base username is not too long
  base_username := left(base_username, 20);
  
  -- Try base username first
  final_username := base_username;
  
  -- Check if username exists and generate unique one
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    -- Generate random suffix with counter
    random_suffix := floor(random() * 1000 + counter)::text;
    final_username := base_username || random_suffix;
    counter := counter + 1;
    
    -- Prevent infinite loop
    IF counter > 1000 THEN
      final_username := base_username || extract(epoch from now())::bigint::text;
      EXIT;
    END IF;
  END LOOP;
  
  RETURN final_username;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate referral code
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  attempts INTEGER := 0;
BEGIN
  LOOP
    -- Generate 6-character alphanumeric code
    code := upper(
      array_to_string(
        ARRAY(
          SELECT chr(
            CASE 
              WHEN random() < 0.5 THEN 65 + floor(random() * 26)::int  -- A-Z
              ELSE 48 + floor(random() * 10)::int                      -- 0-9
            END
          )
          FROM generate_series(1, 6)
        ), 
        ''
      )
    );
    
    -- Check if code already exists
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = code) THEN
      RETURN code;
    END IF;
    
    attempts := attempts + 1;
    -- Prevent infinite loop
    IF attempts >= 100 THEN
      code := 'SHE' || extract(epoch from now())::bigint::text;
      RETURN left(code, 10);
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate profile completion percentage
CREATE OR REPLACE FUNCTION public.calculate_profile_completion(profile_id UUID)
RETURNS INTEGER AS $$
DECLARE
  completion_score INTEGER := 0;
  total_fields INTEGER := 10;
  profile_record public.profiles%ROWTYPE;
BEGIN
  -- Get profile record
  SELECT * INTO profile_record FROM public.profiles WHERE id = profile_id;
  
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  
  -- Calculate completion score based on core profile fields only
  SELECT 
    CASE WHEN profile_record.full_name IS NOT NULL AND profile_record.full_name != '' THEN 2 ELSE 0 END +
    CASE WHEN profile_record.username IS NOT NULL AND profile_record.username != '' THEN 1 ELSE 0 END +
    CASE WHEN profile_record.avatar_url IS NOT NULL AND profile_record.avatar_url != '' THEN 1 ELSE 0 END +
    CASE WHEN profile_record.bio IS NOT NULL AND profile_record.bio != '' THEN 1 ELSE 0 END +
    CASE WHEN profile_record.phone IS NOT NULL AND profile_record.phone != '' THEN 1 ELSE 0 END +
    CASE WHEN EXISTS(SELECT 1 FROM public.addresses WHERE user_id = profile_id AND city IS NOT NULL) THEN 1 ELSE 0 END +
    CASE WHEN EXISTS(SELECT 1 FROM public.addresses WHERE user_id = profile_id AND state IS NOT NULL) THEN 1 ELSE 0 END +
    CASE WHEN EXISTS(SELECT 1 FROM public.addresses WHERE user_id = profile_id AND address_line_1 IS NOT NULL) THEN 1 ELSE 0 END +
    CASE WHEN profile_record.date_of_birth IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN profile_record.occupation IS NOT NULL AND profile_record.occupation != '' THEN 1 ELSE 0 END
  INTO completion_score;
  
  RETURN LEAST(100, (completion_score * 100 / total_fields));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update device information and login tracking
CREATE OR REPLACE FUNCTION public.update_login_info(
  user_id UUID,
  device_information JSONB DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  location_info JSONB DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles 
  SET 
    device_info = COALESCE(device_information, device_info),
    last_login_ip = COALESCE(ip_address, last_login_ip),
    last_login_location = COALESCE(location_info, last_login_location),
    login_count = login_count + 1,
    updated_at = now()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to handle updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  
  -- Also update profile_last_updated if this is profiles table
  IF TG_TABLE_NAME = 'profiles' THEN
    NEW.profile_last_updated = now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update profile completion percentage
CREATE OR REPLACE FUNCTION public.update_profile_completion()
RETURNS trigger AS $$
BEGIN
  NEW.profile_completion_percentage = public.calculate_profile_completion(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -- Function to automatically create a profile when a user signs up
-- CREATE OR REPLACE FUNCTION public.handle_new_user()
-- RETURNS trigger AS $$
-- DECLARE
--   user_gender BOOLEAN;
--   generated_username TEXT;
--   generated_referral TEXT;
--   user_full_name TEXT;
--   user_role CHAR(1);
-- BEGIN
--   -- Extract data from metadata
--   user_gender := COALESCE((new.raw_user_meta_data->>'gender')::boolean, true);
--   user_full_name := COALESCE(new.raw_user_meta_data->>'full_name', '');
--   user_role := COALESCE(new.raw_user_meta_data->>'role', 'U');
  
--   -- Generate unique username and referral code
--   generated_username := public.generate_unique_username(user_full_name);
--   generated_referral := public.generate_referral_code();
  
--   -- Create profile
--   INSERT INTO public.profiles (
--     id, 
--     role, 
--     gender,
--     is_verified,
--     email_verified,
--     username,
--     full_name,
--     referral_code,
--     created_at, 
--     updated_at
--   )
--   VALUES (
--     new.id,
--     user_role,
--     user_gender,
--     false, -- is_verified should always start as false
--     new.email_confirmed_at IS NOT NULL,
--     generated_username,
--     user_full_name,
--     generated_referral,
--     now(),
--     now()
--   );
  
--   RETURN new;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update profile completion when addresses change
CREATE OR REPLACE FUNCTION public.update_profile_on_address_change()
RETURNS trigger AS $$
BEGIN
  -- Update profile completion when address is added/updated/deleted
  IF TG_OP = 'DELETE' THEN
    UPDATE public.profiles 
    SET profile_completion_percentage = public.calculate_profile_completion(OLD.user_id)
    WHERE id = OLD.user_id;
    RETURN OLD;
  ELSE
    UPDATE public.profiles 
    SET profile_completion_percentage = public.calculate_profile_completion(NEW.user_id)
    WHERE id = NEW.user_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to log profile status changes
CREATE OR REPLACE FUNCTION public.log_profile_status_change()
RETURNS trigger AS $$
BEGIN
  -- Log status changes
  IF OLD.account_status IS DISTINCT FROM NEW.account_status THEN
    INSERT INTO public.profile_status_log (
      profile_id,
      old_status,
      new_status,
      changed_by,
      created_at
    ) VALUES (
      NEW.id,
      OLD.account_status,
      NEW.account_status,
      auth.uid(),
      now()
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to prevent deletion of admin profiles
CREATE OR REPLACE FUNCTION public.prevent_admin_deletion()
RETURNS trigger AS $$
DECLARE
  admin_count INTEGER;
BEGIN
  -- Check if this is an admin being deleted
  IF OLD.role = 'A' THEN
    -- Count remaining admins
    SELECT COUNT(*) INTO admin_count 
    FROM public.profiles 
    WHERE role = 'A' AND id != OLD.id;
    
    -- Prevent deletion if this is the last admin
    IF admin_count = 0 THEN
      RAISE EXCEPTION 'Cannot delete the last administrator profile';
    END IF;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- -- Function to get user statistics
-- CREATE OR REPLACE FUNCTION public.get_user_stats(user_id UUID DEFAULT NULL)
-- RETURNS TABLE(
--   total_users BIGINT,
--   active_users BIGINT,
--   vendors BIGINT,
--   female_users BIGINT,
--   male_users BIGINT,
--   verified_users BIGINT
-- ) AS $$
-- BEGIN
--   -- If user_id provided, check if admin
--   IF user_id IS NOT NULL THEN
--     IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = user_id AND role = 'A') THEN
--       RAISE EXCEPTION 'Unauthorized: Admin access required';
--     END IF;
--   END IF;
  
--   RETURN QUERY
--   SELECT 
--     COUNT(*) as total_users,
--     COUNT(*) FILTER (WHERE is_active = true) as active_users,
--     COUNT(*) FILTER (WHERE role = 'V') as vendors,
--     COUNT(*) FILTER (WHERE gender = true) as female_users,
--     COUNT(*) FILTER (WHERE gender = false) as male_users,
--     COUNT(*) FILTER (WHERE is_verified = true) as verified_users
--   FROM public.profiles;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_profile_role(UUID) IS 'Get user role for RLS policies';
COMMENT ON FUNCTION public.generate_unique_username(TEXT) IS 'Generate unique username with SHE prefix';
COMMENT ON FUNCTION public.generate_referral_code() IS 'Generate unique referral code';
COMMENT ON FUNCTION public.calculate_profile_completion(UUID) IS 'Calculate profile completion percentage';
COMMENT ON FUNCTION public.update_login_info(UUID, JSONB, VARCHAR, JSONB) IS 'Update user login tracking information';
COMMENT ON FUNCTION public.handle_new_user() IS 'Trigger function to create profile on user signup';
COMMENT ON FUNCTION public.get_user_stats(UUID) IS 'Get user statistics (admin only)';