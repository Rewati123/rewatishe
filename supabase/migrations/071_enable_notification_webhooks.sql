-- =====================================================================================
-- NOTIFICATION SYSTEM WEBHOOK SETUP - FINAL CORRECTED VERSION
-- =====================================================================================

-- Enable the http extension for making HTTP requests from PostgreSQL
CREATE EXTENSION IF NOT EXISTS http;

-- HTTP extension implementation
CREATE OR REPLACE FUNCTION call_edge_function_async_http(
    function_name TEXT,
    payload JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    edge_function_url TEXT;
    service_role_key TEXT;
    supabase_url TEXT;
    response TEXT;
BEGIN
    -- Get environment variables from database settings
    BEGIN
        supabase_url := current_setting('app.supabase_url');
    EXCEPTION
        WHEN OTHERS THEN
            supabase_url := 'https://zsaqrrzwygzwrlzgymxk.supabase.co';
    END;
    
    BEGIN
        service_role_key := current_setting('app.service_role_key');
    EXCEPTION
        WHEN OTHERS THEN
            service_role_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpzYXFycnp3eWd6d3Jsemd5bXhrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTI1NjAzMywiZXhwIjoyMDY2ODMyMDMzfQ.VMJliCU-UdarTyKnrD9O3lioaeYIg2AgGkmq7UBUGSs';
    END;
    
    -- Construct edge function URL
    edge_function_url := supabase_url || '/functions/v1/' || function_name;
    
    -- Call the edge function using http extension
    BEGIN
        SELECT content INTO response FROM http((
            'POST',
            edge_function_url,
            ARRAY[
                http_header('Content-Type', 'application/json'),
                http_header('Authorization', 'Bearer ' || service_role_key)
            ],
            'application/json',
            payload::text
        )::http_request);
        
        RAISE LOG 'Successfully called edge function %: %', function_name, response;
        
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'Failed to call edge function via http %: %', function_name, SQLERRM;
    END;
    
    RETURN;
END;
$$;

-- pg_net implementation
CREATE OR REPLACE FUNCTION call_edge_function_via_pgnet(
    function_name TEXT,
    payload JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    edge_function_url TEXT;
    service_role_key TEXT;
    supabase_url TEXT;
    request_id BIGINT;
BEGIN
    -- Get environment variables
    BEGIN
        supabase_url := current_setting('app.supabase_url');
    EXCEPTION
        WHEN OTHERS THEN
            supabase_url := 'https://zsaqrrzwygzwrlzgymxk.supabase.co';
    END;
    
    BEGIN
        service_role_key := current_setting('app.service_role_key');
    EXCEPTION
        WHEN OTHERS THEN
            service_role_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpzYXFycnp3eWd6d3Jsemd5bXhrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTI1NjAzMywiZXhwIjoyMDY2ODMyMDMzfQ.VMJliCU-UdarTyKnrD9O3lioaeYIg2AgGkmq7UBUGSs';
    END;
    
    -- Construct edge function URL
    edge_function_url := supabase_url || '/functions/v1/' || function_name;
    
    -- Call using pg_net (Supabase's HTTP client)
    BEGIN
        SELECT net.http_post(
            url := edge_function_url,
            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'Authorization', 'Bearer ' || service_role_key
            ),
            body := payload
        ) INTO request_id;
        
        RAISE LOG 'Edge function call queued with request_id: %', request_id;
        
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'Failed to call edge function via pg_net %: %', function_name, SQLERRM;
    END;
    
    RETURN;
END;
$$;

-- Main function with JSONB parameter (this is what your triggers will call)
CREATE OR REPLACE FUNCTION call_edge_function_async(
    function_name TEXT,
    payload JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Try pg_net first (Supabase's preferred method)
    BEGIN
        PERFORM call_edge_function_via_pgnet(function_name, payload);
        RAISE LOG 'Successfully called edge function % via pg_net', function_name;
        RETURN;
    EXCEPTION
        WHEN OTHERS THEN
            RAISE LOG 'pg_net failed for %, trying http extension: %', function_name, SQLERRM;
    END;
    
    -- Fallback to http extension
    BEGIN
        PERFORM call_edge_function_async_http(function_name, payload);
        RAISE LOG 'Successfully called edge function % via http extension', function_name;
        RETURN;
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'All methods failed for edge function %: %', function_name, SQLERRM;
    END;
END;
$$;

-- Overloaded function that accepts JSON and converts to JSONB
CREATE OR REPLACE FUNCTION call_edge_function_async(
    function_name TEXT,
    payload JSON
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Convert JSON to JSONB and call the main function
    PERFORM call_edge_function_async(function_name, payload::JSONB);
END;
$$;

-- =====================================================================================
-- SCHEDULED NOTIFICATION PROCESSING FUNCTIONS
-- =====================================================================================

-- Function to manually trigger scheduled notification processing
CREATE OR REPLACE FUNCTION process_scheduled_notifications_now()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count INTEGER;
    v_processed INTEGER := 0;
    v_notification_record RECORD;
    v_result JSONB;
BEGIN
    -- Count overdue notifications
    SELECT COUNT(*) INTO v_count
    FROM notifications
    WHERE scheduled_for IS NOT NULL
        AND scheduled_for <= NOW()
        AND (delivery_status->>'in_app' = 'pending' OR delivery_status->>'scheduler' != 'delivered');

    -- If no notifications to process, return early
    IF v_count = 0 THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'No scheduled notifications to process',
            'processed_count', 0,
            'total_overdue', 0
        );
    END IF;

    -- Process notifications by calling the scheduled processor
    BEGIN
        PERFORM call_edge_function_async(
            'process-scheduled-notifications',
            jsonb_build_object('trigger', 'manual', 'timestamp', NOW())
        );
        
        v_result := jsonb_build_object(
            'success', true,
            'message', 'Scheduled notification processing triggered',
            'total_overdue', v_count,
            'processing_started', true
        );
        
    EXCEPTION
        WHEN OTHERS THEN
            v_result := jsonb_build_object(
                'success', false,
                'message', 'Failed to trigger scheduled notification processing',
                'error', SQLERRM,
                'total_overdue', v_count
            );
    END;

    RETURN v_result;
END;
$$;

-- Function to get scheduled notification statistics
CREATE OR REPLACE FUNCTION get_scheduled_notification_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSONB;
    v_total INTEGER;
    v_overdue INTEGER;
    v_upcoming INTEGER;
    v_failed INTEGER;
BEGIN
    -- Total scheduled notifications
    SELECT COUNT(*) INTO v_total
    FROM notifications
    WHERE scheduled_for IS NOT NULL;

    -- Overdue notifications (past scheduled time but not delivered)
    SELECT COUNT(*) INTO v_overdue
    FROM notifications
    WHERE scheduled_for IS NOT NULL
        AND scheduled_for <= NOW()
        AND (delivery_status->>'in_app' = 'pending' OR delivery_status->>'scheduler' != 'delivered');

    -- Upcoming notifications
    SELECT COUNT(*) INTO v_upcoming
    FROM notifications
    WHERE scheduled_for IS NOT NULL
        AND scheduled_for > NOW();

    -- Failed scheduler deliveries
    SELECT COUNT(*) INTO v_failed
    FROM notifications
    WHERE scheduled_for IS NOT NULL
        AND delivery_status->>'scheduler' = 'failed';

    v_stats := jsonb_build_object(
        'total_scheduled', v_total,
        'overdue', v_overdue,
        'upcoming', v_upcoming,
        'failed', v_failed,
        'timestamp', NOW()
    );

    RETURN v_stats;
END;
$$;

-- =====================================================================================
-- IMPROVED NOTIFICATION MANAGEMENT FUNCTIONS
-- =====================================================================================

-- Function to reschedule a notification
CREATE OR REPLACE FUNCTION reschedule_notification(
    p_notification_id UUID,
    p_new_scheduled_time TIMESTAMP WITH TIME ZONE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
    v_notification RECORD;
BEGIN
    -- Check if notification exists and can be rescheduled
    SELECT * INTO v_notification
    FROM notifications
    WHERE id = p_notification_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Notification not found'
        );
    END IF;

    -- Check if notification is already delivered
    IF v_notification.delivered_at IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Cannot reschedule already delivered notification'
        );
    END IF;

    -- Update the scheduled time
    UPDATE notifications
    SET 
        scheduled_for = p_new_scheduled_time,
        updated_at = NOW(),
        delivery_status = jsonb_set(
            COALESCE(delivery_status, '{}'::jsonb),
            '{scheduler}',
            '"pending"'
        )
    WHERE id = p_notification_id;

    -- Log the reschedule event
    INSERT INTO notification_events (
        notification_id,
        event_type,
        channel,
        status,
        provider_response
    ) VALUES (
        p_notification_id,
        'rescheduled',
        'system',
        'success',
        jsonb_build_object(
            'old_scheduled_for', v_notification.scheduled_for,
            'new_scheduled_for', p_new_scheduled_time,
            'rescheduled_at', NOW()
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Notification rescheduled successfully',
        'notification_id', p_notification_id,
        'old_scheduled_for', v_notification.scheduled_for,
        'new_scheduled_for', p_new_scheduled_time
    );
END;
$$;

-- Function to cancel a scheduled notification
CREATE OR REPLACE FUNCTION cancel_scheduled_notification(
    p_notification_id UUID,
    p_reason TEXT DEFAULT 'Manual cancellation'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
    v_notification RECORD;
BEGIN
    -- Check if notification exists
    SELECT * INTO v_notification
    FROM notifications
    WHERE id = p_notification_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Notification not found'
        );
    END IF;

    -- Check if notification is already delivered
    IF v_notification.delivered_at IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Cannot cancel already delivered notification'
        );
    END IF;

    -- Cancel the notification
    UPDATE notifications
    SET 
        dismissed_at = NOW(),
        updated_at = NOW(),
        delivery_status = jsonb_set(
            COALESCE(delivery_status, '{}'::jsonb),
            '{scheduler}',
            '"cancelled"'
        ),
        metadata = jsonb_set(
            COALESCE(metadata, '{}'::jsonb),
            '{cancellation_reason}',
            to_jsonb(p_reason)
        )
    WHERE id = p_notification_id;

    -- Log the cancellation event
    INSERT INTO notification_events (
        notification_id,
        event_type,
        channel,
        status,
        provider_response
    ) VALUES (
        p_notification_id,
        'cancelled',
        'system',
        'success',
        jsonb_build_object(
            'reason', p_reason,
            'cancelled_at', NOW(),
            'was_scheduled_for', v_notification.scheduled_for
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Notification cancelled successfully',
        'notification_id', p_notification_id,
        'reason', p_reason
    );
END;
$$;

-- Test the system
-- SELECT test_edge_function_connectivity();
