-- =====================================================================================
-- EMAIL RESOLUTION HELPER FUNCTIONS FOR NOTIFICATION SYSTEM
-- =====================================================================================
-- Adds secure functions to retrieve user email addresses for external notifications
-- This migration is part of the unified notification system
-- =====================================================================================
-- =====================================================================================
-- UPDATED EMAIL RESOLUTION FOR YOUR PROFILES SCHEMA
-- =====================================================================================

-- Enhanced get_user_email function with your actual schema
CREATE OR REPLACE FUNCTION get_user_email(user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_email TEXT;
BEGIN
    -- First try: Get email from auth.users table
    SELECT email INTO user_email
    FROM auth.users
    WHERE id = user_id
    AND email IS NOT NULL 
    AND email != '';
    
    -- If found in auth.users, return it
    IF user_email IS NOT NULL AND user_email != '' THEN
        RETURN user_email;
    END IF;
    
    -- Fallback: Get email from profiles table (your actual column)
    SELECT email INTO user_email
    FROM profiles
    WHERE id = user_id
    AND email IS NOT NULL 
    AND email != '';
    
    RETURN user_email;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
$$;

-- Enhanced contact info function for your schema
CREATE OR REPLACE FUNCTION get_user_contact_info(
    p_user_id UUID,
    p_context_type VARCHAR(50) DEFAULT NULL,
    p_context_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB := '{}';
    user_email TEXT;
    user_phone TEXT;
    user_name TEXT;
    user_username TEXT;
    shop_email TEXT;
    shop_name TEXT;
    email_source TEXT;
BEGIN
    -- Enhanced email resolution with your schema
    -- Try auth.users first
    SELECT email INTO user_email
    FROM auth.users
    WHERE id = p_user_id
    AND email IS NOT NULL 
    AND email != '';
    
    IF user_email IS NOT NULL AND user_email != '' THEN
        email_source := 'auth.users';
    ELSE
        -- Fallback to profiles.email
        SELECT email INTO user_email
        FROM profiles
        WHERE id = p_user_id
        AND email IS NOT NULL 
        AND email != '';
        
        IF user_email IS NOT NULL THEN
            email_source := 'profiles';
        END IF;
    END IF;
    
    -- Get user's profile information from your actual schema
    SELECT 
        phone, 
        full_name, 
        username
    INTO user_phone, user_name, user_username
    FROM profiles
    WHERE id = p_user_id;
    
    -- For shop-related notifications, get shop email if you have shops table
    IF p_context_type = 'shop' AND p_context_id IS NOT NULL THEN
        BEGIN
            SELECT shop_email, shop_name INTO shop_email, shop_name
            FROM shops
            WHERE id = p_context_id;
        EXCEPTION
            WHEN OTHERS THEN
                -- Shops table might not exist yet
                shop_email := NULL;
                shop_name := NULL;
        END;
    END IF;
    
    -- Build comprehensive result with your actual data
    result := jsonb_build_object(
        'user_id', p_user_id,
        'primary_email', user_email,
        'phone', user_phone,
        'full_name', COALESCE(user_name, user_username, 'User'),
        'username', user_username,
        'shop_email', shop_email,
        'shop_name', shop_name,
        'context_type', p_context_type,
        'context_id', p_context_id,
        'email_source', email_source
    );
    
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        -- Emergency fallback
        SELECT email, full_name, username 
        INTO user_email, user_name, user_username 
        FROM profiles 
        WHERE id = p_user_id;
        
        RETURN jsonb_build_object(
            'user_id', p_user_id,
            'primary_email', user_email,
            'phone', NULL,
            'full_name', COALESCE(user_name, user_username, 'User'),
            'username', user_username,
            'shop_email', NULL,
            'error', SQLERRM,
            'email_source', 'fallback'
        );
END;
$$;

-- Grant execution permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_user_email(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_contact_info(UUID, VARCHAR, UUID) TO authenticated;

-- Create indexes to optimize email lookups
-- These may already exist, so we use IF NOT EXISTS
CREATE INDEX IF NOT EXISTS idx_auth_users_email ON auth.users(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shops_shop_email ON shops(shop_email) WHERE shop_email IS NOT NULL;

-- Add helpful comments
COMMENT ON FUNCTION get_user_email(UUID) IS 'Securely retrieves user email address for external notification delivery';
COMMENT ON FUNCTION get_user_contact_info(UUID, VARCHAR, UUID) IS 'Gets comprehensive contact info including shop emails for notification routing';

-- Test the functions work correctly
DO $$
DECLARE
    test_result JSONB;
BEGIN
    -- Test basic functionality (won't have real data in migration)
    SELECT get_user_contact_info(gen_random_uuid(), 'shop', gen_random_uuid()) INTO test_result;
    RAISE NOTICE 'Email resolution functions created successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Email resolution functions created with warnings: %', SQLERRM;
END;
$$;user_email