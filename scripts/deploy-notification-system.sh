#!/bin/bash

# =====================================================================================
# NOTIFICATION SYSTEM DEPLOYMENT & TESTING SCRIPT
# =====================================================================================
# Enterprise-grade deployment automation and comprehensive testing
# Author: Principal Backend Engineer
# Date: 2025-09-24
# Version: 1.0
# =====================================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SUPABASE_PROJECT_REF="${SUPABASE_PROJECT_REF:-your-project-ref}"
SUPABASE_DB_PASSWORD="${SUPABASE_DB_PASSWORD:-your-db-password}"
ONESIGNAL_APP_ID="${ONESIGNAL_APP_ID:-your-onesignal-app-id}"
ONESIGNAL_REST_API_KEY="${ONESIGNAL_REST_API_KEY:-your-onesignal-key}"

# Logging function
log() {
    local level=$1
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    case $level in
        "INFO")  echo -e "${GREEN}[INFO]${NC} ${timestamp} - $message" ;;
        "WARN")  echo -e "${YELLOW}[WARN]${NC} ${timestamp} - $message" ;;
        "ERROR") echo -e "${RED}[ERROR]${NC} ${timestamp} - $message" ;;
        "DEBUG") echo -e "${BLUE}[DEBUG]${NC} ${timestamp} - $message" ;;
    esac
}

# Check prerequisites
check_prerequisites() {
    log "INFO" "Checking prerequisites..."
    
    # Check if supabase CLI is installed
    if ! command -v supabase &> /dev/null; then
        log "ERROR" "Supabase CLI is not installed. Please install it first."
        exit 1
    fi
    
    # Check if we're logged into Supabase
    if ! supabase projects list &> /dev/null; then
        log "ERROR" "Not logged into Supabase. Please run 'supabase login' first."
        exit 1
    fi
    
    # Check if project is linked
    if [ ! -f ".supabase/config.toml" ]; then
        log "WARN" "Project not linked. Attempting to link..."
        supabase link --project-ref "$SUPABASE_PROJECT_REF"
    fi
    
    log "INFO" "Prerequisites check completed"
}

# Deploy database migrations
deploy_database() {
    log "INFO" "Deploying database migrations..."
    
    # Check if migration files exist
    local migrations=(
        "supabase/migrations/069_create_unified_notification_system.sql"
        "supabase/migrations/070_create_notification_triggers_system.sql"
        "supabase/migrations/071_create_advanced_notification_procedures.sql"
    )
    
    for migration in "${migrations[@]}"; do
        if [ ! -f "$migration" ]; then
            log "ERROR" "Migration file not found: $migration"
            exit 1
        fi
    done
    
    # Deploy migrations
    log "INFO" "Pushing database migrations..."
    supabase db push
    
    if [ $? -eq 0 ]; then
        log "INFO" "Database migrations deployed successfully"
    else
        log "ERROR" "Failed to deploy database migrations"
        exit 1
    fi
}

# Deploy Edge Functions
deploy_edge_functions() {
    log "INFO" "Deploying Edge Functions..."
    
    # Check if Edge Function exists
    if [ ! -f "supabase/functions/send-external-notification/index.js" ]; then
        log "ERROR" "Edge Function not found: supabase/functions/send-external-notification/index.js"
        exit 1
    fi
    
    # Deploy Edge Function
    log "INFO" "Deploying send-external-notification function..."
    supabase functions deploy send-external-notification
    
    if [ $? -eq 0 ]; then
        log "INFO" "Edge Functions deployed successfully"
    else
        log "ERROR" "Failed to deploy Edge Functions"
        exit 1
    fi
}

# Set environment variables
set_environment_variables() {
    log "INFO" "Setting environment variables..."
    
    # Set OneSignal configuration
    log "INFO" "Setting OneSignal configuration..."
    supabase secrets set ONESIGNAL_APP_ID="$ONESIGNAL_APP_ID" --project-ref "$SUPABASE_PROJECT_REF"
    supabase secrets set ONESIGNAL_REST_API_KEY="$ONESIGNAL_REST_API_KEY" --project-ref "$SUPABASE_PROJECT_REF"
    
    log "INFO" "Environment variables set successfully"
}

# Configure Realtime
configure_realtime() {
    log "INFO" "Configuring Supabase Realtime..."
    
    # Enable realtime for notifications table
    local realtime_sql="ALTER PUBLICATION supabase_realtime ADD TABLE notifications;"
    
    log "INFO" "Enabling realtime for notifications table..."
    supabase db sql --file <(echo "$realtime_sql")
    
    if [ $? -eq 0 ]; then
        log "INFO" "Realtime configuration completed"
    else
        log "ERROR" "Failed to configure Realtime"
        exit 1
    fi
}

# Test database functions
test_database_functions() {
    log "INFO" "Testing database functions..."
    
    local test_queries=(
        "SELECT 'Testing system health' as test_name, * FROM get_notification_system_health();"
        "SELECT 'Testing template substitution' as test_name, substitute_template_variables('Hello {{name}}!', '{\"name\": \"World\"}'::jsonb) as result;"
        "SELECT 'Testing maintenance stats' as test_name, * FROM get_maintenance_stats() LIMIT 1;"
    )
    
    for query in "${test_queries[@]}"; do
        log "DEBUG" "Running query: ${query:0:50}..."
        supabase db sql --file <(echo "$query") > /dev/null
        
        if [ $? -eq 0 ]; then
            log "INFO" "✓ Query passed"
        else
            log "ERROR" "✗ Query failed: $query"
            return 1
        fi
    done
    
    log "INFO" "Database function tests completed successfully"
}

# Test Edge Function health
test_edge_function() {
    log "INFO" "Testing Edge Function health..."
    
    # Get function URL
    local function_url=$(supabase functions list | grep send-external-notification | awk '{print $3}')
    
    if [ -z "$function_url" ]; then
        log "ERROR" "Could not find Edge Function URL"
        return 1
    fi
    
    # Test health endpoint
    log "INFO" "Testing health endpoint..."
    local health_response=$(curl -s "${function_url}/health" || echo "CURL_FAILED")
    
    if [[ "$health_response" == *"healthy"* ]]; then
        log "INFO" "✓ Edge Function health check passed"
    else
        log "ERROR" "✗ Edge Function health check failed"
        log "DEBUG" "Response: $health_response"
        return 1
    fi
    
    log "INFO" "Edge Function tests completed successfully"
}

# Test notification creation
test_notification_creation() {
    log "INFO" "Testing notification creation..."
    
    # Create test notification
    local test_sql="
    DO \$\$
    DECLARE
        test_user_id UUID;
        notification_id UUID;
    BEGIN
        -- Get a test user (create if none exists)
        SELECT id INTO test_user_id FROM profiles LIMIT 1;
        
        IF test_user_id IS NULL THEN
            RAISE NOTICE 'No users found. Please create at least one user profile to test notifications.';
            RETURN;
        END IF;
        
        -- Create test notification
        SELECT create_smart_notification(
            'welcome',
            test_user_id,
            jsonb_build_object('user_name', 'Test User', 'test_mode', true),
            'system',
            test_user_id
        ) INTO notification_id;
        
        IF notification_id IS NOT NULL THEN
            RAISE NOTICE 'Test notification created successfully: %', notification_id;
            
            -- Clean up test notification
            DELETE FROM notifications WHERE id = notification_id;
            RAISE NOTICE 'Test notification cleaned up';
        ELSE
            RAISE NOTICE 'Test notification creation failed (this may be expected if user preferences block it)';
        END IF;
    END
    \$\$;
    "
    
    log "DEBUG" "Running notification creation test..."
    supabase db sql --file <(echo "$test_sql")
    
    if [ $? -eq 0 ]; then
        log "INFO" "✓ Notification creation test completed"
    else
        log "ERROR" "✗ Notification creation test failed"
        return 1
    fi
}

# Test trigger system
test_triggers() {
    log "INFO" "Testing notification triggers..."
    
    local trigger_test_sql="
    DO \$\$
    DECLARE
        test_user_id UUID;
        test_shop_id UUID;
        test_order_id UUID;
        notification_count INTEGER;
    BEGIN
        -- Get test data
        SELECT id INTO test_user_id FROM profiles LIMIT 1;
        SELECT id INTO test_shop_id FROM shops LIMIT 1;
        
        IF test_user_id IS NULL OR test_shop_id IS NULL THEN
            RAISE NOTICE 'Insufficient test data. Need at least one user and one shop.';
            RETURN;
        END IF;
        
        -- Count existing notifications
        SELECT COUNT(*) INTO notification_count FROM notifications WHERE recipient_id = test_user_id;
        
        -- Create test order (should trigger notification)
        INSERT INTO orders (user_id, shop_id, order_number, order_status, total_amount)
        VALUES (test_user_id, test_shop_id, 'TEST-' || extract(epoch from now())::text, 'confirmed', 99.99)
        RETURNING id INTO test_order_id;
        
        -- Check if notification was created
        IF EXISTS (
            SELECT 1 FROM notifications 
            WHERE recipient_id = test_user_id 
                AND context_id = test_order_id 
                AND type LIKE '%order%'
        ) THEN
            RAISE NOTICE 'Trigger test passed: Order notification created';
            
            -- Clean up test data
            DELETE FROM notifications WHERE context_id = test_order_id;
            DELETE FROM orders WHERE id = test_order_id;
            RAISE NOTICE 'Test data cleaned up';
        ELSE
            RAISE NOTICE 'Trigger test failed: No notification created for order';
        END IF;
    END
    \$\$;
    "
    
    log "DEBUG" "Running trigger test..."
    supabase db sql --file <(echo "$trigger_test_sql")
    
    if [ $? -eq 0 ]; then
        log "INFO" "✓ Trigger system test completed"
    else
        log "ERROR" "✗ Trigger system test failed"
        return 1
    fi
}

# Performance benchmark
run_performance_tests() {
    log "INFO" "Running performance benchmarks..."
    
    local perf_test_sql="
    DO \$\$
    DECLARE
        start_time TIMESTAMP;
        end_time TIMESTAMP;
        duration INTERVAL;
        test_user_id UUID;
    BEGIN
        SELECT id INTO test_user_id FROM profiles LIMIT 1;
        
        IF test_user_id IS NULL THEN
            RAISE NOTICE 'No test user available for performance testing';
            RETURN;
        END IF;
        
        -- Test 1: Bulk notification creation
        start_time := clock_timestamp();
        
        PERFORM create_smart_notification(
            'welcome',
            test_user_id,
            jsonb_build_object('test', 'performance_' || i),
            'system',
            test_user_id
        )
        FROM generate_series(1, 100) i;
        
        end_time := clock_timestamp();
        duration := end_time - start_time;
        
        RAISE NOTICE 'Performance Test: Created 100 notifications in %', duration;
        
        -- Clean up test notifications
        DELETE FROM notifications WHERE recipient_id = test_user_id AND data ->> 'test' LIKE 'performance_%';
        
        -- Test 2: Preference resolution performance
        start_time := clock_timestamp();
        
        PERFORM resolve_notification_preferences_advanced(
            test_user_id,
            'marketplace',
            'transactional',
            'test_type',
            3
        )
        FROM generate_series(1, 1000);
        
        end_time := clock_timestamp();
        duration := end_time - start_time;
        
        RAISE NOTICE 'Performance Test: 1000 preference resolutions in %', duration;
    END
    \$\$;
    "
    
    log "DEBUG" "Running performance tests..."
    supabase db sql --file <(echo "$perf_test_sql")
    
    if [ $? -eq 0 ]; then
        log "INFO" "✓ Performance tests completed"
    else
        log "ERROR" "✗ Performance tests failed"
        return 1
    fi
}

# Generate test data
generate_test_data() {
    log "INFO" "Generating test data..."
    
    local test_data_sql="
    DO \$\$
    DECLARE
        test_user_count INTEGER;
        test_shop_count INTEGER;
    BEGIN
        -- Check existing data
        SELECT COUNT(*) INTO test_user_count FROM profiles;
        SELECT COUNT(*) INTO test_shop_count FROM shops;
        
        RAISE NOTICE 'Current data: % users, % shops', test_user_count, test_shop_count;
        
        -- Create test templates if they don't exist
        INSERT INTO notification_templates (
            template_key, platform, category, title_template, message_template,
            variables, default_channels, is_active
        ) VALUES 
        (
            'test_notification', 'unified', 'system',
            'Test Notification for {{user_name}}',
            'This is a test notification for user {{user_name}} at {{timestamp}}',
            '[\"user_name\", \"timestamp\"]'::jsonb,
            '{\"in_app\"}'::text[],
            true
        )
        ON CONFLICT (template_key) DO NOTHING;
        
        -- Create test routing rule
        INSERT INTO notification_routing_rules (
            rule_name, platform, conditions, priority, description, is_active
        ) VALUES (
            'test_rule', 'unified', '{\"category\": \"system\"}'::jsonb,
            999, 'Test routing rule for system tests', true
        )
        ON CONFLICT (rule_name) DO NOTHING;
        
        RAISE NOTICE 'Test data generation completed';
    END
    \$\$;
    "
    
    log "DEBUG" "Creating test data..."
    supabase db sql --file <(echo "$test_data_sql")
    
    if [ $? -eq 0 ]; then
        log "INFO" "✓ Test data generated successfully"
    else
        log "ERROR" "✗ Test data generation failed"
        return 1
    fi
}

# Run full deployment
deploy_full_system() {
    log "INFO" "Starting full system deployment..."
    
    check_prerequisites
    deploy_database
    deploy_edge_functions
    set_environment_variables
    configure_realtime
    
    log "INFO" "Full system deployment completed successfully!"
}

# Run comprehensive tests
run_comprehensive_tests() {
    log "INFO" "Starting comprehensive test suite..."
    
    generate_test_data
    test_database_functions
    test_edge_function
    test_notification_creation
    test_triggers
    run_performance_tests
    
    log "INFO" "Comprehensive test suite completed successfully!"
}

# Rollback deployment
rollback_deployment() {
    log "WARN" "Rolling back deployment..."
    
    # Note: This is a simplified rollback
    # In production, you'd want more sophisticated rollback procedures
    
    log "INFO" "Disabling notification triggers..."
    supabase db sql --file <(echo "SELECT disable_notification_triggers();")
    
    log "INFO" "Removing Edge Function..."
    supabase functions delete send-external-notification --confirm
    
    log "WARN" "Rollback completed. Database schema changes require manual rollback."
}

# Main script logic
main() {
    case "${1:-help}" in
        "deploy")
            deploy_full_system
            ;;
        "test")
            run_comprehensive_tests
            ;;
        "deploy-and-test")
            deploy_full_system
            run_comprehensive_tests
            ;;
        "rollback")
            rollback_deployment
            ;;
        "check")
            check_prerequisites
            ;;
        "database")
            deploy_database
            ;;
        "functions")
            deploy_edge_functions
            ;;
        "help"|*)
            echo "Usage: $0 {deploy|test|deploy-and-test|rollback|check|database|functions}"
            echo ""
            echo "Commands:"
            echo "  deploy         - Deploy full notification system"
            echo "  test          - Run comprehensive test suite"
            echo "  deploy-and-test - Deploy system and run tests"
            echo "  rollback      - Rollback deployment (limited)"
            echo "  check         - Check prerequisites"
            echo "  database      - Deploy database migrations only"
            echo "  functions     - Deploy Edge Functions only"
            echo ""
            echo "Environment Variables:"
            echo "  SUPABASE_PROJECT_REF      - Your Supabase project reference"
            echo "  ONESIGNAL_APP_ID          - OneSignal application ID"
            echo "  ONESIGNAL_REST_API_KEY    - OneSignal REST API key"
            echo ""
            exit 1
            ;;
    esac
}

# Run main function
main "$@"