-- =====================================================================================
-- ENTERPRISE NOTIFICATION TRIGGERS SYSTEM
-- =====================================================================================
-- Production-ready database triggers for automated notification creation
-- Handles: Orders, Reviews, Users, Community, Security, System events
-- Author: Principal Backend Engineer
-- Date: 2025-09-24
-- Version: 1.0
-- =====================================================================================

-- =====================================================================================
-- UTILITY FUNCTIONS FOR NOTIFICATION CREATION
-- =====================================================================================

-- Enhanced notification creation with intelligent routing
CREATE OR REPLACE FUNCTION create_smart_notification(
    p_template_key VARCHAR(100),
    p_recipient_id UUID,
    p_variables JSONB DEFAULT '{}',
    p_context_type VARCHAR(50) DEFAULT NULL,
    p_context_id UUID DEFAULT NULL,
    p_parent_context_type VARCHAR(50) DEFAULT NULL,
    p_parent_context_id UUID DEFAULT NULL,
    p_override_priority INTEGER DEFAULT NULL,
    p_scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    p_source_system VARCHAR(50) DEFAULT 'trigger'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_notification_id UUID;
    v_template notification_templates%ROWTYPE;
    v_user_preferences RECORD;
    v_routing_rules RECORD;
    v_channels TEXT[];
    v_priority INTEGER;
    v_should_create BOOLEAN := true;
    v_delay_minutes INTEGER := 0;
BEGIN
    -- Performance optimization: Early exit if recipient doesn't exist
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_recipient_id) THEN
        RETURN NULL;
    END IF;

    -- Get template with error handling
    SELECT * INTO v_template
    FROM notification_templates
    WHERE template_key = p_template_key AND is_active = true;
    
    IF NOT FOUND THEN
        RAISE WARNING 'Template not found or inactive: %', p_template_key;
        RETURN NULL;
    END IF;

    -- Get user preferences with fallback
    SELECT * INTO v_user_preferences
    FROM get_user_notification_preferences(
        p_recipient_id, 
        v_template.platform, 
        v_template.category,
        p_template_key
    );

    -- Check if user has disabled this notification type
    IF v_user_preferences.frequency = 'disabled' THEN
        RETURN NULL;
    END IF;

    -- Apply routing rules
    FOR v_routing_rules IN 
        SELECT * FROM notification_routing_rules 
        WHERE platform = v_template.platform 
            AND is_active = true
            AND (
                conditions ->> 'category' = v_template.category OR
                conditions ->> 'priority' = v_template.default_priority::text OR
                conditions ->> 'type' = p_template_key
            )
        ORDER BY priority ASC
    LOOP
        -- Apply rule conditions
        IF v_routing_rules.force_channels IS NOT NULL THEN
            v_channels := v_routing_rules.force_channels;
        END IF;
        
        IF v_routing_rules.delay_minutes IS NOT NULL THEN
            v_delay_minutes := v_routing_rules.delay_minutes;
        END IF;
        
        -- Block channels if specified
        IF v_routing_rules.block_channels IS NOT NULL THEN
            v_channels := array(
                SELECT unnest(COALESCE(v_channels, v_template.default_channels)) 
                EXCEPT 
                SELECT unnest(v_routing_rules.block_channels)
            );
        END IF;
    END LOOP;

    -- Final channel determination
    v_channels := COALESCE(v_channels, v_template.default_channels);
    v_priority := COALESCE(p_override_priority, v_template.default_priority);

    -- Filter channels based on user preferences
    v_channels := array(
        SELECT channel FROM unnest(v_channels) AS channel
        WHERE 
            (channel = 'in_app') OR
            (channel = 'email' AND v_user_preferences.email_enabled) OR
            (channel = 'sms' AND v_user_preferences.sms_enabled) OR
            (channel = 'push' AND v_user_preferences.push_enabled)
    );

    -- Don't create if no channels available
    IF array_length(v_channels, 1) IS NULL THEN
        RETURN NULL;
    END IF;

    -- Calculate scheduled time
    IF p_scheduled_for IS NULL AND v_delay_minutes > 0 THEN
        p_scheduled_for := NOW() + (v_delay_minutes || ' minutes')::INTERVAL;
    END IF;

    -- Create the notification
    INSERT INTO notifications (
        recipient_id,
        context_type,
        context_id,
        parent_context_type,
        parent_context_id,
        type,
        template_id,
        category,
        title,
        message,
        data,
        action_url,
        priority,
        channels,
        platform,
        scheduled_for,
        source_system,
        delivery_status
    ) VALUES (
        p_recipient_id,
        p_context_type,
        p_context_id,
        p_parent_context_type,
        p_parent_context_id,
        p_template_key,
        v_template.id,
        v_template.category,
        substitute_template_variables(v_template.title_template, p_variables),
        substitute_template_variables(v_template.message_template, p_variables),
        p_variables,
        CASE 
            WHEN v_template.action_url_template IS NOT NULL 
            THEN substitute_template_variables(v_template.action_url_template, p_variables)
            ELSE NULL 
        END,
        v_priority,
        v_channels,
        v_template.platform,
        p_scheduled_for,
        p_source_system,
        jsonb_object(
            array(SELECT channel FROM unnest(v_channels) AS channel),
            array(SELECT 'pending' FROM unnest(v_channels) AS channel)
        )
    ) RETURNING id INTO v_notification_id;

    -- Log creation event
    INSERT INTO notification_events (
        notification_id,
        event_type,
        channel,
        status,
        occurred_at
    ) VALUES (
        v_notification_id,
        'created',
        'system',
        'success',
        NOW()
    );

    -- Note: Edge function delivery is now handled by server-side NotificationService
    -- via Supabase Realtime subscription. This provides better error handling,
    -- retry logic, and separation of concerns between DB operations and external APIs.
    
    -- Log notification creation for immediate vs scheduled delivery
    IF p_scheduled_for IS NULL OR p_scheduled_for <= NOW() THEN
        RAISE LOG 'Notification % created for immediate delivery via server-side service', v_notification_id;
    ELSE
        RAISE LOG 'Notification % scheduled for future delivery at % via server-side service', v_notification_id, p_scheduled_for;
    END IF;

    RETURN v_notification_id;
END;
$$;
-- =====================================================================================
-- REVIEW AND RATING NOTIFICATION TRIGGERS
-- =====================================================================================

-- Listing Review Notifications (for individual products/listings)
CREATE OR REPLACE FUNCTION notify_listing_review_posted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_listing_record RECORD;
    v_variables JSONB;
BEGIN
    -- Only notify for approved reviews to avoid spam
    IF NEW.review_status != 'approved' THEN
        RETURN NEW;
    END IF;

    -- Get listing and shop information
    SELECT 
        l.*,
        s.shop_name,
        s.user_id as shop_owner_id,
        pr.full_name as reviewer_name
    INTO v_listing_record
    FROM listings l
    JOIN shops s ON l.shop_id = s.id
    JOIN profiles pr ON NEW.reviewer_id = pr.id
    WHERE l.id = NEW.listing_id;

    -- Don't notify if reviewer is the shop owner
    IF v_listing_record.shop_owner_id = NEW.reviewer_id THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'listing_title', v_listing_record.title,
        'listing_id', NEW.listing_id,
        'shop_name', v_listing_record.shop_name,
        'shop_id', v_listing_record.shop_id,
        'reviewer_name', v_listing_record.reviewer_name,
        'rating', NEW.rating,
        'review_title', COALESCE(NEW.title, ''),
        'review_text', COALESCE(NEW.review_text, ''),
        'review_preview', LEFT(COALESCE(NEW.review_text, ''), 100) || 
                         CASE WHEN LENGTH(COALESCE(NEW.review_text, '')) > 100 THEN '...' ELSE '' END,
        'review_id', NEW.id,
        'is_verified_purchase', NEW.is_verified_purchase
    );

    -- Notify shop owner about the listing review
    PERFORM create_smart_notification(
        'listing_review_received',
        v_listing_record.shop_owner_id,
        v_variables,
        'listing_review',
        NEW.id,
        'listing',
        NEW.listing_id,
        3
    );

    RETURN NEW;
END;
$$;

-- Shop Review Notifications (for overall shop experience)
CREATE OR REPLACE FUNCTION notify_shop_review_posted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_shop_record RECORD;
    v_variables JSONB;
BEGIN
    -- Only notify for approved reviews
    IF NEW.review_status != 'approved' THEN
        RETURN NEW;
    END IF;

    -- Get shop and reviewer information
    SELECT 
        s.*,
        pr.full_name as reviewer_name
    INTO v_shop_record
    FROM shops s
    JOIN profiles pr ON NEW.reviewer_id = pr.id
    WHERE s.id = NEW.shop_id;

    -- Don't notify if reviewer is the shop owner
    IF v_shop_record.user_id = NEW.reviewer_id THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'shop_name', v_shop_record.shop_name,
        'shop_id', NEW.shop_id,
        'reviewer_name', v_shop_record.reviewer_name,
        'rating', NEW.rating,
        'review_title', COALESCE(NEW.title, ''),
        'review_text', COALESCE(NEW.review_text, ''),
        'review_preview', LEFT(COALESCE(NEW.review_text, ''), 100) || 
                         CASE WHEN LENGTH(COALESCE(NEW.review_text, '')) > 100 THEN '...' ELSE '' END,
        'review_id', NEW.id,
        'is_verified_purchase', NEW.is_verified_purchase,
        'product_quality_rating', NEW.product_quality_rating,
        'customer_service_rating', NEW.customer_service_rating,
        'shipping_speed_rating', NEW.shipping_speed_rating,
        'value_for_money_rating', NEW.value_for_money_rating
    );

    -- Notify shop owner about the shop review
    PERFORM create_smart_notification(
        'shop_review_received',
        v_shop_record.user_id,
        v_variables,
        'shop_review',
        NEW.id,
        'shop',
        NEW.shop_id,
        3
    );

    RETURN NEW;
END;
$$;

-- Shop Review Response Notifications
CREATE OR REPLACE FUNCTION notify_shop_review_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_review_record RECORD;
    v_variables JSONB;
BEGIN
    -- Only notify for public responses
    IF NOT NEW.is_public THEN
        RETURN NEW;
    END IF;

    -- Get review and shop information
    SELECT 
        sr.*,
        s.shop_name,
        pr.full_name as reviewer_name
    INTO v_review_record
    FROM shop_reviews sr
    JOIN shops s ON sr.shop_id = s.id
    JOIN profiles pr ON sr.reviewer_id = pr.id
    WHERE sr.id = NEW.review_id;

    v_variables := jsonb_build_object(
        'shop_name', v_review_record.shop_name,
        'shop_id', v_review_record.shop_id,
        'response_text', NEW.response_text,
        'response_preview', LEFT(NEW.response_text, 100) || 
                          CASE WHEN LENGTH(NEW.response_text) > 100 THEN '...' ELSE '' END,
        'review_id', NEW.review_id,
        'original_rating', v_review_record.rating
    );

    -- Notify the reviewer that shop owner responded
    PERFORM create_smart_notification(
        'review_response_received',
        v_review_record.reviewer_id,
        v_variables,
        'review_response',
        NEW.id,
        'shop_review',
        NEW.review_id,
        3
    );

    RETURN NEW;
END;
$$;

-- Create triggers for listing reviews
DROP TRIGGER IF EXISTS trigger_listing_review_notification ON listing_reviews;
CREATE TRIGGER trigger_listing_review_notification
    AFTER INSERT OR UPDATE OF review_status ON listing_reviews
    FOR EACH ROW
    EXECUTE FUNCTION notify_listing_review_posted();

-- Create triggers for shop reviews  
DROP TRIGGER IF EXISTS trigger_shop_review_notification ON shop_reviews;
CREATE TRIGGER trigger_shop_review_notification
    AFTER INSERT OR UPDATE OF review_status ON shop_reviews
    FOR EACH ROW
    EXECUTE FUNCTION notify_shop_review_posted();

-- Create triggers for shop review responses
DROP TRIGGER IF EXISTS trigger_shop_review_response_notification ON shop_review_responses;
CREATE TRIGGER trigger_shop_review_response_notification
    AFTER INSERT ON shop_review_responses
    FOR EACH ROW
    EXECUTE FUNCTION notify_shop_review_response();

-- =====================================================================================
-- USER ACCOUNT LIFECYCLE TRIGGERS
-- =====================================================================================

-- Welcome notification for new users
CREATE OR REPLACE FUNCTION notify_user_welcome()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
BEGIN
    -- Only for new profiles (not updates)
    IF TG_OP = 'UPDATE' THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'user_name', COALESCE(NEW.full_name, NEW.username),
        'username', NEW.username,
        'user_id', NEW.id
    );

    -- Send welcome notification immediately (no artificial delay)
    PERFORM create_smart_notification(
        'welcome',
        NEW.id,
        v_variables,
        'user_profile',
        NEW.id,
        NULL,
        NULL,
        3,
        NULL -- Immediate delivery for better UX
    );

    RETURN NEW;
END;
$$;

-- Create welcome trigger
DROP TRIGGER IF EXISTS trigger_user_welcome ON profiles;
CREATE TRIGGER trigger_user_welcome
    AFTER INSERT ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION notify_user_welcome();

-- Profile verification notifications
CREATE OR REPLACE FUNCTION notify_verification_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
    v_template_key VARCHAR(100);
BEGIN
    -- Only notify on verification status changes
    IF TG_OP = 'UPDATE' AND OLD.is_verified = NEW.is_verified THEN
        RETURN NEW;
    END IF;

    v_template_key := CASE 
        WHEN NEW.is_verified = true THEN 'account_verified'
        WHEN NEW.is_verified = false AND OLD.is_verified = true THEN 'account_unverified'
        ELSE NULL
    END;

    IF v_template_key IS NULL THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'user_name', COALESCE(NEW.full_name, NEW.username),
        'username', NEW.username,
        'verification_status', NEW.is_verified
    );

    PERFORM create_smart_notification(
        v_template_key,
        NEW.id,
        v_variables,
        'user_profile',
        NEW.id,
        NULL,
        NULL,
        2
    );

    RETURN NEW;
END;
$$;

-- Create verification trigger
DROP TRIGGER IF EXISTS trigger_verification_notification ON profiles;
CREATE TRIGGER trigger_verification_notification
    AFTER UPDATE OF is_verified ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION notify_verification_status();

-- =====================================================================================
-- SHOP MANAGEMENT TRIGGERS
-- =====================================================================================

-- =====================================================================================
-- CORRECTED SHOP STATUS NOTIFICATION FUNCTION
-- =====================================================================================
-- Fixed to work with your actual shops table structure (is_active, verified columns)

CREATE OR REPLACE FUNCTION notify_shop_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
    v_template_key VARCHAR(100);
    v_owner_name TEXT;
    v_status_change_type TEXT;
BEGIN
    -- Get owner name
    SELECT full_name INTO v_owner_name 
    FROM profiles WHERE id = NEW.user_id;
    
    -- Check for is_active column changes
    IF TG_OP = 'UPDATE' AND OLD.is_active IS DISTINCT FROM NEW.is_active THEN
        
        v_status_change_type := CASE 
            WHEN NEW.is_active = true AND OLD.is_active = false THEN 'shop_reactivated'
            WHEN NEW.is_active = false AND OLD.is_active = true THEN 'shop_deactivated'
            ELSE NULL
        END;
        
        IF v_status_change_type IS NOT NULL THEN
            v_variables := jsonb_build_object(
                'shop_name', NEW.shop_name,
                'shop_id', NEW.id,
                'owner_name', COALESCE(v_owner_name, 'Shop Owner'),
                'is_active', NEW.is_active,
                'change_type', 'activation_status'
            );
            
            PERFORM create_smart_notification(
                v_status_change_type,
                NEW.user_id,
                v_variables,
                'shop',
                NEW.id,
                NULL,
                NULL,
                2  -- Normal priority
            );
        END IF;
    END IF;
    
    -- Check for verified column changes  
    IF TG_OP = 'UPDATE' AND OLD.verified IS DISTINCT FROM NEW.verified THEN
        
        v_template_key := CASE 
            WHEN NEW.verified = true AND OLD.verified = false THEN 'shop_verified'
            WHEN NEW.verified = false AND OLD.verified = true THEN 'shop_verification_revoked'
            ELSE NULL
        END;
        
        IF v_template_key IS NOT NULL THEN
            v_variables := jsonb_build_object(
                'shop_name', NEW.shop_name,
                'shop_id', NEW.id,
                'owner_name', COALESCE(v_owner_name, 'Shop Owner'),
                'verified', NEW.verified,
                'change_type', 'verification_status'
            );
            
            PERFORM create_smart_notification(
                v_template_key,
                NEW.user_id,
                v_variables,
                'shop',
                NEW.id,
                NULL,
                NULL,
                CASE v_template_key
                    WHEN 'shop_verified' THEN 1        -- High priority for verification
                    WHEN 'shop_verification_revoked' THEN 1  -- High priority for revocation
                    ELSE 2
                END
            );
        END IF;
    END IF;
    
    -- Check for new shop creation
    IF TG_OP = 'INSERT' THEN
        v_variables := jsonb_build_object(
            'shop_name', NEW.shop_name,
            'shop_id', NEW.id,
            'owner_name', COALESCE(v_owner_name, 'Shop Owner'),
            'shop_description', COALESCE(NEW.shop_description, ''),
            'created_date', NEW.created_at
        );
        
        PERFORM create_smart_notification(
            'shop_created',
            NEW.user_id,
            v_variables,
            'shop',
            NEW.id,
            NULL,
            NULL,
            2  -- Normal priority
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$;


-- Create shop status trigger
DROP TRIGGER IF EXISTS trigger_shop_status_notification ON shops;
CREATE TRIGGER trigger_shop_status_notification
    AFTER INSERT OR UPDATE OF is_active, verified ON shops
    FOR EACH ROW
    EXECUTE FUNCTION notify_shop_status_change();

-- =====================================================================================
-- COMMUNITY INTERACTION TRIGGERS
-- =====================================================================================

-- Post likes notification
CREATE OR REPLACE FUNCTION notify_post_interaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_post_record RECORD;
    v_variables JSONB;
    v_liker_name TEXT;
BEGIN
    -- Get post and author information
    SELECT p.*, pr.full_name as author_name, pr.id as author_id
    INTO v_post_record
    FROM posts p 
    JOIN profiles pr ON p.user_id = pr.id
    WHERE p.id = NEW.post_id;

    -- Don't notify if user liked their own post
    IF v_post_record.author_id = NEW.user_id THEN
        RETURN NEW;
    END IF;

    -- Get liker name
    SELECT full_name INTO v_liker_name
    FROM profiles WHERE id = NEW.user_id;

    v_variables := jsonb_build_object(
        'liker_name', v_liker_name,
        'liker_id', NEW.user_id,
        'post_id', NEW.post_id,
        'post_preview', LEFT(v_post_record.content, 100) || CASE WHEN LENGTH(v_post_record.content) > 100 THEN '...' ELSE '' END,
        'post_author', v_post_record.author_name
    );

    -- Notify post author
    PERFORM create_smart_notification(
        'post_liked',
        v_post_record.author_id,
        v_variables,
        'post',
        NEW.post_id,
        'user_profile',
        NEW.user_id,
        4
    );

    RETURN NEW;
END;
$$;

-- Create post like trigger (assuming you have a post_likes table)
-- DROP TRIGGER IF EXISTS trigger_post_like_notification ON post_likes;
-- CREATE TRIGGER trigger_post_like_notification
--     AFTER INSERT ON post_likes
--     FOR EACH ROW
--     EXECUTE FUNCTION notify_post_interaction();

-- Connection request notifications
CREATE OR REPLACE FUNCTION notify_connection_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
    v_requester_name TEXT;
    v_requested_name TEXT;
BEGIN
    -- Get names
    SELECT full_name INTO v_requester_name
    FROM profiles WHERE id = NEW.requester_id;
    
    SELECT full_name INTO v_requested_name
    FROM profiles WHERE id = NEW.requested_id;

    v_variables := jsonb_build_object(
        'requester_name', v_requester_name,
        'requester_id', NEW.requester_id,
        'requested_name', v_requested_name,
        'connection_id', NEW.id
    );

    -- Notify the person receiving the request
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
        PERFORM create_smart_notification(
            'connection_request',
            NEW.requested_id,
            v_variables,
            'connection',
            NEW.id,
            'user_profile',
            NEW.requester_id,
            3
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
        -- Notify requester that connection was accepted
        PERFORM create_smart_notification(
            'connection_accepted',
            NEW.requester_id,
            v_variables,
            'connection',
            NEW.id,
            'user_profile',
            NEW.requested_id,
            3
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Create connection trigger
DROP TRIGGER IF EXISTS trigger_connection_notification ON connections;
CREATE TRIGGER trigger_connection_notification
    AFTER INSERT OR UPDATE OF status ON connections
    FOR EACH ROW
    EXECUTE FUNCTION notify_connection_request();

-- =====================================================================================
-- SECURITY AND SYSTEM TRIGGERS
-- =====================================================================================

-- Security alert for login anomalies
CREATE OR REPLACE FUNCTION notify_security_alert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
    v_is_new_device BOOLEAN := false;
    v_is_new_location BOOLEAN := false;
BEGIN
    -- Check for new device (simplified logic)
    IF OLD.device_info::text != NEW.device_info::text THEN
        v_is_new_device := true;
    END IF;

    -- Check for new location (simplified logic)
    IF OLD.last_login_location::text != NEW.last_login_location::text THEN
        v_is_new_location := true;
    END IF;

    -- Only notify for significant changes
    IF NOT (v_is_new_device OR v_is_new_location) THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'user_name', COALESCE(NEW.full_name, NEW.username),
        'device_info', NEW.device_info->>'device' || ' ' || NEW.device_info->>'browser',
        'login_time', NEW.updated_at,
        'login_ip', NEW.last_login_ip,
        'login_location', NEW.last_login_location->>'city' || ', ' || NEW.last_login_location->>'country',
        'is_new_device', v_is_new_device,
        'is_new_location', v_is_new_location
    );

    PERFORM create_smart_notification(
        'security_alert',
        NEW.id,
        v_variables,
        'security',
        NEW.id,
        NULL,
        NULL,
        1 -- High priority for security
    );

    RETURN NEW;
END;
$$;

-- Create security trigger
DROP TRIGGER IF EXISTS trigger_security_alert ON profiles;
CREATE TRIGGER trigger_security_alert
    AFTER UPDATE OF last_login_ip, device_info, last_login_location ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION notify_security_alert();

-- =====================================================================================
-- PERFORMANCE MONITORING TRIGGERS
-- =====================================================================================

-- Monitor notification creation performance
CREATE OR REPLACE FUNCTION log_notification_performance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Log to a separate performance table (if it exists)
    -- INSERT INTO notification_performance_log (
    --     notification_id,
    --     template_key,
    --     recipient_id,
    --     creation_time,
    --     channel_count
    -- ) VALUES (
    --     NEW.id,
    --     NEW.type,
    --     NEW.recipient_id,
    --     NOW(),
    --     array_length(NEW.channels, 1)
    -- );

    RETURN NEW;
END;
$$;

-- Create performance monitoring trigger
DROP TRIGGER IF EXISTS trigger_notification_performance ON notifications;
CREATE TRIGGER trigger_notification_performance
    AFTER INSERT ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION log_notification_performance();

-- =====================================================================================
-- BATCH PROCESSING AND CLEANUP
-- =====================================================================================

-- Function to create digest notifications
CREATE OR REPLACE FUNCTION create_digest_notifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_record RECORD;
    v_digest_count INTEGER := 0;
    v_notifications_count INTEGER;
    v_variables JSONB;
BEGIN
    -- Process users who prefer daily digest
    FOR v_user_record IN 
        SELECT DISTINCT user_id
        FROM notification_preferences
        WHERE frequency = 'daily_digest'
            AND in_app_enabled = true
    LOOP
        -- Count unread notifications for this user
        SELECT COUNT(*) INTO v_notifications_count
        FROM notifications
        WHERE recipient_id = v_user_record.user_id
            AND read_at IS NULL
            AND created_at >= NOW() - INTERVAL '24 hours'
            AND type != 'daily_digest'; -- Don't include previous digests

        IF v_notifications_count > 0 THEN
            v_variables := jsonb_build_object(
                'notification_count', v_notifications_count,
                'user_id', v_user_record.user_id
            );

            PERFORM create_smart_notification(
                'daily_digest',
                v_user_record.user_id,
                v_variables,
                'system',
                v_user_record.user_id,
                NULL,
                NULL,
                3,
                NULL,
                'digest_system'
            );

            v_digest_count := v_digest_count + 1;
        END IF;
    END LOOP;

    RETURN v_digest_count;
END;
$$;

-- =====================================================================================
-- TRIGGER MANAGEMENT UTILITIES
-- =====================================================================================

-- Function to disable all notification triggers (for maintenance)
CREATE OR REPLACE FUNCTION disable_notification_triggers()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    ALTER TABLE orders DISABLE TRIGGER trigger_order_status_notification;
    ALTER TABLE order_payments DISABLE TRIGGER trigger_payment_notification;
    ALTER TABLE reviews DISABLE TRIGGER trigger_review_notification;
    ALTER TABLE profiles DISABLE TRIGGER trigger_user_welcome;
    ALTER TABLE profiles DISABLE TRIGGER trigger_verification_notification;
    ALTER TABLE profiles DISABLE TRIGGER trigger_security_alert;
    ALTER TABLE shops DISABLE TRIGGER trigger_shop_status_notification;
    ALTER TABLE connections DISABLE TRIGGER trigger_connection_notification;
    ALTER TABLE notifications DISABLE TRIGGER trigger_notification_performance;

    RETURN 'All notification triggers disabled';
END;
$$;

-- Function to enable all notification triggers
CREATE OR REPLACE FUNCTION enable_notification_triggers()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    ALTER TABLE orders ENABLE TRIGGER trigger_order_status_notification;
    ALTER TABLE order_payments ENABLE TRIGGER trigger_payment_notification;
    ALTER TABLE reviews ENABLE TRIGGER trigger_review_notification;
    ALTER TABLE profiles ENABLE TRIGGER trigger_user_welcome;
    ALTER TABLE profiles ENABLE TRIGGER trigger_verification_notification;
    ALTER TABLE profiles ENABLE TRIGGER trigger_security_alert;
    ALTER TABLE shops ENABLE TRIGGER trigger_shop_status_notification;
    ALTER TABLE connections ENABLE TRIGGER trigger_connection_notification;
    ALTER TABLE notifications ENABLE TRIGGER trigger_notification_performance;

    RETURN 'All notification triggers enabled';
END;
$$;

-- =====================================================================================
-- NOTIFICATION QUEUE MANAGEMENT
-- =====================================================================================

-- Function to process notification queue (for scheduled notifications)
CREATE OR REPLACE FUNCTION process_notification_queue()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_notification_record RECORD;
    v_processed_count INTEGER := 0;
BEGIN
    -- Process notifications scheduled for now or earlier
    -- Note: This function is now primarily for database cleanup and monitoring
    -- Edge function delivery is handled by the server-side NotificationService
    FOR v_notification_record IN
        SELECT id, channels, scheduled_for
        FROM notifications
        WHERE scheduled_for <= NOW()
            AND delivery_status ? 'pending'
        ORDER BY priority ASC, scheduled_for ASC
        LIMIT 100 -- Process in batches
    LOOP
        -- Update notification status to indicate it's ready for processing
        -- The server-side service will pick this up via realtime subscription
        UPDATE notifications
        SET 
            delivery_status = jsonb_set(
                delivery_status,
                '{processing_status}',
                '"ready_for_delivery"'::jsonb
            ),
            updated_at = NOW()
        WHERE id = v_notification_record.id;
        
        v_processed_count := v_processed_count + 1;
        
        RAISE LOG 'Marked notification % as ready for server-side delivery', v_notification_record.id;
    END LOOP;

    RETURN v_processed_count;
END;
$$;

-- =====================================================================================
-- MONITORING AND HEALTH CHECKS
-- =====================================================================================

-- Function to get notification system health
CREATE OR REPLACE FUNCTION get_notification_system_health()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSONB;
    v_failed_count INTEGER;
    v_pending_count INTEGER;
    v_hourly_rate INTEGER;
BEGIN
    -- Get basic statistics
    SELECT COUNT(*) INTO v_failed_count
    FROM notifications
    WHERE delivery_status ? 'failed'
        AND created_at >= NOW() - INTERVAL '24 hours';

    SELECT COUNT(*) INTO v_pending_count
    FROM notifications
    WHERE delivery_status ? 'pending'
        AND scheduled_for <= NOW();

    SELECT COUNT(*) INTO v_hourly_rate
    FROM notifications
    WHERE created_at >= NOW() - INTERVAL '1 hour';

    v_stats := jsonb_build_object(
        'failed_notifications_24h', v_failed_count,
        'pending_notifications', v_pending_count,
        'hourly_creation_rate', v_hourly_rate,
        'system_healthy', (v_failed_count < 100 AND v_pending_count < 1000),
        'checked_at', NOW()
    );

    RETURN v_stats;
END;
$$;

-- =====================================================================================
-- MIGRATION COMPLETE VERIFICATION
-- =====================================================================================

-- Verify all triggers are properly installed
SELECT 
    schemaname,
    tablename,
    triggername,
    CASE WHEN tgenabled = 'O' THEN 'ENABLED' ELSE 'DISABLED' END as status
FROM pg_trigger pt
JOIN pg_class pc ON pt.tgrelid = pc.oid
JOIN pg_namespace pn ON pc.relnamespace = pn.oid
WHERE pn.nspname = 'public'
    AND pt.tgname LIKE 'trigger_%notification%'
ORDER BY tablename, triggername;

-- =====================================================================================
-- UPGRADE NOTICE
-- =====================================================================================
-- This notification system has been enhanced in migration 073_enhanced_order_notification_system.sql
-- The enhanced system includes:
-- 1. Comprehensive real-life notification scenarios for customers and vendors
-- 2. 16+ notification templates covering complete order lifecycle
-- 3. Improved context types with proper polymorphic associations
-- 4. Enhanced trigger functions with better error handling and performance
-- 5. Multi-vendor order support with individual item notifications
-- 6. Payment processing notifications (success, failure, refunds)
-- 7. Delivery tracking and failure notifications
-- 8. Vendor-specific notifications (new orders, payment received, etc.)
-- 
-- To use the enhanced system, apply migration 073 which will:
-- - Add comprehensive notification templates
-- - Replace basic triggers with enhanced versions
-- - Add proper context types for order entities
-- - Provide utility functions for testing and monitoring
--
-- The enhanced system is backward compatible and will improve notification
-- coverage, reliability, and user experience significantly.
-- =====================================================================================