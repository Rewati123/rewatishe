-- Create views for better data access and security

-- View for public profile information (safe for public access)
CREATE VIEW public.public_profiles AS
SELECT 
  p.id,
  p.full_name,
  p.username,
  p.avatar_url,
  p.bio,
  p.role,
  p.gender,
  p.preferred_currency,
  p.preferred_language,
  p.business_name,
  p.business_description,
  p.business_category,
  p.business_verified,
  p.profile_completion_percentage,
  p.created_at,
  p.website_url,
  p.social_links,
  p.interests,
  -- Conditional fields based on privacy settings
  CASE 
    WHEN p.privacy_settings->>'show_email' = 'true' THEN 
      (SELECT email FROM auth.users WHERE auth.users.id = p.id)
    ELSE NULL 
  END as email,
  CASE 
    WHEN p.privacy_settings->>'show_phone' = 'true' THEN p.phone
    ELSE NULL 
  END as phone,
  -- Business contact info for verified vendors
  CASE 
    WHEN p.role = 'V' AND p.business_verified = true THEN p.business_phone
    ELSE NULL 
  END as business_phone,
  CASE 
    WHEN p.role = 'V' AND p.business_verified = true THEN p.business_address
    ELSE NULL 
  END as business_address
FROM public.profiles p
WHERE p.is_active = true 
  AND p.account_status = 'active'
  AND (
    p.privacy_settings->>'profile_public' = 'true' 
    OR (p.role = 'V' AND p.business_verified = true)
  );

-- View for verified vendors only
CREATE VIEW public.verified_vendors AS
SELECT 
  p.id,
  p.full_name,
  p.username,
  p.avatar_url,
  p.bio,
  p.gender,
  p.preferred_currency,
  p.business_name,
  p.business_description,
  p.business_category,
  p.business_phone,
  p.business_address,
  p.tax_id,
  p.business_registration_number,
  p.profile_completion_percentage,
  p.social_links,
  p.website_url,
  p.created_at,
  -- Calculate business rating (placeholder for future feature)
  0 as business_rating,
  0 as total_reviews
FROM public.profiles p
WHERE p.role = 'V' 
  AND p.business_verified = true 
  AND p.is_active = true
  AND p.account_status = 'active';

-- View for user addresses with profile info
CREATE VIEW public.user_addresses_view AS
SELECT 
  a.id,
  a.user_id,
  a.address_line_1,
  a.address_line_2,
  a.city,
  a.state,
  a.postal_code,
  a.country,
  a.address_type,
  a.is_default,
  a.address_label,
  a.created_at,
  a.updated_at,
  p.full_name,
  p.phone
FROM public.addresses a
JOIN public.profiles p ON a.user_id = p.id
WHERE p.is_active = true;

-- View for admin dashboard statistics
CREATE VIEW public.admin_dashboard_stats AS
SELECT 
  (SELECT COUNT(*) FROM public.profiles WHERE is_active = true) as total_active_users,
  (SELECT COUNT(*) FROM public.profiles WHERE role = 'V') as total_vendors,
  (SELECT COUNT(*) FROM public.profiles WHERE role = 'V' AND business_verified = true) as verified_vendors,
  (SELECT COUNT(*) FROM public.profiles WHERE role = 'V' AND business_verified = false) as pending_vendors,
  (SELECT COUNT(*) FROM public.profiles WHERE gender = true) as female_users,
  (SELECT COUNT(*) FROM public.profiles WHERE gender = false) as male_users,
  (SELECT COUNT(*) FROM public.profiles WHERE account_status = 'pending') as pending_accounts,
  (SELECT COUNT(*) FROM public.profiles WHERE account_status = 'suspended') as suspended_accounts,
  (SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as new_users_this_month,
  (SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as new_users_this_week,
  (SELECT AVG(profile_completion_percentage) FROM public.profiles WHERE is_active = true) as avg_profile_completion;

-- View for user profile analytics
CREATE VIEW public.user_profile_analytics AS
SELECT 
  p.id,
  p.username,
  p.full_name,
  p.role,
  p.gender,
  p.profile_completion_percentage,
  p.login_count,
  p.last_login_ip,
  p.last_login_location,
  p.created_at,
  p.updated_at,
  -- Calculate days since last update
  EXTRACT(DAYS FROM (now() - p.updated_at)) as days_since_last_update,
  -- Calculate account age
  EXTRACT(DAYS FROM (now() - p.created_at)) as account_age_days,
  -- Address count
  (SELECT COUNT(*) FROM public.addresses WHERE user_id = p.id) as address_count,
  -- Has complete address
  EXISTS(
    SELECT 1 FROM public.addresses 
    WHERE user_id = p.id 
      AND address_line_1 IS NOT NULL 
      AND city IS NOT NULL 
      AND state IS NOT NULL 
      AND postal_code IS NOT NULL
  ) as has_complete_address
FROM public.profiles p
WHERE p.is_active = true;

-- View for business profiles with enhanced info
CREATE VIEW public.business_profiles AS
SELECT 
  p.id,
  p.full_name,
  p.username,
  p.avatar_url,
  p.bio,
  p.gender,
  p.business_name,
  p.business_description,
  p.business_category,
  p.business_phone,
  p.business_address,
  p.tax_id,
  p.business_registration_number,
  p.business_license_url,
  p.business_verified,
  p.profile_completion_percentage,
  p.social_links,
  p.website_url,
  p.preferred_currency,
  p.created_at,
  p.updated_at,
  -- Business addresses
  (
    SELECT json_agg(
      json_build_object(
        'id', a.id,
        'address_line_1', a.address_line_1,
        'address_line_2', a.address_line_2,
        'city', a.city,
        'state', a.state,
        'postal_code', a.postal_code,
        'country', a.country,
        'address_type', a.address_type,
        'is_default', a.is_default
      )
    )
    FROM public.addresses a 
    WHERE a.user_id = p.id AND a.address_type IN ('work', 'business')
  ) as business_addresses
FROM public.profiles p
WHERE p.role = 'V' AND p.is_active = true;

-- Grant appropriate permissions to views
GRANT SELECT ON public.public_profiles TO anon, authenticated;
GRANT SELECT ON public.verified_vendors TO anon, authenticated;
GRANT SELECT ON public.user_addresses_view TO authenticated;
GRANT SELECT ON public.user_profile_analytics TO authenticated;
GRANT SELECT ON public.business_profiles TO authenticated;

-- Admin-only views
GRANT SELECT ON public.admin_dashboard_stats TO authenticated;

-- Create policy for admin dashboard stats (only admins can access)
ALTER VIEW public.admin_dashboard_stats SET (security_invoker = true);

-- Create RLS policies for views where needed
CREATE POLICY "Users can view own analytics" ON public.user_profile_analytics
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admin can view all analytics" ON public.user_profile_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );
