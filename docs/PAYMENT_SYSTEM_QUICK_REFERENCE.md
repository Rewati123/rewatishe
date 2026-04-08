# Payment System Quick Reference

## Quick Start

### Connect a Provider (Vendor)

1. Go to **Vendor Dashboard → Settings → Payments**
2. Choose a provider from tabs:
   - **Recommended**: SheconomyPay (best rates)
   - **All Providers**: Browse all 45+ providers
   - **By Region**: Find local payment methods

3. Click **Connect**:

- Credential/manual providers → Visible in frontend and connectable
- OAuth providers → Implemented but hidden in frontend UI

---

## Key Files

| File                                                           | Purpose                                      |
| -------------------------------------------------------------- | -------------------------------------------- |
| `lib/utils/payment-utils.js`                                   | Provider configs, credential fields, helpers |
| `stores/paymentStore.js`                                       | State management (Zustand)                   |
| `lib/services/shared/payment-account-service.js`               | Database operations                          |
| `components/vendor/payment-settings/PaymentSettingsPage.js`    | Main settings UI                             |
| `components/vendor/payment-settings/PaymentProviderCard.js`    | Provider card component                      |
| `components/vendor/payment-settings/PaymentConnectionModal.js` | Connection modal                             |

---

## Connection Types

```javascript
import { CONNECTION_TYPES } from "@/lib/utils/payment-utils";

CONNECTION_TYPES.OAUTH; // Stripe, PayPal, Razorpay
CONNECTION_TYPES.CREDENTIAL; // Paystack, Flutterwave, PayTabs
CONNECTION_TYPES.MANUAL; // COD, Bank Transfer
```

Frontend behavior: only `CONNECTION_TYPES.CREDENTIAL` and `CONNECTION_TYPES.MANUAL` are shown in vendor-facing UI.

To show OAuth cards again in frontend, set:

```env
NEXT_PUBLIC_SHOW_OAUTH_PROVIDERS=true
```

Then restart the app/build.

---

## Helper Functions

```javascript
import {
  PAYMENT_PROVIDERS_CONFIG,
  PROVIDER_CREDENTIAL_FIELDS,
  getProviderCredentialFields,
  isCredentialProvider,
  isManualProvider,
  validateProviderCredentials,
  getProvidersByRegion,
  getRegionDisplayName,
} from "@/lib/utils/payment-utils";

// Get credential fields for a provider
const fields = getProviderCredentialFields("paystack");
// Returns: { fields: [...], modeOptions: [...], helpUrl: "..." }

// Check if provider uses credentials
const usesCreds = isCredentialProvider("paystack"); // true

// Validate credentials
const result = validateProviderCredentials("paystack", {
  publicKey: "pk_test_xxx",
  secretKey: "sk_test_xxx",
});
// Returns: { valid: true, errors: [] }

// Get providers by region
const africaProviders = getProvidersByRegion("africa");

// Get display name for region
const name = getRegionDisplayName("middle_east"); // "Middle East"
```

---

## Store Actions

```javascript
import usePaymentStore from "@/stores/paymentStore";

const {
  // State
  paymentAccounts,
  isLoading,
  error,

  // Actions
  loadPaymentAccounts, // Load all connected accounts
  connectPaymentAccount, // For OAuth (after callback)
  savePaymentCredentials, // For credential-based
  disconnectPaymentAccount, // Remove connection
  checkPaymentSetupStatus, // Check if setup complete
} = usePaymentStore();

// Save credentials (for credential-based providers)
await savePaymentCredentials(shopId, "paystack", {
  publicKey: "pk_test_xxx",
  secretKey: "sk_test_xxx",
  mode: "sandbox",
});
```

---

## Service Methods

```javascript
import { paymentAccountService } from "@/lib/services/shared";

// Save credentials
await paymentAccountService.savePaymentCredentials(
  shopId,
  "paystack",
  { publicKey: "pk_xxx", secretKey: "sk_xxx" },
  "sandbox",
);

// Get credentials (for payment processing)
const result = await paymentAccountService.getPaymentCredentials(
  shopId,
  "paystack",
);
// result.data = { provider, credentials, mode, status, connectedAt }
```

---

## Add New Provider (5 Steps)

### Step 1: Add to PAYMENT_PROVIDERS enum

```javascript
// lib/utils/payment-utils.js
export const PAYMENT_PROVIDERS = {
  // ... existing
  MYPROVIDER: "myprovider",
};
```

### Step 2: Add config to PAYMENT_PROVIDERS_CONFIG

```javascript
{
  id: PAYMENT_PROVIDERS.MYPROVIDER,
  name: "My Provider",
  description: "Description here",
  color: "#FF5722",
  bgColor: "bg-orange-100",
  textColor: "text-orange-600",
  region: PAYMENT_REGIONS.GLOBAL,
  connectionType: CONNECTION_TYPES.CREDENTIAL,
  supportedCurrencies: ["USD", "EUR"],
  isActive: true,
  isDefault: false,
  features: ["Feature 1", "Feature 2"],
  dashboardUrl: "https://dashboard.myprovider.com",
  helpUrl: "https://docs.myprovider.com",
}
```

### Step 3: Add credential fields (if credential-based)

```javascript
// In PROVIDER_CREDENTIAL_FIELDS
myprovider: {
  fields: [
    { key: "apiKey", label: "API Key", type: "text", required: true },
    { key: "secretKey", label: "Secret", type: "password", required: true },
  ],
  modeOptions: [
    { value: "sandbox", label: "Test" },
    { value: "live", label: "Live" },
  ],
  helpUrl: "https://docs.myprovider.com/keys"
}
```

### Step 4: For OAuth - Create routes

```
app/api/oauth/myprovider/start/route.js
app/api/oauth/myprovider/callback/route.js
```

### Step 5: Add env vars (OAuth only)

```env
MYPROVIDER_CLIENT_ID=xxx
MYPROVIDER_CLIENT_SECRET=xxx
MYPROVIDER_REDIRECT_URI=https://app.com/api/oauth/myprovider/callback
```

---

## Provider Regions

| Region         | Code             | Example Providers        |
| -------------- | ---------------- | ------------------------ |
| Global         | `global`         | Stripe, PayPal           |
| India          | `india`          | Razorpay, Cashfree, PayU |
| Africa         | `africa`         | Paystack, Flutterwave    |
| Middle East    | `middle_east`    | PayTabs, MyFatoorah      |
| Southeast Asia | `southeast_asia` | Midtrans, Xendit         |
| Europe         | `europe`         | Mollie, Klarna           |
| Nepal          | `nepal`          | Khalti, eSewa            |
| Bangladesh     | `bangladesh`     | aamarPay                 |
| Turkey         | `turkey`         | PayTR, iyzico            |

---

## Database

**Table:** `shop_payment_accounts`

| Column          | For OAuth           | For Credentials                           |
| --------------- | ------------------- | ----------------------------------------- |
| `merchant_id`   | Provider account ID | API key or provider ID                    |
| `access_token`  | OAuth token         | null                                      |
| `refresh_token` | OAuth refresh       | null                                      |
| `metadata`      | `{ }`               | `{ credentials: "...", mode: "sandbox" }` |

---

## Common Issues

| Issue               | Solution                                    |
| ------------------- | ------------------------------------------- |
| "Coming Soon" shown | Check `isActive: true` and `connectionType` |
| Form not showing    | Add entry to `PROVIDER_CREDENTIAL_FIELDS`   |
| OAuth fails         | Check env vars and redirect URI             |
| Save fails          | Check Supabase connection and RLS           |
