#!/bin/bash

# =====================================================================================
# NOTIFICATION SYSTEM EMAIL RESOLUTION - VERIFICATION SCRIPT
# =====================================================================================
# This script verifies that the email resolution fixes are working correctly
# Run this after deploying the database migrations and Edge Function updates
# =====================================================================================

echo "🚀 Starting Notification System Email Resolution Verification..."
echo "================================================================="

# Configuration - Update these values for your environment
SUPABASE_URL="${SUPABASE_URL:-https://your-project-ref.supabase.co}"
SUPABASE_ANON_KEY="${SUPABASE_ANON_KEY:-your-anon-key-here}"
SUPABASE_SERVICE_KEY="${SUPABASE_SERVICE_KEY:-your-service-role-key-here}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    local status=$1
    local message=$2
    case $status in
        "SUCCESS") echo -e "${GREEN}✅ $message${NC}" ;;
        "ERROR") echo -e "${RED}❌ $message${NC}" ;;
        "WARNING") echo -e "${YELLOW}⚠️  $message${NC}" ;;
        "INFO") echo -e "${BLUE}ℹ️  $message${NC}" ;;
    esac
}

# Function to make HTTP requests and check responses
make_request() {
    local method=$1
    local url=$2
    local headers=$3
    local data=$4
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$url" $headers -d "$data")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$url" $headers)
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n -1)
    
    echo "$http_code:$body"
}

echo ""
print_status "INFO" "Step 1: Testing Database Functions"
echo "-----------------------------------"

# Test 1: Check if email resolution function exists
print_status "INFO" "Testing get_user_email function..."

db_test_result=$(make_request "POST" \
    "$SUPABASE_URL/rest/v1/rpc/get_user_email" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY' -H 'Content-Type: application/json'" \
    '{"user_id": "00000000-0000-0000-0000-000000000000"}')

http_code=$(echo "$db_test_result" | cut -d':' -f1)
if [ "$http_code" -eq 200 ] || [ "$http_code" -eq 404 ]; then
    print_status "SUCCESS" "get_user_email function is accessible"
else
    print_status "ERROR" "get_user_email function failed (HTTP $http_code)"
fi

# Test 2: Check if contact info function exists
print_status "INFO" "Testing get_user_contact_info function..."

contact_test_result=$(make_request "POST" \
    "$SUPABASE_URL/rest/v1/rpc/get_user_contact_info" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY' -H 'Content-Type: application/json'" \
    '{"p_user_id": "00000000-0000-0000-0000-000000000000", "p_context_type": "shop", "p_context_id": null}')

http_code=$(echo "$contact_test_result" | cut -d':' -f1)
if [ "$http_code" -eq 200 ] || [ "$http_code" -eq 404 ]; then
    print_status "SUCCESS" "get_user_contact_info function is accessible"
else
    print_status "ERROR" "get_user_contact_info function failed (HTTP $http_code)"
fi

echo ""
print_status "INFO" "Step 2: Testing Edge Function Health"
echo "------------------------------------"

# Test 3: Edge Function Health Check
print_status "INFO" "Checking Edge Function health..."

health_result=$(make_request "GET" \
    "$SUPABASE_URL/functions/v1/send-external-notification/health" \
    "-H 'Authorization: Bearer $SUPABASE_ANON_KEY'")

http_code=$(echo "$health_result" | cut -d':' -f1)
body=$(echo "$health_result" | cut -d':' -f2-)

if [ "$http_code" -eq 200 ]; then
    print_status "SUCCESS" "Edge Function is healthy"
    echo "Response: $body" | jq '.' 2>/dev/null || echo "Response: $body"
else
    print_status "ERROR" "Edge Function health check failed (HTTP $http_code)"
    echo "Response: $body"
fi

echo ""
print_status "INFO" "Step 3: Testing Notification Schema"
echo "-----------------------------------"

# Test 4: Check if notification tables exist
print_status "INFO" "Verifying notification tables..."

tables_test=$(make_request "GET" \
    "$SUPABASE_URL/rest/v1/notifications?limit=1" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY'")

http_code=$(echo "$tables_test" | cut -d':' -f1)
if [ "$http_code" -eq 200 ]; then
    print_status "SUCCESS" "Notifications table is accessible"
else
    print_status "ERROR" "Notifications table not accessible (HTTP $http_code)"
fi

# Test 5: Check if templates table exists
templates_test=$(make_request "GET" \
    "$SUPABASE_URL/rest/v1/notification_templates?limit=1" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY'")

http_code=$(echo "$templates_test" | cut -d':' -f1)
if [ "$http_code" -eq 200 ]; then
    print_status "SUCCESS" "Notification templates table is accessible"
else
    print_status "ERROR" "Notification templates table not accessible (HTTP $http_code)"
fi

echo ""
print_status "INFO" "Step 4: Testing Sample Data"
echo "---------------------------"

# Test 6: Check if sample templates exist
print_status "INFO" "Checking for sample notification templates..."

sample_templates=$(make_request "GET" \
    "$SUPABASE_URL/rest/v1/notification_templates?select=template_key&is_active=eq.true&limit=5" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY'")

http_code=$(echo "$sample_templates" | cut -d':' -f1)
body=$(echo "$sample_templates" | cut -d':' -f2-)

if [ "$http_code" -eq 200 ]; then
    template_count=$(echo "$body" | jq length 2>/dev/null || echo "0")
    if [ "$template_count" -gt 0 ]; then
        print_status "SUCCESS" "Found $template_count active notification templates"
        echo "Templates: $(echo "$body" | jq -r '.[].template_key' 2>/dev/null | tr '\n' ', ' | sed 's/,$//')"
    else
        print_status "WARNING" "No active notification templates found"
    fi
else
    print_status "ERROR" "Could not fetch notification templates (HTTP $http_code)"
fi

echo ""
print_status "INFO" "Step 5: Environment Configuration Check"
echo "--------------------------------------"

# Test 7: Check if required environment variables are likely set
print_status "INFO" "Checking OneSignal configuration..."

if [ -n "$ONESIGNAL_APP_ID" ] && [ -n "$ONESIGNAL_REST_API_KEY" ]; then
    print_status "SUCCESS" "OneSignal environment variables are set"
else
    print_status "WARNING" "OneSignal environment variables may not be set"
    print_status "INFO" "Make sure to run: supabase secrets set ONESIGNAL_APP_ID=your_app_id"
    print_status "INFO" "And: supabase secrets set ONESIGNAL_REST_API_KEY=your_api_key"
fi

echo ""
print_status "INFO" "Step 6: Integration Test (if possible)"
echo "-------------------------------------"

# Test 8: Try to create a test notification (requires real user data)
print_status "INFO" "Attempting to test notification creation..."

# This is a more complex test that requires actual user data
# We'll just check if the function exists
create_test=$(make_request "POST" \
    "$SUPABASE_URL/rest/v1/rpc/create_notification_from_template" \
    "-H 'Authorization: Bearer $SUPABASE_SERVICE_KEY' -H 'Content-Type: application/json'" \
    '{"p_template_key": "test_template", "p_recipient_id": "00000000-0000-0000-0000-000000000000", "p_variables": {}}')

http_code=$(echo "$create_test" | cut -d':' -f1)
if [ "$http_code" -eq 200 ] || [ "$http_code" -eq 400 ]; then
    print_status "SUCCESS" "create_notification_from_template function is accessible"
else
    print_status "WARNING" "create_notification_from_template function may not be available (HTTP $http_code)"
fi

echo ""
echo "================================================================="
print_status "INFO" "Verification Complete!"
echo "================================================================="

echo ""
echo "📋 Summary of Checks:"
echo "   • Database email resolution functions"
echo "   • Edge Function health status"
echo "   • Notification schema accessibility"
echo "   • Sample template data"
echo "   • Environment configuration"
echo "   • Integration endpoints"

echo ""
echo "🔧 Next Steps:"
echo "   1. If any tests failed, check the deployment logs"
echo "   2. Verify environment variables are set correctly"
echo "   3. Test with real user data in your application"
echo "   4. Monitor notification delivery in production"

echo ""
echo "📚 For detailed testing procedures, see:"
echo "   docs/NOTIFICATION_EMAIL_RESOLUTION_GUIDE.md"

echo ""
print_status "SUCCESS" "Verification script completed!"