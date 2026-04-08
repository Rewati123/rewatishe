# Vendor Delivery Management - Complete Testing Guide

## 🧪 Pre-Testing Setup

### 1. Environment Check

- [ ] Node.js server running
- [ ] Supabase connection active
- [ ] Authenticated as vendor user
- [ ] Shop created for current user

### 2. Database Setup

- [ ] Migration applied: `20260207000001_create_shipping_tables.sql`
- [ ] All 6 tables created (check Supabase Dashboard)
- [ ] RLS policies enabled and working

### 3. Browser Setup

- [ ] Clear browser cache
- [ ] Open DevTools Console
- [ ] Open DevTools Network tab
- [ ] Check for JavaScript errors

## 📋 Testing Scenarios

### Scenario 1: First-Time Vendor (No Providers)

#### Test 1.1: Access Delivery Page

**Steps:**

1. Navigate to `/vendor/delivery`
2. Wait for page to load

**Expected:**

- ✅ Page loads without errors
- ✅ Header shows "Delivery Management"
- ✅ Two provider cards visible:
  - Shiprocket (not connected)
  - Custom Partner (empty state)
- ✅ Info alert visible
- ✅ Getting Started section visible

#### Test 1.2: View Shiprocket Features

**Steps:**

1. Locate Shiprocket card
2. Read features list

**Expected:**

- ✅ Shows "Connect Shiprocket Account" button
- ✅ Features list visible:
  - 17+ courier partners
  - Automated labels
  - Real-time tracking
  - Lowest rates
  - COD remittance
- ✅ Link to sign up (https://www.shiprocket.in/)

#### Test 1.3: View Custom Partner Empty State

**Steps:**

1. Locate Custom Partner card
2. Check empty state

**Expected:**

- ✅ Empty state message: "No Custom Partners"
- ✅ "Add Your First Partner" button visible

---

### Scenario 2: Connect Shiprocket Account

#### Test 2.1: Open Connection Form

**Steps:**

1. Click "Connect Shiprocket Account" button

**Expected:**

- ✅ Form appears inline
- ✅ Email input field visible
- ✅ Password input field visible
- ✅ Security message: "Your credentials are securely encrypted"
- ✅ Cancel and Connect buttons visible

#### Test 2.2: Form Validation

**Steps:**

1. Try submitting empty form
2. Try with invalid email
3. Try with valid email, empty password

**Expected:**

- ✅ Email field shows required error
- ✅ Email validation works
- ✅ Password field shows required error

#### Test 2.3: Invalid Credentials

**Steps:**

1. Enter: `test@example.com`
2. Enter: `wrongpassword`
3. Click Connect

**Expected:**

- ✅ Loading state shows ("Connecting...")
- ✅ Error message appears
- ✅ Form remains visible
- ✅ Toast notification shows error

#### Test 2.4: Valid Credentials

**Steps:**

1. Enter valid Shiprocket email
2. Enter valid Shiprocket password
3. Click Connect
4. Wait for response

**Expected:**

- ✅ Loading state shows
- ✅ API call to `/api/vendor/shipping/shiprocket/connect`
- ✅ Success toast: "Shiprocket connected successfully!"
- ✅ Form closes
- ✅ Card updates to show connected state
- ✅ Shows: Company ID, Email, Pickup Location
- ✅ "Disconnect Shiprocket" button visible
- ✅ Green "Connected" badge visible

#### Test 2.5: Connection Persistence

**Steps:**

1. Refresh page
2. Check Shiprocket status

**Expected:**

- ✅ Still shows connected state
- ✅ Data persists from database
- ✅ No re-authentication needed

---

### Scenario 3: Manage Shiprocket Connection

#### Test 3.1: View Connected State

**Steps:**

1. Navigate to `/vendor/delivery` (with Shiprocket connected)

**Expected:**

- ✅ Shows connected badge
- ✅ Displays company information
- ✅ Shows last sync time
- ✅ Disconnect button visible

#### Test 3.2: Disconnect Shiprocket

**Steps:**

1. Click "Disconnect Shiprocket" button
2. Confirm in alert dialog

**Expected:**

- ✅ Confirmation dialog appears
- ✅ Warning message clear
- ✅ On confirm: Loading state
- ✅ API call to disconnect endpoint
- ✅ Success toast: "Shiprocket disconnected successfully"
- ✅ Card returns to not-connected state
- ✅ Database updated (is_connected = false)

#### Test 3.3: Cancel Disconnect

**Steps:**

1. Click "Disconnect Shiprocket"
2. Click Cancel in dialog

**Expected:**

- ✅ Dialog closes
- ✅ No API call made
- ✅ Remains connected

---

### Scenario 4: Add Custom Shipping Partner

#### Test 4.1: Open Add Partner Form

**Steps:**

1. Click "Add Partner" button

**Expected:**

- ✅ Modal opens
- ✅ Form sections visible:
  - Basic Information
  - Pickup Address
- ✅ All input fields rendered
- ✅ Cancel and Add Partner buttons

#### Test 4.2: Form Field Validation

**Steps:**

1. Try submitting empty form

**Expected:**

- ✅ Partner Name shows required error

#### Test 4.3: Fill Basic Information

**Steps:**

1. Partner Name: "Local Express"
2. Contact Person: "John Doe"
3. Phone: "+91 9876543210"
4. Email: "contact@local.com"
5. Website: "https://local.com"
6. Tracking URL: "https://track.local.com/?awb={TRACKING_NUMBER}"

**Expected:**

- ✅ All fields accept input
- ✅ Phone format validated
- ✅ Email format validated
- ✅ URL format validated
- ✅ Tracking URL hint visible

#### Test 4.4: Fill Pickup Address

**Steps:**

1. Address Line 1: "123 Main St"
2. Address Line 2: "Suite 100"
3. City: "Mumbai"
4. State: "Maharashtra"
5. Pincode: "400001"
6. Country: "India"

**Expected:**

- ✅ All address fields work
- ✅ Country pre-filled with "India"

#### Test 4.5: Submit Valid Partner

**Steps:**

1. Fill all required fields
2. Click "Add Partner"
3. Wait for response

**Expected:**

- ✅ Loading state: "Adding..."
- ✅ API call to `/api/vendor/shipping/custom/create`
- ✅ Success toast: "Custom shipping partner added successfully!"
- ✅ Modal closes
- ✅ Form resets
- ✅ Partner appears in list

#### Test 4.6: View Partner in List

**Steps:**

1. Check the custom partners section

**Expected:**

- ✅ Partner card visible
- ✅ Shows partner name
- ✅ Shows "Unverified" badge
- ✅ Shows "Active" badge (if active)
- ✅ Displays contact info
- ✅ Shows pickup address
- ✅ Edit and Delete buttons visible
- ✅ Website link clickable

---

### Scenario 5: Multiple Partners

#### Test 5.1: Add Multiple Custom Partners

**Steps:**

1. Add 3 different custom partners

**Expected:**

- ✅ All partners saved
- ✅ Listed in chronological order
- ✅ Each has unique ID
- ✅ No duplicate names allowed

#### Test 5.2: View All Providers

**Steps:**

1. Check providers list API

**Expected:**

- ✅ Shows Shiprocket provider
- ✅ Shows all custom providers
- ✅ Correct priority ordering

---

### Scenario 6: API Testing

#### Test 6.1: Test Shiprocket Status API

**API:** `GET /api/vendor/shipping/shiprocket/status`

**Test Cases:**

```javascript
// Not connected
Expected: { connected: false, message: "Shiprocket not connected" }

// Connected
Expected: {
  connected: true,
  config: { id, email, company_id, ... }
}

// Token expired
Expected: {
  connected: false,
  expired: true,
  message: "Shiprocket token expired"
}
```

#### Test 6.2: Test Providers API

**API:** `GET /api/vendor/shipping/providers`

**Expected:**

```json
{
  "providers": [
    {
      "id": "uuid",
      "shop_id": "uuid",
      "provider_type": "shiprocket",
      "provider_name": "Shiprocket",
      "is_active": true,
      "is_primary": true,
      "priority": 1
    },
    {
      "id": "uuid",
      "shop_id": "uuid",
      "provider_type": "custom",
      "provider_name": "Local Express",
      "is_active": true,
      "is_primary": false,
      "priority": 10
    }
  ]
}
```

#### Test 6.3: Test Custom Partners API

**API:** `GET /api/vendor/shipping/custom/list`

**Expected:**

```json
{
  "partners": [
    {
      "id": "uuid",
      "partner_name": "Local Express",
      "contact_person": "John Doe",
      "phone": "+91 9876543210",
      "email": "contact@local.com",
      "website": "https://local.com",
      "pickup_address": { ... },
      "shipping_providers": { ... }
    }
  ]
}
```

---

### Scenario 7: Error Handling

#### Test 7.1: Network Error

**Steps:**

1. Disconnect internet
2. Try connecting Shiprocket

**Expected:**

- ✅ Error message shows
- ✅ User-friendly error
- ✅ Form remains accessible
- ✅ Can retry

#### Test 7.2: Server Error

**Steps:**

1. Simulate 500 error (mock API)

**Expected:**

- ✅ Generic error message
- ✅ Error logged to console
- ✅ User can retry

#### Test 7.3: Unauthorized Access

**Steps:**

1. Log out
2. Try accessing `/vendor/delivery`

**Expected:**

- ✅ Redirected to login
- ✅ OR shows unauthorized message

#### Test 7.4: No Shop

**Steps:**

1. Log in as user without shop
2. Access delivery page

**Expected:**

- ✅ Alert: "Please create a shop first"
- ✅ Link to shop creation

---

### Scenario 8: Database Validation

#### Test 8.1: Check Tables Exist

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_name LIKE 'shipping%';
```

**Expected:**

- ✅ shipping_providers
- ✅ shiprocket_config
- ✅ custom_shipping_partners
- ✅ shipping_rates
- ✅ shipping_orders
- ✅ shipping_webhooks_log

#### Test 8.2: Check RLS Policies

```sql
SELECT tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename LIKE 'shipping%';
```

**Expected:**

- ✅ Policies exist for each table
- ✅ Vendor can SELECT own data
- ✅ Vendor can INSERT own data
- ✅ Vendor can UPDATE own data
- ✅ Service role has full access

#### Test 8.3: Test Data Isolation

**Steps:**

1. Create provider as User A
2. Log in as User B
3. Try to access User A's provider

**Expected:**

- ✅ User B cannot see User A's data
- ✅ RLS blocks unauthorized access
- ✅ No errors, just empty results

---

### Scenario 9: Mobile Responsiveness

#### Test 9.1: Mobile View (375px)

**Steps:**

1. Set viewport to 375px width
2. Navigate to delivery page

**Expected:**

- ✅ Cards stack vertically
- ✅ No horizontal scroll
- ✅ Buttons full width
- ✅ Forms scroll if needed
- ✅ Text readable

#### Test 9.2: Tablet View (768px)

**Steps:**

1. Set viewport to 768px width

**Expected:**

- ✅ Cards use available space
- ✅ Grid layouts work
- ✅ Modal sizes appropriately

#### Test 9.3: Desktop View (1024px+)

**Steps:**

1. Set viewport to 1280px width

**Expected:**

- ✅ Optimal layout
- ✅ Cards side by side if applicable
- ✅ All content visible

---

### Scenario 10: Performance

#### Test 10.1: Page Load Time

**Expected:**

- ✅ Initial load < 2 seconds
- ✅ API calls complete < 1 second
- ✅ No layout shifts

#### Test 10.2: Form Submission

**Expected:**

- ✅ Submit response < 3 seconds
- ✅ Optimistic UI updates
- ✅ Loading states clear

#### Test 10.3: List Rendering

**Expected:**

- ✅ 10 partners load instantly
- ✅ 100 partners load < 1 second
- ✅ Pagination if needed

---

## 🔍 Automated Test Script

Run in browser console on `/vendor/delivery`:

```javascript
// Copy and paste: scripts/check-delivery-setup.js
```

---

## 📊 Success Criteria

### Must Pass (Critical)

- [ ] Page loads without errors
- [ ] Can connect Shiprocket
- [ ] Can add custom partner
- [ ] Data persists correctly
- [ ] RLS policies work
- [ ] API endpoints functional

### Should Pass (Important)

- [ ] Mobile responsive
- [ ] Error messages clear
- [ ] Loading states visible
- [ ] Form validation works
- [ ] Can disconnect Shiprocket

### Nice to Have

- [ ] Smooth animations
- [ ] Perfect layout
- [ ] Instant feedback
- [ ] Keyboard navigation

---

## 🐛 Bug Report Template

```markdown
**Bug Title:** [Concise description]

**Severity:** Critical / High / Medium / Low

**Steps to Reproduce:**

1.
2.
3.

**Expected Behavior:**

**Actual Behavior:**

**Environment:**

- Browser:
- Screen Size:
- User Type:

**Screenshots:**
[Attach if applicable]

**Console Errors:**
[Paste console errors]

**API Response:**
[Paste relevant API response]
```

---

## ✅ Final Checklist

### Before Production

- [ ] All tests passed
- [ ] Database migration applied
- [ ] API endpoints secured
- [ ] Error logging configured
- [ ] Performance optimized
- [ ] Mobile tested
- [ ] Cross-browser tested
- [ ] Documentation complete
- [ ] Shiprocket credentials secured
- [ ] Rate limiting implemented

### Monitoring

- [ ] Track API errors
- [ ] Monitor connection failures
- [ ] Log important events
- [ ] Set up alerts

---

**Happy Testing! 🎉**
