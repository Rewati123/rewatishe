# Multi-Gateway Vendor Payment System

## Overview

This document describes the implementation of the multi-gateway payment system for sheconomy, which allows vendors to connect and receive payments through 45+ payment providers across different regions.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Connection Types](#connection-types)
3. [Payment Providers](#payment-providers)
4. [Database Design](#database-design)
5. [Component Structure](#component-structure)
6. [API Flow](#api-flow)
7. [Credential Management](#credential-management)
8. [Usage Guide](#usage-guide)
9. [Adding New Providers](#adding-new-providers)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           VENDOR DASHBOARD                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    PaymentSettingsPage.js                             │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────────┐   │   │
│  │  │ Recommended │  │All Providers│  │     By Region               │   │   │
│  │  │    Tab      │  │    Tab      │  │  (India, Africa, etc.)      │   │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────────────────┘   │   │
│  │                                                                       │   │
│  │  ┌───────────────────────────────────────────────────────────────┐   │   │
│  │  │              PaymentProviderCard.js (for each provider)        │   │   │
│  │  │  - Shows provider info, status, connection type                │   │   │
│  │  │  - Connect/Disconnect buttons                                  │   │   │
│  │  └───────────────────────────────────────────────────────────────┘   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                  PaymentConnectionModal.js                            │   │
│  │                                                                       │   │
│  │   ┌─────────────────────┐    ┌────────────────────────────────┐      │   │
│  │   │   OAuth Flow        │    │   Credential Form               │      │   │
│  │   │   (Stripe, PayPal,  │    │   (API Key, Secret Key,         │      │   │
│  │   │    Razorpay, etc.)  │    │    Merchant ID, etc.)           │      │   │
│  │   └─────────────────────┘    └────────────────────────────────┘      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
└────────────────────────────────────┼─────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              STATE MANAGEMENT                                │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                        paymentStore.js (Zustand)                        │ │
│  │                                                                         │ │
│  │  Actions:                                                               │ │
│  │  - loadPaymentAccounts(shopId)                                         │ │
│  │  - connectPaymentAccount(shopId, provider, merchantId, tokens)         │ │
│  │  - savePaymentCredentials(shopId, provider, credentials) ← NEW         │ │
│  │  - disconnectPaymentAccount(shopId, provider)                          │ │
│  │  - checkPaymentSetupStatus(shopId)                                     │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                               SERVICES LAYER                                 │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │              payment-account-service.js                                 │ │
│  │                                                                         │ │
│  │  Methods:                                                               │ │
│  │  - connectPaymentAccount() → For OAuth providers                       │ │
│  │  - savePaymentCredentials() → For credential-based providers ← NEW     │ │
│  │  - getPaymentCredentials() → Retrieve stored credentials ← NEW         │ │
│  │  - disconnectPaymentAccount()                                          │ │
│  │  - getPaymentAccount()                                                 │ │
│  │  - getConnectedProviders()                                             │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                DATABASE                                      │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                    shop_payment_accounts                                │ │
│  │                                                                         │ │
│  │  - id (uuid)                                                           │ │
│  │  - shop_id (uuid) → links to shops table                               │ │
│  │  - provider (string) → "stripe", "paystack", etc.                      │ │
│  │  - merchant_id (string)                                                │ │
│  │  - access_token (string) → For OAuth                                   │ │
│  │  - refresh_token (string) → For OAuth                                  │ │
│  │  - status (string) → "connected" | "disconnected"                      │ │
│  │  - metadata (jsonb) → { credentials: {...}, mode: "sandbox|live" }     │ │
│  │  - connected_at (timestamp)                                            │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Connection Types

The system supports three types of payment provider connections:

> Frontend visibility mode: OAuth providers are still implemented in code and APIs, but they are hidden in the vendor UI. Vendors currently see credential/manual providers only.
>
> To enable OAuth provider cards in frontend again, set `NEXT_PUBLIC_SHOW_OAUTH_PROVIDERS=true` and restart the app.

### 1. OAuth Connection (`CONNECTION_TYPES.OAUTH`)

Used by major payment providers that support OAuth 2.0 authorization.

**Flow:**

```
Vendor clicks "Connect" → Redirect to provider OAuth page →
Provider authenticates → Callback to our app → Store access_token
```

**Providers:** Stripe, PayPal, Razorpay, Cashfree, SheconomyPay

**Stored Data:**

- `access_token` - For API calls
- `refresh_token` - For token refresh
- `token_expiry` - Token expiration time
- `merchant_id` - Provider account ID

### 2. Credential Connection (`CONNECTION_TYPES.CREDENTIAL`)

Used by providers that require API keys/secrets to be entered manually.

**Flow:**

```
Vendor clicks "Enter Credentials" → Form appears →
Vendor enters API Key, Secret, etc. → Validate → Store encrypted
```

**Providers:** Paystack, Flutterwave, PayTabs, Midtrans, Mollie, etc. (30+ providers)

**Stored Data (in metadata.credentials):**

- `apiKey` or `publicKey`
- `secretKey` or `privateKey`
- `merchantId` (if required)
- `webhookSecret` (if required)
- Additional provider-specific fields

### 3. Manual Connection (`CONNECTION_TYPES.MANUAL`)

For payment methods that don't require API integration.

**Providers:** Cash on Delivery (COD), Bank Transfer

**Stored Data:**

- Basic configuration (enabled/disabled)
- Bank details (for Bank Transfer)

---

## Payment Providers

### Provider Configuration Structure

Each provider is defined in `lib/utils/payment-utils.js`:

```javascript
{
  id: "paystack",                    // Unique identifier
  name: "Paystack",                  // Display name
  description: "...",                // Short description
  icon: null,                        // Icon component (optional)
  color: "#00C3F7",                  // Brand color
  bgColor: "bg-cyan-100",            // Tailwind bg class
  textColor: "text-cyan-600",        // Tailwind text class
  region: PAYMENT_REGIONS.AFRICA,    // Geographic region
  connectionType: CONNECTION_TYPES.CREDENTIAL,  // How to connect
  supportedCurrencies: ["NGN", "GHS", "ZAR", "KES", "USD"],
  isActive: true,                    // Is integration available?
  isDefault: false,                  // Is recommended provider?
  features: [...],                   // Feature list
  dashboardUrl: "...",               // Provider dashboard URL
  helpUrl: "..."                     // Documentation URL
}
```

### Provider Regions

| Region         | Code             | Providers                                                                       |
| -------------- | ---------------- | ------------------------------------------------------------------------------- |
| Global         | `global`         | Stripe, PayPal, Braintree, Authorize.Net, Paddle, Skrill, CoinGate, Paymentwall |
| India          | `india`          | Razorpay, Cashfree, PayU, Easebuzz, Instamojo, PhonePe                          |
| Africa         | `africa`         | Paystack, Flutterwave, PayFast, Paynow, DPO Pay, Ozow, CinetPay, FedaPay        |
| Middle East    | `middle_east`    | PayTabs, Tap, Benefit, MyFatoorah, Telr                                         |
| Southeast Asia | `southeast_asia` | Midtrans, Xendit, ToyyibPay, SenangPay, Billplz                                 |
| Europe         | `europe`         | Mollie, Sofort, Klarna                                                          |
| Nepal          | `nepal`          | Khalti, eSewa                                                                   |
| Bangladesh     | `bangladesh`     | aamarPay, SSLCommerz                                                            |
| Turkey         | `turkey`         | PayTR, iyzico                                                                   |
| Latin America  | `latin_america`  | MercadoPago, PagSeguro                                                          |

### Credential Fields Configuration

Each credential-based provider has defined fields in `PROVIDER_CREDENTIAL_FIELDS`:

```javascript
paystack: {
  fields: [
    {
      key: "publicKey",
      label: "Public Key",
      type: "text",
      required: true,
      placeholder: "pk_test_xxxxx or pk_live_xxxxx"
    },
    {
      key: "secretKey",
      label: "Secret Key",
      type: "password",
      required: true,
      placeholder: "sk_test_xxxxx or sk_live_xxxxx"
    }
  ],
  modeOptions: [
    { value: "sandbox", label: "Test Mode" },
    { value: "live", label: "Live Mode" }
  ],
  helpUrl: "https://dashboard.paystack.com/#/settings/developers"
}
```

---

## Database Design

### Table: `shop_payment_accounts`

| Column          | Type      | Description                              |
| --------------- | --------- | ---------------------------------------- |
| `id`            | UUID      | Primary key                              |
| `shop_id`       | UUID      | Foreign key to `shops`                   |
| `provider`      | VARCHAR   | Provider ID (e.g., "stripe", "paystack") |
| `merchant_id`   | VARCHAR   | Merchant/Account ID from provider        |
| `access_token`  | TEXT      | OAuth access token (encrypted)           |
| `refresh_token` | TEXT      | OAuth refresh token (encrypted)          |
| `token_expiry`  | TIMESTAMP | When token expires                       |
| `status`        | VARCHAR   | "connected" or "disconnected"            |
| `metadata`      | JSONB     | Additional data including credentials    |
| `connected_at`  | TIMESTAMP | When connection was made                 |
| `last_sync_at`  | TIMESTAMP | Last sync with provider                  |
| `created_at`    | TIMESTAMP | Record creation time                     |
| `updated_at`    | TIMESTAMP | Last update time                         |

### Metadata Structure for Credential Providers

```json
{
  "connection_type": "credential",
  "mode": "sandbox",
  "credentials": "{\"publicKey\":\"pk_xxx\",\"secretKey\":\"sk_xxx\"}",
  "configured_at": "2026-03-30T06:00:00Z"
}
```

**Note:** Credentials are JSON-stringified before storage for an additional layer of abstraction. In production, use proper encryption (AES-256).

---

## Component Structure

### File Locations

```
sheconomy/
├── lib/
│   ├── utils/
│   │   └── payment-utils.js          # Provider configs, helpers
│   └── services/
│       └── shared/
│           └── payment-account-service.js  # Database operations
│
├── stores/
│   └── paymentStore.js               # Zustand state management
│
├── components/
│   └── vendor/
│       └── payment-settings/
│           ├── PaymentSettingsPage.js    # Main settings page
│           ├── PaymentProviderCard.js    # Individual provider card
│           └── PaymentConnectionModal.js # Connection modal (OAuth + Credentials)
│
└── app/
    ├── vendor/
    │   └── settings/
    │       └── page.js               # Routes to PaymentSettingsPage
    └── api/
        └── oauth/
            ├── stripe/               # Stripe OAuth routes
            ├── paypal/               # PayPal OAuth routes
            ├── razorpay/             # Razorpay OAuth routes
            └── cashfree/             # Cashfree OAuth routes
```

### Component Responsibilities

#### PaymentSettingsPage.js

- Main container for payment settings
- Displays 3 tabs: Recommended, All Providers, By Region
- Handles loading states and error display
- Coordinates between cards and modal

#### PaymentProviderCard.js

- Displays individual provider information
- Shows connection status (Connected, Not Connected, Coming Soon)
- Different styling for default (recommended) vs regular providers
- Triggers connection/disconnection actions

#### PaymentConnectionModal.js

- Handles both OAuth and credential-based connections
- Dynamically renders form fields based on provider config
- Validates credentials before submission
- Supports sandbox/live mode toggle

---

## API Flow

### OAuth Connection Flow

```
┌────────────┐     ┌─────────────┐     ┌─────────────────┐     ┌──────────────┐
│   Vendor   │     │  Frontend   │     │   Our API       │     │   Provider   │
│  (Browser) │     │ (Next.js)   │     │ /api/oauth/*    │     │  (Stripe)    │
└─────┬──────┘     └──────┬──────┘     └───────┬─────────┘     └──────┬───────┘
      │                   │                     │                      │
      │ Click "Connect"   │                     │                      │
      │──────────────────>│                     │                      │
      │                   │                     │                      │
      │                   │ GET /api/oauth/stripe/start                │
      │                   │────────────────────>│                      │
      │                   │                     │                      │
      │                   │ Redirect to Stripe OAuth                   │
      │<──────────────────┼─────────────────────┼─────────────────────>│
      │                   │                     │                      │
      │ Authorize on Stripe                     │                      │
      │─────────────────────────────────────────┼─────────────────────>│
      │                   │                     │                      │
      │ Redirect to callback with code          │                      │
      │<──────────────────┼─────────────────────┼──────────────────────│
      │                   │                     │                      │
      │                   │ GET /api/oauth/stripe/callback?code=xxx    │
      │                   │────────────────────>│                      │
      │                   │                     │                      │
      │                   │                     │ Exchange code for token
      │                   │                     │─────────────────────>│
      │                   │                     │<─────────────────────│
      │                   │                     │                      │
      │                   │                     │ Save to database     │
      │                   │                     │                      │
      │                   │ Redirect to settings                       │
      │<──────────────────┼─────────────────────│                      │
      │                   │                     │                      │
```

### Credential Connection Flow

```
┌────────────┐     ┌─────────────────────┐     ┌──────────────────────┐
│   Vendor   │     │      Frontend       │     │   payment-account    │
│  (Browser) │     │  (PaymentConnection │     │     -service.js      │
│            │     │       Modal)        │     │                      │
└─────┬──────┘     └──────────┬──────────┘     └──────────┬───────────┘
      │                       │                           │
      │ Click "Enter Credentials"                         │
      │──────────────────────>│                           │
      │                       │                           │
      │                       │ Show credential form      │
      │<──────────────────────│                           │
      │                       │                           │
      │ Enter API Key, Secret, etc.                       │
      │──────────────────────>│                           │
      │                       │                           │
      │                       │ Validate fields locally   │
      │                       │                           │
      │                       │ savePaymentCredentials()  │
      │                       │──────────────────────────>│
      │                       │                           │
      │                       │                           │ Encode credentials
      │                       │                           │ Store in metadata
      │                       │                           │ Return success
      │                       │<──────────────────────────│
      │                       │                           │
      │ Show success, close modal                         │
      │<──────────────────────│                           │
      │                       │                           │
```

---

## Credential Management

### Security Considerations

1. **Client-Side**:
   - Passwords are never logged
   - Toggle visibility for sensitive fields
   - Form data cleared on modal close

2. **Storage**:
   - Credentials are JSON-stringified
   - Stored in `metadata.credentials` column
   - In production, implement AES-256 encryption

3. **Retrieval**:
   - `getPaymentCredentials()` decodes stored data
   - Used only during payment processing
   - Never exposed to frontend after saving

### Credential Validation

```javascript
// In payment-utils.js
export function validateProviderCredentials(providerId, credentials) {
  const config = getProviderCredentialFields(providerId);
  if (!config) return { valid: false, errors: ["Unknown provider"] };

  const errors = [];

  config.fields.forEach((field) => {
    if (field.required && !credentials[field.key]) {
      errors.push(`${field.label} is required`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
```

---

## Usage Guide

### For Vendors

1. **Navigate to Payment Settings**
   - Go to Vendor Dashboard → Settings → Payments

2. **Choose a Provider**
   - Browse by tab: Recommended, All Providers, or By Region

- Only credential/manual providers are visible in frontend
- Look for "API Key" badge for credential-based providers

3. **Connect OAuth Provider** (e.g., Stripe)

- OAuth integration remains available in backend routes/services
- OAuth cards are intentionally hidden in current vendor frontend
- Re-enable UI visibility only when product policy requires OAuth again

4. **Connect Credential Provider** (e.g., Paystack)
   - Click "Enter Credentials"
   - Enter API Key, Secret Key, etc.
   - Select Test/Live mode
   - Click "Save & Connect"

5. **Manage Connected Providers**
   - View connection status
   - Configure settings
   - Disconnect when needed

### For Developers

#### Adding a New OAuth Provider

1. Add provider config in `payment-utils.js`:

```javascript
// In PAYMENT_PROVIDERS_CONFIG array
{
  id: "newprovider",
  name: "New Provider",
  connectionType: CONNECTION_TYPES.OAUTH,
  // ... other config
}
```

2. Create OAuth routes:

```
app/api/oauth/newprovider/start/route.js
app/api/oauth/newprovider/callback/route.js
```

#### Adding a New Credential Provider

1. Add provider config in `payment-utils.js`:

```javascript
// In PAYMENT_PROVIDERS_CONFIG array
{
  id: "newprovider",
  name: "New Provider",
  connectionType: CONNECTION_TYPES.CREDENTIAL,
  region: PAYMENT_REGIONS.ASIA,
  // ... other config
}
```

2. Add credential fields:

```javascript
// In PROVIDER_CREDENTIAL_FIELDS
newprovider: {
  fields: [
    { key: "apiKey", label: "API Key", type: "text", required: true },
    { key: "secretKey", label: "Secret Key", type: "password", required: true },
  ],
  modeOptions: [
    { value: "sandbox", label: "Sandbox" },
    { value: "live", label: "Production" },
  ],
  helpUrl: "https://docs.newprovider.com/api-keys"
}
```

---

## Adding New Providers

### Step-by-Step Guide

1. **Identify Provider Type**
   - OAuth: Provider supports OAuth 2.0 authorization
   - Credential: Provider requires API key/secret entry

2. **Gather Provider Information**
   - API documentation URL
   - Required credentials (API key, secret, merchant ID, etc.)
   - Supported currencies
   - Dashboard URL
   - Brand colors

3. **Update payment-utils.js**

```javascript
// 1. Add to PAYMENT_PROVIDERS enum (if not exists)
export const PAYMENT_PROVIDERS = {
  // ... existing
  NEWPROVIDER: "newprovider",
};

// 2. Add to PAYMENT_PROVIDERS_CONFIG array
{
  id: PAYMENT_PROVIDERS.NEWPROVIDER,
  name: "New Provider",
  description: "Payment gateway for XYZ region",
  icon: null,
  color: "#FF5722",
  bgColor: "bg-orange-100",
  textColor: "text-orange-600",
  region: PAYMENT_REGIONS.GLOBAL,
  connectionType: CONNECTION_TYPES.CREDENTIAL,
  supportedCurrencies: ["USD", "EUR"],
  isActive: true,
  isDefault: false,
  features: [
    "Fast payouts",
    "Low fees",
    "Multi-currency support",
  ],
  dashboardUrl: "https://dashboard.newprovider.com",
  helpUrl: "https://docs.newprovider.com",
}

// 3. Add credential fields (for credential-based only)
// In PROVIDER_CREDENTIAL_FIELDS object:
newprovider: {
  fields: [
    {
      key: "merchantId",
      label: "Merchant ID",
      type: "text",
      required: true,
      placeholder: "Your merchant ID",
    },
    {
      key: "apiKey",
      label: "API Key",
      type: "text",
      required: true,
      placeholder: "Your API key",
    },
    {
      key: "secretKey",
      label: "Secret Key",
      type: "password",
      required: true,
      placeholder: "Your secret key",
    },
  ],
  modeOptions: [
    { value: "sandbox", label: "Test Environment" },
    { value: "live", label: "Production" },
  ],
  helpUrl: "https://docs.newprovider.com/get-api-keys",
}
```

4. **For OAuth Providers - Create API Routes**

Create `app/api/oauth/newprovider/start/route.js`:

```javascript
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const shopId = searchParams.get("shop_id");

  const oauthUrl = new URL("https://newprovider.com/oauth/authorize");
  oauthUrl.searchParams.set("client_id", process.env.NEWPROVIDER_CLIENT_ID);
  oauthUrl.searchParams.set(
    "redirect_uri",
    process.env.NEWPROVIDER_REDIRECT_URI,
  );
  oauthUrl.searchParams.set(
    "state",
    Buffer.from(JSON.stringify({ shopId })).toString("base64"),
  );

  return NextResponse.redirect(oauthUrl.toString());
}
```

Create `app/api/oauth/newprovider/callback/route.js`:

```javascript
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = JSON.parse(
    Buffer.from(searchParams.get("state"), "base64").toString(),
  );

  // Exchange code for tokens
  const tokenResponse = await fetch("https://newprovider.com/oauth/token", {
    method: "POST",
    body: JSON.stringify({
      code,
      client_secret: process.env.NEWPROVIDER_SECRET,
    }),
  });

  const tokens = await tokenResponse.json();

  // Save to database
  await paymentAccountService.connectPaymentAccount(
    state.shopId,
    "newprovider",
    tokens.merchant_id,
    { accessToken: tokens.access_token, refreshToken: tokens.refresh_token },
  );

  return NextResponse.redirect("/vendor/settings/payments?success=true");
}
```

5. **Add Environment Variables** (for OAuth)

```env
NEWPROVIDER_CLIENT_ID=your_client_id
NEWPROVIDER_CLIENT_SECRET=your_client_secret
NEWPROVIDER_REDIRECT_URI=https://yourapp.com/api/oauth/newprovider/callback
```

6. **Test the Integration**

- Connect with test credentials
- Verify data is saved correctly
- Test disconnection
- Test reconnection

---

## Environment Variables

### Required for OAuth Providers

```env
# Stripe
STRIPE_CLIENT_ID=ca_xxxxx
STRIPE_CLIENT_SECRET=sk_xxxxx
STRIPE_REDIRECT_URI=https://yourapp.com/api/oauth/stripe/callback

# PayPal
PAYPAL_CLIENT_ID=xxxxx
PAYPAL_CLIENT_SECRET=xxxxx
PAYPAL_REDIRECT_URI=https://yourapp.com/api/oauth/paypal/callback

# Razorpay
RAZORPAY_KEY_ID=rzp_xxxxx
RAZORPAY_KEY_SECRET=xxxxx

# Cashfree
CASHFREE_APP_ID=xxxxx
CASHFREE_SECRET_KEY=xxxxx
```

### Optional for Credential Encryption

```env
# For encrypting stored credentials (recommended for production)
PAYMENT_CREDENTIAL_ENCRYPTION_KEY=your-32-character-encryption-key
```

---

## Troubleshooting

### Common Issues

1. **"Coming Soon" shown for all providers**
   - Check that `isActive: true` in provider config
   - Verify `connectionType` is set correctly

2. **Credential form not showing**
   - Ensure provider has entry in `PROVIDER_CREDENTIAL_FIELDS`
   - Check that `connectionType` is `CONNECTION_TYPES.CREDENTIAL`

3. **OAuth redirect fails**
   - Verify environment variables are set
   - Check redirect URI matches provider settings
   - Ensure HTTPS in production

4. **Credentials not saving**
   - Check browser console for errors
   - Verify Supabase connection
   - Check RLS policies on `shop_payment_accounts` table

### Debug Mode

Enable debug logging by adding to components:

```javascript
console.log("Provider config:", getProviderConfig(providerId));
console.log("Connection type:", provider.connectionType);
console.log("Credential fields:", getProviderCredentialFields(providerId));
```

---

## Future Enhancements

1. **Credential Encryption** - Implement AES-256 encryption for stored credentials
2. **Credential Validation** - Add API call to validate credentials with provider
3. **Webhook Configuration** - Auto-configure webhooks during connection
4. **Provider Health Check** - Periodic validation of connected accounts
5. **Multi-Currency Support** - Display supported currencies in UI
6. **Payment Processing** - Implement actual payment processing for each provider

---

## Changelog

### v1.0.0 (2026-03-30)

- Initial implementation of multi-gateway payment system
- Added 45+ payment providers across 10 regions
- Support for OAuth and credential-based connections
- Regional provider grouping in UI
- Credential form with validation
- Sandbox/Live mode toggle
