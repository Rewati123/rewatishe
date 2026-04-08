-- Insert sample data for testing
-- This file contains seed data for development and testing purposes

-- Sample admin user
INSERT INTO public.profiles (
  id,
  full_name,
  username,
  role,
  gender,
  is_verified,
  email_verified,
  preferred_currency,
  bio,
  is_active,
  account_status,
  referral_code
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Admin User',
  'SHEadmin001',
  'A',
  true,
  true,
  true,
  'INR',
  'System Administrator for SHEconomy Platform',
  true,
  'active',
  'ADMIN001'
) ON CONFLICT (id) DO NOTHING;

-- Sample verified female vendor
INSERT INTO public.profiles (
  id,
  full_name,
  username,
  role,
  gender,
  is_verified,
  email_verified,
  preferred_currency,
  business_name,
  business_description,
  business_category,
  business_verified,
  bio,
  phone,
  business_phone,
  business_registration_number,
  tax_id,
  device_info,
  is_active,
  account_status,
  website_url,
  social_links,
  referral_code,
  occupation,
  interests
) VALUES (
  '00000000-0000-0000-0000-000000000002',
  'Priya Sharma',
  'SHEpriya123',
  'V',
  true,
  true,
  true,
  'INR',
  'Priya''s Fashion Boutique',
  'Sustainable fashion and handcrafted accessories for the modern woman. We specialize in ethnic wear, contemporary designs, and eco-friendly materials.',
  'Fashion & Apparel',
  true,
  'Fashion entrepreneur passionate about sustainable clothing and women empowerment.',
  '+91-9876543210',
  '+91-9876543211',
  'REG123456789',
  'GSTIN12345678',
  '{"device": "desktop", "os": "Windows 11", "browser": "Chrome 120", "screen_resolution": "1920x1080"}'::jsonb,
  true,
  'active',
  'https://priyasfashion.com',
  '{"instagram": "@priyasfashion", "facebook": "priyasfashionboutique", "twitter": "@priya_fashion"}'::jsonb,
  'PRIYA001',
  'Fashion designer',
  ARRAY['Fashion', 'Sustainability', 'Women Empowerment', 'Design']
) ON CONFLICT (id) DO NOTHING;

-- Sample regular female user
INSERT INTO public.profiles (
  id,
  full_name,
  username,
  role,
  gender,
  is_verified,
  email_verified,
  preferred_currency,
  bio,
  device_info,
  last_login_location,
  is_active,
  account_status,
  social_links,
  referral_code,
  date_of_birth,
  occupation,
  interests,
  referred_by
) VALUES (
  '00000000-0000-0000-0000-000000000003',
  'Anjali Gupta',
  'SHEanjali456',
  'U',
  true,
  true,
  true,
  'INR',
  'Shopping enthusiast, tech lover, and advocate for women in business. Love discovering new brands and supporting female entrepreneurs.',
  '{"device": "mobile", "os": "Android 13", "browser": "Chrome Mobile", "screen_resolution": "393x852"}'::jsonb,
  '{"city": "Delhi", "country": "India", "timezone": "Asia/Kolkata"}'::jsonb,
  true,
  'active',
  '{"instagram": "@anjali_shopper", "linkedin": "anjali-gupta-delhi"}'::jsonb,
  'ANJALI01',
  '1995-03-15',
  'Software Engineer',
  ARRAY['Technology', 'Shopping', 'Travel', 'Photography'],
  '00000000-0000-0000-0000-000000000002'
) ON CONFLICT (id) DO NOTHING;

-- Sample male user (supporter with limited access)
INSERT INTO public.profiles (
  id,
  full_name,
  username,
  role,
  gender,
  is_verified,
  email_verified,
  preferred_currency,
  bio,
  device_info,
  last_login_ip,
  login_count,
  is_active,
  account_status,
  referral_code,
  date_of_birth,
  occupation,
  interests
) VALUES (
  '00000000-0000-0000-0000-000000000004',
  'Rajesh Kumar',
  'SHErajesh789',
  'U',
  false,
  false,
  true,
  'INR',
  'Supporting women entrepreneurs and female-led businesses. Believes in equality and women empowerment.',
  '{"device": "tablet", "os": "iPadOS 17", "browser": "Safari", "screen_resolution": "820x1180"}'::jsonb,
  '192.168.1.100',
  5,
  true,
  'active',
  'RAJESH01',
  '1988-07-22',
  'Marketing Manager',
  ARRAY['Business', 'Women Empowerment', 'Social Impact', 'Reading']
) ON CONFLICT (id) DO NOTHING;

-- Sample pending vendor (female, awaiting verification)
INSERT INTO public.profiles (
  id,
  full_name,
  username,
  role,
  gender,
  is_verified,
  email_verified,
  preferred_currency,
  business_name,
  business_description,
  business_category,
  business_verified,
  bio,
  phone,
  business_phone,
  business_registration_number,
  is_active,
  account_status,
  referral_code,
  occupation
) VALUES (
  '00000000-0000-0000-0000-000000000005',
  'Meera Patel',
  'SHEmeera999',
  'V',
  true,
  true,
  true,
  'INR',
  'Meera''s Handcrafted Jewelry',
  'Beautiful handcrafted jewelry pieces made with love and traditional techniques. Each piece tells a story.',
  'Jewelry & Accessories',
  false,
  'Jewelry artisan specializing in traditional and contemporary designs.',
  '+91-9876543220',
  '+91-9876543221',
  'REG987654321',
  true,
  'pending',
  'MEERA001',
  'Jewelry Designer'
) ON CONFLICT (id) DO NOTHING;

-- Sample addresses for the users
INSERT INTO public.addresses (
  user_id,
  address_line_1,
  address_line_2,
  city,
  state,
  postal_code,
  country,
  address_type,
  is_default,
  address_label
) VALUES 
-- Priya's business address
(
  '00000000-0000-0000-0000-000000000002',
  'Shop No. 15, Fashion Plaza',
  'Linking Road, Bandra West',
  'Mumbai',
  'Maharashtra',
  '400050',
  'India',
  'work',
  true,
  'Fashion Boutique Store'
),
-- Priya's home address
(
  '00000000-0000-0000-0000-000000000002',
  'Flat 301, Rosewood Apartments',
  'Carter Road',
  'Mumbai',
  'Maharashtra',
  '400052',
  'India',
  'home',
  false,
  'Home Address'
),
-- Anjali's home address
(
  '00000000-0000-0000-0000-000000000003',
  'Flat 501, Green Valley Society',
  'Sector 18, Dwarka',
  'Delhi',
  'Delhi',
  '110075',
  'India',
  'home',
  true,
  'Home Address'
),
-- Anjali's office address
(
  '00000000-0000-0000-0000-000000000003',
  'Tower A, Tech Park',
  'Sector 125, Noida',
  'Noida',
  'Uttar Pradesh',
  '201303',
  'India',
  'work',
  false,
  'Office Address'
),
-- Rajesh's home address
(
  '00000000-0000-0000-0000-000000000004',
  'House No. 45, Green Valley Layout',
  'HSR Layout, 1st Sector',
  'Bangalore',
  'Karnataka',
  '560102',
  'India',
  'home',
  true,
  'Home Address'
),
-- Meera's workshop address
(
  '00000000-0000-0000-0000-000000000005',
  'Workshop 12, Craft Village',
  'Near Silver Market',
  'Jaipur',
  'Rajasthan',
  '302003',
  'India',
  'work',
  true,
  'Jewelry Workshop'
) ON CONFLICT (id) DO NOTHING;

-- Insert some profile status logs
INSERT INTO public.profile_status_log (
  profile_id,
  old_status,
  new_status,
  changed_by,
  reason
) VALUES 
(
  '00000000-0000-0000-0000-000000000002',
  'pending',
  'active',
  '00000000-0000-0000-0000-000000000001',
  'Business verification completed successfully'
),
(
  '00000000-0000-0000-0000-000000000005',
  'pending',
  'pending',
  '00000000-0000-0000-0000-000000000005',
  'Profile created, awaiting admin verification'
) ON CONFLICT (id) DO NOTHING;

-- Update login counts and device info for more realistic data
UPDATE public.profiles 
SET 
  login_count = 25,
  last_login_ip = '203.192.1.1',
  last_login_location = '{"city": "Mumbai", "state": "Maharashtra", "country": "India", "timezone": "Asia/Kolkata"}'::jsonb
WHERE id = '00000000-0000-0000-0000-000000000002';

UPDATE public.profiles 
SET 
  login_count = 15,
  last_login_ip = '103.24.15.20',
  last_login_location = '{"city": "Delhi", "state": "Delhi", "country": "India", "timezone": "Asia/Kolkata"}'::jsonb
WHERE id = '00000000-0000-0000-0000-000000000003';

UPDATE public.profiles 
SET 
  login_count = 3,
  last_login_ip = '49.36.201.5',
  last_login_location = '{"city": "Jaipur", "state": "Rajasthan", "country": "India", "timezone": "Asia/Kolkata"}'::jsonb
WHERE id = '00000000-0000-0000-0000-000000000005';
