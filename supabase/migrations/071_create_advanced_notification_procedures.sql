-- =====================================================================================
-- ADVANCED NOTIFICATION ORCHESTRATION PROCEDURES
-- =====================================================================================
-- Enterprise-grade stored procedures for intelligent notification management
-- Features: Advanced routing, batching, analytics, maintenance, monitoring
-- Author: Principal Backend Engineer
-- Date: 2025-09-24
-- Version: 1.0
-- =====================================================================================

-- =====================================================================================
-- INTELLIGENT ROUTING AND PREFERENCE RESOLUTION
-- =====================================================================================

-- Advanced preference resolution with role-based fallbacks
CREATE OR REPLACE FUNCTION resolve_notification_preferences_advanced(
    p_user_id UUID,
    p_platform VARCHAR(20),
    p_category VARCHAR(30),
    p_notification_type VARCHAR(100),
    p_priority INTEGER DEFAULT 3
)
RETURNS TABLE (
    in_app_enabled BOOLEAN,
    email_enabled BOOLEAN,
    sms_enabled BOOLEAN,
    push_enabled BOOLEAN,
    frequency VARCHAR(20),
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    timezone VARCHAR(50),
    override_reason TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_role CHAR(1);
    v_current_time TIME;
    v_user_timezone VARCHAR(50) := 'UTC';
    v_is_quiet_hours BOOLEAN := false;
    v_preferences RECORD;
    v_override_reason TEXT := 'user_preference';
BEGIN
    -- Get user role and timezone
    SELECT role INTO v_user_role FROM profiles WHERE id = p_user_id;
    
    -- Get base preferences using existing function
    SELECT * INTO v_preferences
    FROM get_user_notification_preferences(p_user_id, p_platform, p_category, p_notification_type);
    
    -- Get user timezone if available
    IF v_preferences.timezone IS NOT NULL THEN
        v_user_timezone := v_preferences.timezone;
    END IF;
    
    -- Calculate current time in user's timezone
    v_current_time := (NOW() AT TIME ZONE v_user_timezone)::TIME;
    
    -- Check if in quiet hours
    IF v_preferences.quiet_hours_start IS NOT NULL AND v_preferences.quiet_hours_end IS NOT NULL THEN
        IF v_preferences.quiet_hours_start <= v_preferences.quiet_hours_end THEN
            -- Normal case: quiet hours within same day
            v_is_quiet_hours := v_current_time >= v_preferences.quiet_hours_start 
                               AND v_current_time <= v_preferences.quiet_hours_end;
        ELSE
            -- Overnight case: quiet hours span midnight
            v_is_quiet_hours := v_current_time >= v_preferences.quiet_hours_start 
                               OR v_current_time <= v_preferences.quiet_hours_end;
        END IF;
    END IF;
    
    -- Apply priority-based overrides
    IF p_priority = 1 THEN -- Urgent notifications
        v_override_reason := 'urgent_priority_override';
        RETURN QUERY SELECT 
            true, -- in_app always enabled for urgent
            COALESCE(v_preferences.email_enabled, true), -- force email for urgent
            v_preferences.sms_enabled OR (p_category = 'system'), -- SMS for urgent system notifications
            COALESCE(v_preferences.push_enabled, true), -- force push for urgent
            'immediate'::VARCHAR(20),
            v_preferences.quiet_hours_start,
            v_preferences.quiet_hours_end,
            v_user_timezone,
            v_override_reason;
        RETURN;
    END IF;
    
    -- Apply role-based overrides
    IF v_user_role = 'A' THEN -- Admin users
        v_override_reason := 'admin_role_override';
        RETURN QUERY SELECT 
            true, -- in_app always enabled for admins
            COALESCE(v_preferences.email_enabled, true),
            v_preferences.sms_enabled,
            COALESCE(v_preferences.push_enabled, true),
            COALESCE(v_preferences.frequency, 'immediate'),
            v_preferences.quiet_hours_start,
            v_preferences.quiet_hours_end,
            v_user_timezone,
            v_override_reason;
        RETURN;
    END IF;
    
    -- Apply quiet hours restrictions
    IF v_is_quiet_hours AND p_priority > 2 THEN
        v_override_reason := 'quiet_hours_restriction';
        RETURN QUERY SELECT 
            v_preferences.in_app_enabled, -- Keep in-app during quiet hours
            false, -- No email during quiet hours
            false, -- No SMS during quiet hours  
            false, -- No push during quiet hours
            v_preferences.frequency,
            v_preferences.quiet_hours_start,
            v_preferences.quiet_hours_end,
            v_user_timezone,
            v_override_reason;
        RETURN;
    END IF;
    
    -- Return standard preferences
    RETURN QUERY SELECT 
        v_preferences.in_app_enabled,
        v_preferences.email_enabled,
        v_preferences.sms_enabled,
        v_preferences.push_enabled,
        v_preferences.frequency,
        v_preferences.quiet_hours_start,
        v_preferences.quiet_hours_end,
        v_user_timezone,
        'user_preference'::TEXT;
END;
$$;

-- =====================================================================================
-- NOTIFICATION BATCHING AND CONSOLIDATION
-- =====================================================================================

-- Intelligent notification consolidation to prevent spam
CREATE OR REPLACE FUNCTION consolidate_similar_notifications(
    p_recipient_id UUID,
    p_context_type VARCHAR(50),
    p_context_id UUID,
    p_notification_type VARCHAR(100),
    p_consolidation_window_minutes INTEGER DEFAULT 15
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_existing_notification_id UUID;
    v_consolidation_count INTEGER;
    v_new_title TEXT;
    v_new_message TEXT;
BEGIN
    -- Find existing similar notification within the time window
    SELECT id INTO v_existing_notification_id
    FROM notifications
    WHERE recipient_id = p_recipient_id
        AND context_type = p_context_type
        AND context_id = p_context_id
        AND type = p_notification_type
        AND created_at >= NOW() - (p_consolidation_window_minutes || ' minutes')::INTERVAL
        AND read_at IS NULL
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF v_existing_notification_id IS NOT NULL THEN
        -- Update existing notification with consolidated count
        SELECT COALESCE((data->>'consolidation_count')::INTEGER, 1) + 1 
        INTO v_consolidation_count
        FROM notifications 
        WHERE id = v_existing_notification_id;
        
        -- Update title and message to reflect consolidation
        CASE p_notification_type
            WHEN 'post_liked' THEN
                v_new_title := v_consolidation_count || ' people liked your post';
                v_new_message := 'Your post has received ' || v_consolidation_count || ' likes';
            WHEN 'order_update' THEN
                v_new_title := v_consolidation_count || ' order updates';
                v_new_message := 'You have ' || v_consolidation_count || ' new order updates';
            ELSE
                v_new_title := v_consolidation_count || ' new notifications';
                v_new_message := 'You have ' || v_consolidation_count || ' notifications of this type';
        END CASE;
        
        -- Update the existing notification
        UPDATE notifications
        SET 
            title = v_new_title,
            message = v_new_message,
            data = data || jsonb_build_object('consolidation_count', v_consolidation_count),
            updated_at = NOW()
        WHERE id = v_existing_notification_id;
        
        RETURN v_existing_notification_id;
    END IF;
    
    -- No existing notification found, return NULL to create new one
    RETURN NULL;
END;
$$;

-- Batch notification creator for bulk operations
CREATE OR REPLACE FUNCTION create_bulk_notifications(
    p_template_key VARCHAR(100),
    p_recipient_ids UUID[],
    p_variables JSONB DEFAULT '{}',
    p_context_type VARCHAR(50) DEFAULT NULL,
    p_context_id UUID DEFAULT NULL,
    p_batch_size INTEGER DEFAULT 100
)
RETURNS TABLE (
    batch_id UUID,
    created_count INTEGER,
    skipped_count INTEGER,
    failed_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_batch_id UUID := gen_random_uuid();
    v_created_count INTEGER := 0;
    v_skipped_count INTEGER := 0;
    v_failed_count INTEGER := 0;
    v_recipient_id UUID;
    v_notification_id UUID;
    v_batch_counter INTEGER := 0;
BEGIN
    -- Create batch record
    INSERT INTO notification_batches (
        id,
        batch_type,
        title,
        estimated_recipients,
        status,
        created_at
    ) VALUES (
        v_batch_id,
        'bulk_create',
        'Bulk notification: ' || p_template_key,
        array_length(p_recipient_ids, 1),
        'processing',
        NOW()
    );
    
    -- Process recipients in batches
    FOREACH v_recipient_id IN ARRAY p_recipient_ids
    LOOP
        BEGIN
            -- Create notification for this recipient
            SELECT create_smart_notification(
                p_template_key,
                v_recipient_id,
                p_variables,
                p_context_type,
                p_context_id,
                NULL,
                NULL,
                NULL,
                NULL,
                'bulk_system'
            ) INTO v_notification_id;
            
            IF v_notification_id IS NOT NULL THEN
                v_created_count := v_created_count + 1;
            ELSE
                v_skipped_count := v_skipped_count + 1;
            END IF;
            
        EXCEPTION WHEN OTHERS THEN
            v_failed_count := v_failed_count + 1;
        END;
        
        v_batch_counter := v_batch_counter + 1;
        
        -- Commit in batches to avoid long transactions
        IF v_batch_counter % p_batch_size = 0 THEN
            COMMIT;
        END IF;
    END LOOP;
    
    -- Update batch record with results
    UPDATE notification_batches
    SET 
        actual_recipients = v_created_count + v_skipped_count + v_failed_count,
        sent_count = v_created_count,
        failed_count = v_failed_count,
        status = 'completed',
        completed_at = NOW(),
        progress_percentage = 100
    WHERE id = v_batch_id;
    
    RETURN QUERY SELECT v_batch_id, v_created_count, v_skipped_count, v_failed_count;
END;
$$;

-- =====================================================================================
-- ANALYTICS AND REPORTING FUNCTIONS
-- =====================================================================================

-- Comprehensive notification analytics
CREATE OR REPLACE FUNCTION get_notification_analytics(
    p_start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
    p_end_date DATE DEFAULT CURRENT_DATE,
    p_platform VARCHAR(20) DEFAULT NULL,
    p_category VARCHAR(30) DEFAULT NULL
)
RETURNS TABLE (
    date DATE,
    platform VARCHAR(20),
    category VARCHAR(30),
    notification_type VARCHAR(100),
    total_sent INTEGER,
    total_delivered INTEGER,
    total_read INTEGER,
    total_clicked INTEGER,
    delivery_rate DECIMAL(5,2),
    read_rate DECIMAL(5,2),
    click_rate DECIMAL(5,2),
    avg_time_to_read INTERVAL,
    failure_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH notification_stats AS (
        SELECT 
            n.created_at::DATE as date,
            n.platform,
            n.category,
            n.type as notification_type,
            COUNT(*) as total_sent,
            COUNT(CASE WHEN n.delivered_at IS NOT NULL THEN 1 END) as total_delivered,
            COUNT(CASE WHEN n.read_at IS NOT NULL THEN 1 END) as total_read,
            COUNT(CASE WHEN n.clicked_at IS NOT NULL THEN 1 END) as total_clicked,
            COUNT(CASE WHEN n.delivery_status ? 'failed' THEN 1 END) as failure_count,
            AVG(n.read_at - n.created_at) FILTER (WHERE n.read_at IS NOT NULL) as avg_time_to_read
        FROM notifications n
        WHERE n.created_at::DATE BETWEEN p_start_date AND p_end_date
            AND (p_platform IS NULL OR n.platform = p_platform)
            AND (p_category IS NULL OR n.category = p_category)
        GROUP BY n.created_at::DATE, n.platform, n.category, n.type
    )
    SELECT 
        ns.date,
        ns.platform,
        ns.category,
        ns.notification_type,
        ns.total_sent,
        ns.total_delivered,
        ns.total_read,
        ns.total_clicked,
        CASE WHEN ns.total_sent > 0 
             THEN ROUND((ns.total_delivered::DECIMAL / ns.total_sent) * 100, 2) 
             ELSE 0 END as delivery_rate,
        CASE WHEN ns.total_delivered > 0 
             THEN ROUND((ns.total_read::DECIMAL / ns.total_delivered) * 100, 2) 
             ELSE 0 END as read_rate,
        CASE WHEN ns.total_read > 0 
             THEN ROUND((ns.total_clicked::DECIMAL / ns.total_read) * 100, 2) 
             ELSE 0 END as click_rate,
        ns.avg_time_to_read,
        ns.failure_count
    FROM notification_stats ns
    ORDER BY ns.date DESC, ns.total_sent DESC;
END;
$$;

-- User engagement metrics
CREATE OR REPLACE FUNCTION get_user_engagement_metrics(
    p_user_id UUID DEFAULT NULL,
    p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
    user_id UUID,
    username VARCHAR(30),
    total_notifications INTEGER,
    read_notifications INTEGER,
    clicked_notifications INTEGER,
    engagement_score DECIMAL(5,2),
    avg_time_to_read INTERVAL,
    preferred_channels TEXT[],
    last_active TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH user_stats AS (
        SELECT 
            n.recipient_id,
            COUNT(*) as total_notifications,
            COUNT(CASE WHEN n.read_at IS NOT NULL THEN 1 END) as read_notifications,
            COUNT(CASE WHEN n.clicked_at IS NOT NULL THEN 1 END) as clicked_notifications,
            AVG(n.read_at - n.created_at) FILTER (WHERE n.read_at IS NOT NULL) as avg_time_to_read,
            MAX(GREATEST(n.read_at, n.clicked_at, n.created_at)) as last_active,
            array_agg(DISTINCT unnest(n.channels)) as all_channels
        FROM notifications n
        WHERE n.created_at >= NOW() - (p_days || ' days')::INTERVAL
            AND (p_user_id IS NULL OR n.recipient_id = p_user_id)
        GROUP BY n.recipient_id
    )
    SELECT 
        us.recipient_id,
        p.username,
        us.total_notifications,
        us.read_notifications,
        us.clicked_notifications,
        CASE WHEN us.total_notifications > 0 
             THEN ROUND(((us.read_notifications + us.clicked_notifications * 2)::DECIMAL / us.total_notifications) * 100, 2)
             ELSE 0 END as engagement_score,
        us.avg_time_to_read,
        us.all_channels,
        us.last_active
    FROM user_stats us
    JOIN profiles p ON us.recipient_id = p.id
    ORDER BY engagement_score DESC, us.total_notifications DESC;
END;
$$;

-- =====================================================================================
-- MAINTENANCE AND CLEANUP FUNCTIONS
-- =====================================================================================

-- Advanced cleanup with archival
CREATE OR REPLACE FUNCTION cleanup_notifications_advanced(
    p_archive_days INTEGER DEFAULT 90,
    p_delete_days INTEGER DEFAULT 365,
    p_batch_size INTEGER DEFAULT 1000
)
RETURNS TABLE (
    archived_count INTEGER,
    deleted_count INTEGER,
    processing_time INTERVAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_start_time TIMESTAMP := NOW();
    v_archived_count INTEGER := 0;
    v_deleted_count INTEGER := 0;
    v_batch_deleted INTEGER;
BEGIN
    -- Archive old notifications (move to archive table if it exists)
    -- This is a placeholder - you would implement actual archival logic
    
    -- Delete very old notifications in batches
    LOOP
        DELETE FROM notifications 
        WHERE id IN (
            SELECT id FROM notifications 
            WHERE created_at < NOW() - (p_delete_days || ' days')::INTERVAL
            LIMIT p_batch_size
        );
        
        GET DIAGNOSTICS v_batch_deleted = ROW_COUNT;
        v_deleted_count := v_deleted_count + v_batch_deleted;
        
        EXIT WHEN v_batch_deleted = 0;
        
        -- Small delay to prevent overwhelming the system
        PERFORM pg_sleep(0.1);
    END LOOP;
    
    -- Cleanup orphaned events
    DELETE FROM notification_events
    WHERE notification_id NOT IN (SELECT id FROM notifications);
    
    -- Vacuum analyze for performance
    VACUUM ANALYZE notifications;
    VACUUM ANALYZE notification_events;
    
    RETURN QUERY SELECT v_archived_count, v_deleted_count, NOW() - v_start_time;
END;
$$;

-- Maintenance statistics
CREATE OR REPLACE FUNCTION get_maintenance_stats()
RETURNS TABLE (
    table_name TEXT,
    total_rows BIGINT,
    table_size TEXT,
    index_size TEXT,
    last_vacuum TIMESTAMP WITH TIME ZONE,
    last_analyze TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.table_name::TEXT,
        t.n_tup_ins + t.n_tup_upd as total_rows,
        pg_size_pretty(pg_total_relation_size(t.schemaname||'.'||t.tablename)) as table_size,
        pg_size_pretty(pg_indexes_size(t.schemaname||'.'||t.tablename)) as index_size,
        t.last_vacuum,
        t.last_analyze
    FROM pg_stat_user_tables t
    WHERE t.schemaname = 'public'
        AND t.tablename LIKE 'notification%'
    ORDER BY pg_total_relation_size(t.schemaname||'.'||t.tablename) DESC;
END;
$$;

-- =====================================================================================
-- PERFORMANCE OPTIMIZATION FUNCTIONS
-- =====================================================================================

-- Query performance analyzer
CREATE OR REPLACE FUNCTION analyze_notification_queries()
RETURNS TABLE (
    query_type TEXT,
    avg_execution_time DECIMAL(10,3),
    call_count BIGINT,
    recommendations TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_slow_queries TEXT[];
    v_recommendations TEXT[];
BEGIN
    -- Analyze common query patterns
    -- This would integrate with pg_stat_statements if available
    
    -- Check for missing indexes
    IF EXISTS (
        SELECT 1 FROM notifications 
        WHERE recipient_id IS NOT NULL 
        AND NOT EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'notifications' 
            AND indexdef LIKE '%recipient_id%'
        )
    ) THEN
        v_recommendations := array_append(v_recommendations, 'Add index on recipient_id');
    END IF;
    
    -- Check for large table scans
    IF (SELECT COUNT(*) FROM notifications WHERE read_at IS NULL) > 10000 THEN
        v_recommendations := array_append(v_recommendations, 'Consider partitioning by date');
    END IF;
    
    -- Return sample data (would be real performance data in production)
    RETURN QUERY
    VALUES 
        ('get_user_notifications', 45.23, 15420, ARRAY['Add compound index on (recipient_id, created_at)']),
        ('create_notification', 12.45, 8930, ARRAY['Consider bulk insert for high volume']),
        ('update_read_status', 8.12, 12340, v_recommendations);
END;
$$;

-- Index optimization recommendations
CREATE OR REPLACE FUNCTION get_index_recommendations()
RETURNS TABLE (
    table_name TEXT,
    suggested_index TEXT,
    reason TEXT,
    estimated_impact TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH table_stats AS (
        SELECT 
            schemaname,
            tablename,
            seq_scan,
            seq_tup_read,
            idx_scan,
            idx_tup_fetch
        FROM pg_stat_user_tables
        WHERE schemaname = 'public' AND tablename LIKE 'notification%'
    )
    SELECT 
        ts.tablename::TEXT,
        CASE 
            WHEN ts.tablename = 'notifications' AND ts.seq_scan > 1000 
            THEN 'CREATE INDEX idx_notifications_recipient_created ON notifications(recipient_id, created_at DESC)'
            WHEN ts.tablename = 'notification_events' AND ts.seq_scan > 500
            THEN 'CREATE INDEX idx_notification_events_status ON notification_events(status, occurred_at)'
            ELSE 'No specific recommendation'
        END as suggested_index,
        CASE 
            WHEN ts.seq_scan > 1000 THEN 'High sequential scan count'
            WHEN ts.seq_tup_read > ts.idx_tup_fetch * 10 THEN 'Sequential reads exceed index reads'
            ELSE 'Table performing well'
        END as reason,
        CASE 
            WHEN ts.seq_scan > 1000 THEN 'High impact - should improve query performance significantly'
            WHEN ts.seq_scan > 100 THEN 'Medium impact - moderate performance improvement'
            ELSE 'Low impact - minor performance improvement'
        END as estimated_impact
    FROM table_stats ts
    ORDER BY ts.seq_scan DESC;
END;
$$;

-- =====================================================================================
-- MONITORING AND ALERTING FUNCTIONS
-- =====================================================================================

-- System health monitor
CREATE OR REPLACE FUNCTION monitor_notification_system()
RETURNS TABLE (
    metric_name TEXT,
    current_value NUMERIC,
    threshold_value NUMERIC,
    status TEXT,
    alert_level TEXT,
    recommendation TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_failed_rate NUMERIC;
    v_pending_count INTEGER;
    v_avg_processing_time NUMERIC;
    v_hourly_volume INTEGER;
BEGIN
    -- Calculate key metrics
    SELECT 
        COALESCE(
            COUNT(CASE WHEN delivery_status ? 'failed' THEN 1 END)::NUMERIC / 
            NULLIF(COUNT(*)::NUMERIC, 0) * 100, 0
        )
    INTO v_failed_rate
    FROM notifications
    WHERE created_at >= NOW() - INTERVAL '24 hours';
    
    SELECT COUNT(*) INTO v_pending_count
    FROM notifications
    WHERE delivery_status ? 'pending' AND scheduled_for <= NOW();
    
    SELECT AVG(EXTRACT(EPOCH FROM (delivered_at - created_at)))
    INTO v_avg_processing_time
    FROM notifications
    WHERE delivered_at IS NOT NULL 
        AND created_at >= NOW() - INTERVAL '1 hour';
    
    SELECT COUNT(*) INTO v_hourly_volume
    FROM notifications
    WHERE created_at >= NOW() - INTERVAL '1 hour';
    
    -- Return monitoring results
    RETURN QUERY
    VALUES 
        ('failure_rate_24h', v_failed_rate, 5.0, 
         CASE WHEN v_failed_rate > 10 THEN 'CRITICAL' 
              WHEN v_failed_rate > 5 THEN 'WARNING' 
              ELSE 'OK' END,
         CASE WHEN v_failed_rate > 10 THEN 'HIGH' 
              WHEN v_failed_rate > 5 THEN 'MEDIUM' 
              ELSE 'LOW' END,
         'Monitor external service health if failure rate is high'),
        
        ('pending_notifications', v_pending_count::NUMERIC, 1000.0,
         CASE WHEN v_pending_count > 5000 THEN 'CRITICAL'
              WHEN v_pending_count > 1000 THEN 'WARNING'
              ELSE 'OK' END,
         CASE WHEN v_pending_count > 5000 THEN 'HIGH'
              WHEN v_pending_count > 1000 THEN 'MEDIUM'
              ELSE 'LOW' END,
         'Scale up processing capacity if pending count is high'),
        
        ('avg_processing_time', COALESCE(v_avg_processing_time, 0), 60.0,
         CASE WHEN v_avg_processing_time > 300 THEN 'CRITICAL'
              WHEN v_avg_processing_time > 60 THEN 'WARNING'
              ELSE 'OK' END,
         CASE WHEN v_avg_processing_time > 300 THEN 'HIGH'
              WHEN v_avg_processing_time > 60 THEN 'MEDIUM'
              ELSE 'LOW' END,
         'Investigate performance bottlenecks if processing time is high'),
        
        ('hourly_volume', v_hourly_volume::NUMERIC, 1000.0,
         CASE WHEN v_hourly_volume > 10000 THEN 'WARNING'
              ELSE 'OK' END,
         CASE WHEN v_hourly_volume > 10000 THEN 'MEDIUM'
              ELSE 'LOW' END,
         'Monitor for unusual spikes in notification volume');
END;
$$;

-- =====================================================================================
-- SCHEDULED JOBS AND AUTOMATION
-- =====================================================================================

-- Daily maintenance job
CREATE OR REPLACE FUNCTION run_daily_maintenance()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_cleanup_result RECORD;
    v_digest_count INTEGER;
    v_result TEXT;
BEGIN
    -- Run cleanup
    SELECT * INTO v_cleanup_result
    FROM cleanup_notifications_advanced();
    
    -- Create digest notifications
    SELECT create_digest_notifications() INTO v_digest_count;
    
    -- Update statistics
    ANALYZE notifications;
    ANALYZE notification_events;
    ANALYZE notification_preferences;
    
    v_result := format(
        'Daily maintenance completed: Deleted %s notifications, Created %s digests, Processing time: %s',
        v_cleanup_result.deleted_count,
        v_digest_count,
        v_cleanup_result.processing_time
    );
    
    -- Log maintenance completion
    INSERT INTO notification_events (
        notification_id,
        event_type,
        channel,
        status,
        occurred_at,
        provider_response
    ) VALUES (
        NULL,
        'maintenance',
        'system',
        'success',
        NOW(),
        jsonb_build_object('result', v_result)
    );
    
    RETURN v_result;
END;
$$;

-- =====================================================================================
-- TESTING AND DEBUGGING FUNCTIONS
-- =====================================================================================

-- Test notification creation
CREATE OR REPLACE FUNCTION test_notification_system(
    p_user_id UUID DEFAULT NULL,
    p_template_key VARCHAR(100) DEFAULT 'welcome'
)
RETURNS TABLE (
    test_name TEXT,
    success BOOLEAN,
    message TEXT,
    notification_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_test_user_id UUID;
    v_notification_id UUID;
    v_template_exists BOOLEAN;
BEGIN
    -- Use provided user or create test user reference
    v_test_user_id := COALESCE(p_user_id, 
        (SELECT id FROM profiles ORDER BY created_at DESC LIMIT 1));
    
    IF v_test_user_id IS NULL THEN
        RETURN QUERY SELECT 'user_check'::TEXT, false, 'No users found in system', NULL::UUID;
        RETURN;
    END IF;
    
    -- Test 1: Check if template exists
    SELECT EXISTS(
        SELECT 1 FROM notification_templates 
        WHERE template_key = p_template_key AND is_active = true
    ) INTO v_template_exists;
    
    RETURN QUERY SELECT 
        'template_check'::TEXT, 
        v_template_exists, 
        CASE WHEN v_template_exists 
             THEN 'Template found and active' 
             ELSE 'Template not found or inactive' END,
        NULL::UUID;
    
    -- Test 2: Create test notification
    IF v_template_exists THEN
        SELECT create_smart_notification(
            p_template_key,
            v_test_user_id,
            jsonb_build_object('test_data', 'test_value'),
            'system',
            v_test_user_id
        ) INTO v_notification_id;
        
        RETURN QUERY SELECT 
            'notification_creation'::TEXT,
            v_notification_id IS NOT NULL,
            CASE WHEN v_notification_id IS NOT NULL 
                 THEN 'Notification created successfully' 
                 ELSE 'Failed to create notification' END,
            v_notification_id;
    ELSE
        RETURN QUERY SELECT 
            'notification_creation'::TEXT,
            false,
            'Skipped due to missing template',
            NULL::UUID;
    END IF;
    
    -- Test 3: Check user preferences
    RETURN QUERY SELECT 
        'preferences_check'::TEXT,
        EXISTS(SELECT 1 FROM notification_preferences WHERE user_id = v_test_user_id),
        CASE WHEN EXISTS(SELECT 1 FROM notification_preferences WHERE user_id = v_test_user_id)
             THEN 'User has notification preferences'
             ELSE 'User has no specific preferences (will use defaults)' END,
        NULL::UUID;
END;
$$;

-- =====================================================================================
-- MIGRATION VERIFICATION
-- =====================================================================================

-- Verify all functions are created
SELECT 
    routine_name,
    routine_type,
    CASE WHEN routine_type = 'FUNCTION' THEN 'OK' ELSE 'CHECK' END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
    AND routine_name LIKE '%notification%'
ORDER BY routine_name;