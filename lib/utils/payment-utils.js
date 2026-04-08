/**
 * Payment Utilities
 * Helper functions for payment processing and validation
 * Location: /lib/utils/payment-utils.js
 */

/**
 * Connection types for payment providers
 */
export const CONNECTION_TYPES = {
  OAUTH: "oauth",
  CREDENTIAL: "credential",
  MANUAL: "manual", // For COD, Bank Transfer, etc.
};

/**
 * Vendor UI feature flag for OAuth provider visibility.
 * Default is hidden unless explicitly enabled.
 */
export const SHOW_OAUTH_IN_VENDOR_UI =
  process.env.NEXT_PUBLIC_SHOW_OAUTH_PROVIDERS === "true";

/**
 * Payment provider regions
 */
export const PAYMENT_REGIONS = {
  GLOBAL: "global",
  INDIA: "india",
  AFRICA: "africa",
  MIDDLE_EAST: "middle_east",
  SOUTHEAST_ASIA: "southeast_asia",
  EUROPE: "europe",
  NEPAL: "nepal",
  BANGLADESH: "bangladesh",
  TURKEY: "turkey",
  LATIN_AMERICA: "latin_america",
};

/**
 * Payment provider configurations
 * Enhanced to include 40+ providers matching PHP EcommerceGo project
 */
export const PAYMENT_PROVIDERS = {
  // Default & Primary Providers
  SHECONOMYPAY: "sheconomypay",
  RAZORPAY: "razorpay",
  PAYPAL: "paypal",
  STRIPE: "stripe",

  // India Regional
  PAYU: "payu",
  CASHFREE: "cashfree",
  PHONEPE: "phonepe",
  PAYTM: "paytm",
  EASEBUZZ: "easebuzz",
  INSTAMOJO: "instamojo",

  // Africa Regional
  PAYSTACK: "paystack",
  FLUTTERWAVE: "flutterwave",
  PAYFAST: "payfast",
  PAYNOW: "paynow",
  DPO_PAY: "dpo_pay",
  OZOW: "ozow",
  CINETPAY: "cinetpay",
  FEDAPAY: "fedapay",

  // Middle East Regional
  PAYTABS: "paytabs",
  TAP: "tap",
  BENEFIT: "benefit",
  MYFATOORAH: "myfatoorah",
  TELR: "telr",

  // Southeast Asia Regional
  MIDTRANS: "midtrans",
  XENDIT: "xendit",
  TOYYIBPAY: "toyyibpay",
  SENANGPAY: "senangpay",
  BILLPLZ: "billplz",

  // Europe Regional
  MOLLIE: "mollie",
  SOFORT: "sofort",
  KLARNA: "klarna",

  // Global/International
  BRAINTREE: "braintree",
  AUTHORIZE_NET: "authorize_net",
  PADDLE: "paddle",
  SKRILL: "skrill",
  COINGATE: "coingate",
  PAYMENTWALL: "paymentwall",

  // Nepal Regional
  KHALTI: "khalti",
  ESEWA: "esewa",

  // Bangladesh Regional
  AAMARPAY: "aamarpay",
  SSLCOMMERZ: "sslcommerz",

  // Turkey Regional
  PAYTR: "paytr",
  IYZIPAY: "iyzipay",

  // Manual/Offline
  COD: "cod",
  BANK_TRANSFER: "bank_transfer",

  // Deprecated/Legacy (kept for backward compatibility)
  GOOGLEPAY: "googlepay",
};

/**
 * Payment event types
 */
export const PAYMENT_EVENT_TYPES = {
  SUCCESS: "success",
  FAILURE: "failure",
  REFUND: "refund",
  WEBHOOK: "webhook",
  CAPTURE: "capture",
  AUTHORIZATION: "authorization",
  SETTLEMENT: "settlement",
  CHARGEBACK: "chargeback",
  DISPUTE: "dispute",
};

/**
 * Payment status types
 */
export const PAYMENT_STATUS_TYPES = {
  COMPLETED: "completed",
  FAILED: "failed",
  PENDING: "pending",
  PROCESSING: "processing",
  CANCELLED: "cancelled",
};

/**
 * Payment account status types
 */
export const PAYMENT_ACCOUNT_STATUS = {
  CONNECTED: "connected",
  DISCONNECTED: "disconnected",
  PENDING: "pending",
  SUSPENDED: "suspended",
  EXPIRED: "expired",
};

/**
 * Supported currencies with their details
 * Enhanced to support more international currencies
 */
export const SUPPORTED_CURRENCIES = {
  INR: { name: "Indian Rupee", symbol: "₹", code: "INR" },
  USD: { name: "US Dollar", symbol: "$", code: "USD" },
  EUR: { name: "Euro", symbol: "€", code: "EUR" },
  GBP: { name: "British Pound", symbol: "£", code: "GBP" },
  AUD: { name: "Australian Dollar", symbol: "A$", code: "AUD" },
  CAD: { name: "Canadian Dollar", symbol: "C$", code: "CAD" },
  SGD: { name: "Singapore Dollar", symbol: "S$", code: "SGD" },
  JPY: { name: "Japanese Yen", symbol: "¥", code: "JPY" },
  // African currencies
  ZAR: { name: "South African Rand", symbol: "R", code: "ZAR" },
  NGN: { name: "Nigerian Naira", symbol: "₦", code: "NGN" },
  KES: { name: "Kenyan Shilling", symbol: "KSh", code: "KES" },
  GHS: { name: "Ghanaian Cedi", symbol: "₵", code: "GHS" },
  // Middle East currencies
  AED: { name: "UAE Dirham", symbol: "د.إ", code: "AED" },
  SAR: { name: "Saudi Riyal", symbol: "ر.س", code: "SAR" },
  BHD: { name: "Bahraini Dinar", symbol: "BD", code: "BHD" },
  KWD: { name: "Kuwaiti Dinar", symbol: "د.ك", code: "KWD" },
  // Southeast Asian currencies
  MYR: { name: "Malaysian Ringgit", symbol: "RM", code: "MYR" },
  IDR: { name: "Indonesian Rupiah", symbol: "Rp", code: "IDR" },
  PHP: { name: "Philippine Peso", symbol: "₱", code: "PHP" },
  THB: { name: "Thai Baht", symbol: "฿", code: "THB" },
  VND: { name: "Vietnamese Dong", symbol: "₫", code: "VND" },
  // South Asian currencies
  NPR: { name: "Nepalese Rupee", symbol: "रू", code: "NPR" },
  BDT: { name: "Bangladeshi Taka", symbol: "৳", code: "BDT" },
  LKR: { name: "Sri Lankan Rupee", symbol: "Rs", code: "LKR" },
  PKR: { name: "Pakistani Rupee", symbol: "₨", code: "PKR" },
  // European currencies
  CHF: { name: "Swiss Franc", symbol: "CHF", code: "CHF" },
  SEK: { name: "Swedish Krona", symbol: "kr", code: "SEK" },
  NOK: { name: "Norwegian Krone", symbol: "kr", code: "NOK" },
  DKK: { name: "Danish Krone", symbol: "kr", code: "DKK" },
  PLN: { name: "Polish Zloty", symbol: "zł", code: "PLN" },
  TRY: { name: "Turkish Lira", symbol: "₺", code: "TRY" },
  // Latin American currencies
  BRL: { name: "Brazilian Real", symbol: "R$", code: "BRL" },
  MXN: { name: "Mexican Peso", symbol: "$", code: "MXN" },
  CLP: { name: "Chilean Peso", symbol: "$", code: "CLP" },
  COP: { name: "Colombian Peso", symbol: "$", code: "COP" },
  ARS: { name: "Argentine Peso", symbol: "$", code: "ARS" },
};

/**
 * Settlement schedule options
 */
export const SETTLEMENT_SCHEDULES = {
  DAILY: "daily",
  WEEKLY: "weekly",
  MONTHLY: "monthly",
};

/**
 * Credential field definitions for manual-entry payment providers
 * Based on PHP EcommerceGo project implementation
 */
export const PROVIDER_CREDENTIAL_FIELDS = {
  // India Regional
  [PAYMENT_PROVIDERS.PAYU]: {
    fields: [
      {
        key: "merchant_key",
        label: "Merchant Key",
        type: "text",
        required: true,
        placeholder: "Enter your PayU merchant key",
      },
      {
        key: "salt_key",
        label: "Salt Key",
        type: "password",
        required: true,
        placeholder: "Enter your PayU salt key",
      },
    ],
    modeOptions: { sandbox: "Test Mode", live: "Live Mode" },
    helpUrl: "https://docs.payu.in/",
  },
  [PAYMENT_PROVIDERS.EASEBUZZ]: {
    fields: [
      {
        key: "merchant_key",
        label: "Merchant Key",
        type: "text",
        required: true,
      },
      { key: "salt_key", label: "Salt Key", type: "password", required: true },
    ],
    modeOptions: { test: "Test Environment", prod: "Production" },
    helpUrl: "https://docs.easebuzz.in/",
  },
  [PAYMENT_PROVIDERS.INSTAMOJO]: {
    fields: [
      { key: "api_key", label: "API Key", type: "text", required: true },
      {
        key: "auth_token",
        label: "Auth Token",
        type: "password",
        required: true,
      },
      {
        key: "private_salt",
        label: "Private Salt",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Test Mode", live: "Live Mode" },
    helpUrl: "https://docs.instamojo.com/",
  },

  // Africa Regional
  [PAYMENT_PROVIDERS.PAYSTACK]: {
    fields: [
      {
        key: "public_key",
        label: "Public Key",
        type: "text",
        required: true,
        placeholder: "pk_test_xxx or pk_live_xxx",
      },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
        placeholder: "sk_test_xxx or sk_live_xxx",
      },
    ],
    helpUrl: "https://paystack.com/docs/",
  },
  [PAYMENT_PROVIDERS.FLUTTERWAVE]: {
    fields: [
      { key: "public_key", label: "Public Key", type: "text", required: true },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
      {
        key: "encryption_key",
        label: "Encryption Key",
        type: "password",
        required: false,
      },
    ],
    helpUrl: "https://developer.flutterwave.com/",
  },
  [PAYMENT_PROVIDERS.PAYFAST]: {
    fields: [
      {
        key: "merchant_id",
        label: "Merchant ID",
        type: "text",
        required: true,
      },
      {
        key: "merchant_key",
        label: "Merchant Key",
        type: "password",
        required: true,
      },
      {
        key: "passphrase",
        label: "Passphrase",
        type: "password",
        required: false,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://developers.payfast.co.za/",
  },
  [PAYMENT_PROVIDERS.PAYNOW]: {
    fields: [
      {
        key: "integration_id",
        label: "Integration ID",
        type: "text",
        required: true,
      },
      {
        key: "integration_key",
        label: "Integration Key",
        type: "password",
        required: true,
      },
    ],
    helpUrl: "https://developers.paynow.co.zw/",
  },
  [PAYMENT_PROVIDERS.DPO_PAY]: {
    fields: [
      {
        key: "company_token",
        label: "Company Token",
        type: "text",
        required: true,
      },
      {
        key: "service_type",
        label: "Service Type",
        type: "text",
        required: true,
        defaultValue: "5525",
      },
    ],
    helpUrl: "https://developer.dpogroup.com/",
  },
  [PAYMENT_PROVIDERS.OZOW]: {
    fields: [
      { key: "site_code", label: "Site Code", type: "text", required: true },
      {
        key: "private_key",
        label: "Private Key",
        type: "password",
        required: true,
      },
      { key: "api_key", label: "API Key", type: "password", required: true },
    ],
    helpUrl: "https://ozow.com/integration-documentation/",
  },
  [PAYMENT_PROVIDERS.CINETPAY]: {
    fields: [
      { key: "site_id", label: "Site ID", type: "text", required: true },
      { key: "api_key", label: "API Key", type: "password", required: true },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: false,
      },
    ],
    helpUrl: "https://docs.cinetpay.com/",
  },
  [PAYMENT_PROVIDERS.FEDAPAY]: {
    fields: [
      { key: "public_key", label: "Public Key", type: "text", required: true },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Test Mode", live: "Live Mode" },
    helpUrl: "https://docs.fedapay.com/",
  },

  // Middle East Regional
  [PAYMENT_PROVIDERS.PAYTABS]: {
    fields: [
      { key: "profile_id", label: "Profile ID", type: "text", required: true },
      {
        key: "server_key",
        label: "Server Key",
        type: "password",
        required: true,
      },
      {
        key: "region",
        label: "Region",
        type: "select",
        required: true,
        options: [
          { value: "ARE", label: "UAE" },
          { value: "SAU", label: "Saudi Arabia" },
          { value: "EGY", label: "Egypt" },
          { value: "OMN", label: "Oman" },
          { value: "JOR", label: "Jordan" },
          { value: "GLOBAL", label: "Global" },
        ],
      },
    ],
    helpUrl: "https://site.paytabs.com/en/developer/",
  },
  [PAYMENT_PROVIDERS.TAP]: {
    fields: [
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
        placeholder: "sk_test_xxx or sk_live_xxx",
      },
    ],
    helpUrl: "https://tappayments.api-docs.io/",
  },
  [PAYMENT_PROVIDERS.BENEFIT]: {
    fields: [
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
      {
        key: "private_key",
        label: "Private Key",
        type: "textarea",
        required: true,
      },
    ],
    helpUrl: "https://www.benefit.bh/",
  },
  [PAYMENT_PROVIDERS.MYFATOORAH]: {
    fields: [
      { key: "api_key", label: "API Key", type: "password", required: true },
      {
        key: "country_iso",
        label: "Country",
        type: "select",
        required: true,
        options: [
          { value: "KWT", label: "Kuwait" },
          { value: "SAU", label: "Saudi Arabia" },
          { value: "BHR", label: "Bahrain" },
          { value: "ARE", label: "UAE" },
          { value: "QAT", label: "Qatar" },
          { value: "OMN", label: "Oman" },
          { value: "JOD", label: "Jordan" },
          { value: "EGY", label: "Egypt" },
        ],
      },
    ],
    modeOptions: { test: "Test Mode", live: "Live Mode" },
    helpUrl: "https://myfatoorah.readme.io/",
  },
  [PAYMENT_PROVIDERS.TELR]: {
    fields: [
      { key: "store_id", label: "Store ID", type: "text", required: true },
      {
        key: "authkey",
        label: "Authentication Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { test: "Test Mode", live: "Live Mode" },
    helpUrl: "https://telr.com/support/",
  },

  // Southeast Asia Regional
  [PAYMENT_PROVIDERS.MIDTRANS]: {
    fields: [
      {
        key: "server_key",
        label: "Server Key",
        type: "password",
        required: true,
      },
      { key: "client_key", label: "Client Key", type: "text", required: true },
    ],
    modeOptions: { sandbox: "Sandbox", production: "Production" },
    helpUrl: "https://docs.midtrans.com/",
  },
  [PAYMENT_PROVIDERS.XENDIT]: {
    fields: [
      { key: "api_key", label: "API Key", type: "password", required: true },
      {
        key: "callback_token",
        label: "Callback Verification Token",
        type: "password",
        required: false,
      },
    ],
    helpUrl: "https://developers.xendit.co/",
  },
  [PAYMENT_PROVIDERS.TOYYIBPAY]: {
    fields: [
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
      {
        key: "category_code",
        label: "Category Code",
        type: "text",
        required: true,
      },
    ],
    helpUrl: "https://toyyibpay.com/apireference/",
  },
  [PAYMENT_PROVIDERS.SENANGPAY]: {
    fields: [
      {
        key: "merchant_id",
        label: "Merchant ID",
        type: "text",
        required: true,
      },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://guide.senangpay.my/",
  },
  [PAYMENT_PROVIDERS.BILLPLZ]: {
    fields: [
      { key: "api_key", label: "API Key", type: "password", required: true },
      {
        key: "collection_id",
        label: "Collection ID",
        type: "text",
        required: true,
      },
      {
        key: "signature_key",
        label: "X Signature Key",
        type: "password",
        required: false,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://www.billplz.com/api",
  },

  // Europe Regional
  [PAYMENT_PROVIDERS.MOLLIE]: {
    fields: [
      {
        key: "api_key",
        label: "API Key",
        type: "password",
        required: true,
        placeholder: "test_xxx or live_xxx",
      },
      { key: "profile_id", label: "Profile ID", type: "text", required: false },
    ],
    helpUrl: "https://docs.mollie.com/",
  },
  [PAYMENT_PROVIDERS.SOFORT]: {
    fields: [
      {
        key: "config_key",
        label: "Configuration Key",
        type: "password",
        required: true,
      },
    ],
    helpUrl: "https://www.sofort.com/integrationCenter-eng-DE/",
  },
  [PAYMENT_PROVIDERS.KLARNA]: {
    fields: [
      { key: "username", label: "API Username", type: "text", required: true },
      {
        key: "password",
        label: "API Password",
        type: "password",
        required: true,
      },
      {
        key: "region",
        label: "Region",
        type: "select",
        required: true,
        options: [
          { value: "EU", label: "Europe" },
          { value: "NA", label: "North America" },
          { value: "OC", label: "Oceania" },
        ],
      },
    ],
    modeOptions: { playground: "Test Mode", live: "Live Mode" },
    helpUrl: "https://docs.klarna.com/",
  },

  // Global Providers
  [PAYMENT_PROVIDERS.BRAINTREE]: {
    fields: [
      {
        key: "merchant_id",
        label: "Merchant ID",
        type: "text",
        required: true,
      },
      { key: "public_key", label: "Public Key", type: "text", required: true },
      {
        key: "private_key",
        label: "Private Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", production: "Production" },
    helpUrl: "https://developer.paypal.com/braintree/docs/",
  },
  [PAYMENT_PROVIDERS.AUTHORIZE_NET]: {
    fields: [
      { key: "login_id", label: "API Login ID", type: "text", required: true },
      {
        key: "transaction_key",
        label: "Transaction Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://developer.authorize.net/",
  },
  [PAYMENT_PROVIDERS.PADDLE]: {
    fields: [
      { key: "vendor_id", label: "Vendor ID", type: "text", required: true },
      {
        key: "vendor_auth_code",
        label: "Vendor Auth Code",
        type: "password",
        required: true,
      },
      {
        key: "public_key",
        label: "Public Key",
        type: "textarea",
        required: false,
      },
    ],
    helpUrl: "https://developer.paddle.com/",
  },
  [PAYMENT_PROVIDERS.SKRILL]: {
    fields: [
      {
        key: "merchant_email",
        label: "Merchant Email",
        type: "email",
        required: true,
      },
      {
        key: "secret_word",
        label: "Secret Word",
        type: "password",
        required: false,
      },
    ],
    helpUrl: "https://www.skrill.com/en/business/",
  },
  [PAYMENT_PROVIDERS.COINGATE]: {
    fields: [
      {
        key: "auth_token",
        label: "Auth Token",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://developer.coingate.com/",
  },
  [PAYMENT_PROVIDERS.PAYMENTWALL]: {
    fields: [
      { key: "public_key", label: "Project Key", type: "text", required: true },
      {
        key: "private_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { test: "Test Mode", live: "Live Mode" },
    helpUrl: "https://docs.paymentwall.com/",
  },

  // Nepal Regional
  [PAYMENT_PROVIDERS.KHALTI]: {
    fields: [
      { key: "public_key", label: "Public Key", type: "text", required: true },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://docs.khalti.com/",
  },
  [PAYMENT_PROVIDERS.ESEWA]: {
    fields: [
      {
        key: "merchant_id",
        label: "Merchant Code",
        type: "text",
        required: true,
      },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://developer.esewa.com.np/",
  },

  // Bangladesh Regional
  [PAYMENT_PROVIDERS.AAMARPAY]: {
    fields: [
      { key: "store_id", label: "Store ID", type: "text", required: true },
      {
        key: "signature_key",
        label: "Signature Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://aamarpay.readme.io/",
  },
  [PAYMENT_PROVIDERS.SSLCOMMERZ]: {
    fields: [
      { key: "store_id", label: "Store ID", type: "text", required: true },
      {
        key: "store_password",
        label: "Store Password",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://developer.sslcommerz.com/",
  },

  // Turkey Regional
  [PAYMENT_PROVIDERS.PAYTR]: {
    fields: [
      {
        key: "merchant_id",
        label: "Merchant ID",
        type: "text",
        required: true,
      },
      {
        key: "merchant_key",
        label: "Merchant Key",
        type: "password",
        required: true,
      },
      {
        key: "merchant_salt",
        label: "Merchant Salt",
        type: "password",
        required: true,
      },
    ],
    helpUrl: "https://dev.paytr.com/",
  },
  [PAYMENT_PROVIDERS.IYZIPAY]: {
    fields: [
      { key: "api_key", label: "API Key", type: "text", required: true },
      {
        key: "secret_key",
        label: "Secret Key",
        type: "password",
        required: true,
      },
    ],
    modeOptions: { sandbox: "Sandbox", live: "Live" },
    helpUrl: "https://dev.iyzipay.com/",
  },

  // Manual/Offline Payment Methods
  [PAYMENT_PROVIDERS.COD]: {
    fields: [
      {
        key: "description",
        label: "Instructions for Customer",
        type: "textarea",
        required: false,
        placeholder: "Enter instructions shown to customer at checkout",
      },
    ],
    noModeSelector: true,
  },
  [PAYMENT_PROVIDERS.BANK_TRANSFER]: {
    fields: [
      { key: "bank_name", label: "Bank Name", type: "text", required: true },
      {
        key: "account_name",
        label: "Account Holder Name",
        type: "text",
        required: true,
      },
      {
        key: "account_number",
        label: "Account Number",
        type: "text",
        required: true,
      },
      {
        key: "ifsc_code",
        label: "IFSC Code / Swift Code",
        type: "text",
        required: false,
      },
      { key: "branch", label: "Branch", type: "text", required: false },
      {
        key: "instructions",
        label: "Additional Instructions",
        type: "textarea",
        required: false,
      },
    ],
    noModeSelector: true,
  },
};

/**
 * Detailed payment provider configurations for UI components
 * SheconomyPay is moved to first position as default provider
 */
export const PAYMENT_PROVIDERS_CONFIG = [
  {
    id: PAYMENT_PROVIDERS.SHECONOMYPAY,
    name: "SheconomyPay",
    description:
      "Default & recommended payment solution for women entrepreneurs",
    logo: "/images/providers/sheconomypay.png",
    bgColor: "bg-gradient-to-r from-purple-100 to-pink-100",
    textColor: "text-purple-600",
    buttonColor:
      "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700",
    color: "#8B5CF6",
    website: "https://sheconomypay.com",
    dashboardUrl: "/dashboard/payments",
    features: [
      "Zero setup fees & monthly charges",
      "Instant activation - start accepting payments in minutes",
      "All payment methods supported (Cards, UPI, Net Banking, Wallets)",
      "Automated T+1 settlements",
      "Advanced fraud protection with AI",
      "Priority 24/7 dedicated support",
    ],
    processingTime: "Instant activation, T+1 settlement",
    fees: "Competitive rates with transparent pricing",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: true,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR", "USD", "EUR", "GBP"],
    specialBenefits: [
      "First 100 transactions completely free",
      "No minimum balance requirement",
      "Dedicated account manager",
      "Custom payment pages with your branding",
      "Advanced analytics dashboard",
      "Multi-currency support",
    ],
    pricing: {
      domesticCards: "1.8% + ₹3 per transaction",
      upi: "0.5% (maximum ₹10 per transaction)",
      netBanking: "₹10 per transaction",
      wallet: "2% per transaction",
      emi: "As per bank rates + 2% processing fee",
      international: "3.5% per transaction",
    },
    specialNote:
      "Our default payment solution designed specifically for women entrepreneurs with the best rates and features.",
  },
  {
    id: PAYMENT_PROVIDERS.RAZORPAY,
    name: "Razorpay",
    description: "Popular payment gateway for Indian businesses",
    logo: "/images/providers/razorpay.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-600",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#3395ff",
    website: "https://razorpay.com",
    dashboardUrl: "https://dashboard.razorpay.com",
    features: [
      "Accept all major payment methods",
      "Real-time payment tracking",
      "Automated settlements",
      "Comprehensive APIs",
      "Payment links & QR codes",
      "Subscriptions & recurring payments",
    ],
    processingTime: "Instant to 3 business days",
    fees: "2% + GST per transaction",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.PAYPAL,
    name: "PayPal",
    description: "Global payment solution for international transactions",
    logo: "/images/providers/paypal.png",
    bgColor: "bg-blue-50",
    textColor: "text-blue-800",
    buttonColor: "bg-blue-800 hover:bg-blue-900",
    color: "#003087",
    website: "https://paypal.com",
    dashboardUrl: "https://paypal.com/business",
    features: [
      "Global payment acceptance",
      "Buyer and seller protection",
      "Recurring payments",
      "Multi-currency support",
      "International shipping tools",
      "One Touch checkout",
    ],
    processingTime: "3-5 business days",
    fees: "3.49% + fixed fee per transaction",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: [
      "USD",
      "EUR",
      "GBP",
      "AUD",
      "CAD",
      "INR",
      "JPY",
      "SGD",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.STRIPE,
    name: "Stripe",
    description: "Developer-friendly global payments platform",
    logo: "/images/providers/stripe.png",
    bgColor: "bg-indigo-50",
    textColor: "text-indigo-600",
    buttonColor: "bg-indigo-600 hover:bg-indigo-700",
    color: "#635bff",
    website: "https://stripe.com",
    dashboardUrl: "https://dashboard.stripe.com",
    features: [
      "Unified payments platform",
      "Advanced fraud detection",
      "Subscription management",
      "Global compliance",
      "Connect platform",
      "Billing & invoicing",
    ],
    processingTime: "2-7 business days",
    fees: "2.9% + 30¢ per successful card charge",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: [
      "USD",
      "EUR",
      "GBP",
      "AUD",
      "CAD",
      "INR",
      "JPY",
      "SGD",
      "CHF",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.PAYU,
    name: "PayU",
    description: "Leading payment gateway in India",
    logo: "/images/providers/payu.png",
    bgColor: "bg-green-100",
    textColor: "text-green-600",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#00a652",
    website: "https://payu.in",
    dashboardUrl: "https://onboarding.payu.in",
    features: [
      "UPI payments",
      "EMI options",
      "LazyPay integration",
      "Risk management",
      "Payment gateway",
      "Payment orchestration",
    ],
    processingTime: "T+1 working day",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },
  {
    id: PAYMENT_PROVIDERS.CASHFREE,
    name: "Cashfree Payments",
    description: "Complete payment and banking solutions",
    logo: "/images/providers/cashfree.png",
    bgColor: "bg-orange-100",
    textColor: "text-orange-600",
    buttonColor: "bg-orange-600 hover:bg-orange-700",
    color: "#FF6B35",
    website: "https://cashfree.com",
    dashboardUrl: "https://dashboard.cashfree.com",
    features: [
      "Instant refunds",
      "Automated reconciliation",
      "Bulk payouts",
      "Payment analytics",
      "Payment gateway",
      "Payment links",
    ],
    processingTime: "T+1 settlement",
    fees: "1.9% + ₹3 per transaction",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },
  {
    id: PAYMENT_PROVIDERS.PHONEPE,
    name: "PhonePe",
    description: "Fast UPI payments and gateway services",
    logo: "/images/providers/phonepe.png",
    bgColor: "bg-purple-100",
    textColor: "text-purple-800",
    buttonColor: "bg-purple-800 hover:bg-purple-900",
    color: "#5F259F",
    website: "https://phonepe.com",
    dashboardUrl: "https://merchant.phonepe.com",
    features: [
      "Zero transaction failures",
      "Instant refunds",
      "Payment links",
      "UPI-first approach",
      "Soundbox integration",
      "QR code payments",
    ],
    processingTime: "Real-time settlements",
    fees: "UPI: Free, Cards: 2% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },
  {
    id: PAYMENT_PROVIDERS.GOOGLEPAY,
    name: "Google Pay for Business",
    description: "Simple and secure payments",
    logo: "/images/providers/googlepay.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-500",
    buttonColor: "bg-blue-500 hover:bg-blue-600",
    color: "#4285f4",
    website: "https://pay.google.com",
    dashboardUrl: "https://pay.google.com/business",
    features: [
      "Tap to pay",
      "Loyalty integration",
      "Security features",
      "Quick checkout",
      "Google Pay balance",
      "QR code payments",
    ],
    processingTime: "Instant",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: false,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["INR", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.PAYTM,
    name: "Paytm Payment Gateway",
    description: "All-in-one payment solution",
    logo: "/images/providers/paytm.png",
    bgColor: "bg-cyan-100",
    textColor: "text-cyan-800",
    buttonColor: "bg-cyan-800 hover:bg-cyan-900",
    color: "#00BAF2",
    website: "https://paytm.com/business",
    dashboardUrl: "https://business.paytm.com",
    features: [
      "Paytm wallet",
      "UPI payments",
      "QR payments",
      "Merchant services",
      "Payment gateway",
      "Soundbox",
    ],
    processingTime: "T+2 working day",
    fees: "1.99% per transaction",
    isOAuth: true,
    connectionType: CONNECTION_TYPES.OAUTH,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },

  // ============= INDIA REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.EASEBUZZ,
    name: "Easebuzz",
    description: "Complete payment solutions for Indian businesses",
    logo: "/images/providers/easebuzz.png",
    bgColor: "bg-teal-100",
    textColor: "text-teal-700",
    buttonColor: "bg-teal-600 hover:bg-teal-700",
    color: "#00B894",
    website: "https://easebuzz.in",
    dashboardUrl: "https://dashboard.easebuzz.in",
    features: [
      "UPI payments",
      "Card payments",
      "Net banking",
      "EMI",
      "Instant settlements",
    ],
    processingTime: "T+1 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },
  {
    id: PAYMENT_PROVIDERS.INSTAMOJO,
    name: "Instamojo",
    description: "Payments & e-commerce platform for India",
    logo: "/images/providers/instamojo.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#2196F3",
    website: "https://www.instamojo.com",
    dashboardUrl: "https://www.instamojo.com/dashboard/",
    features: ["Payment links", "Online store", "UPI", "Cards", "Net banking"],
    processingTime: "T+3 settlement",
    fees: "2% + ₹3 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.INDIA,
    supportedCurrencies: ["INR"],
  },

  // ============= AFRICA REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.PAYSTACK,
    name: "Paystack",
    description: "Modern online and offline payments for Africa",
    logo: "/images/providers/paystack.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-600",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#00C3F7",
    website: "https://paystack.com",
    dashboardUrl: "https://dashboard.paystack.com",
    features: [
      "Cards",
      "Bank transfers",
      "Mobile money",
      "USSD",
      "QR payments",
      "Subscriptions",
    ],
    processingTime: "T+1 settlement",
    fees: "1.5% + NGN100 local, 3.9% + NGN100 international",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["NGN", "GHS", "ZAR", "KES", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.FLUTTERWAVE,
    name: "Flutterwave",
    description: "Payments infrastructure for Africa",
    logo: "/images/providers/flutterwave.png",
    bgColor: "bg-orange-100",
    textColor: "text-orange-600",
    buttonColor: "bg-orange-500 hover:bg-orange-600",
    color: "#F5A623",
    website: "https://flutterwave.com",
    dashboardUrl: "https://dashboard.flutterwave.com",
    features: [
      "Multi-currency",
      "Mobile money",
      "Bank transfers",
      "Cards",
      "USSD",
      "Barter",
    ],
    processingTime: "Same day to T+1",
    fees: "1.4% local, 3.8% international",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: [
      "NGN",
      "GHS",
      "KES",
      "ZAR",
      "TZS",
      "UGX",
      "USD",
      "EUR",
      "GBP",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.PAYFAST,
    name: "PayFast",
    description: "South Africa's trusted payment gateway",
    logo: "/images/providers/payfast.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#00A651",
    website: "https://www.payfast.co.za",
    dashboardUrl: "https://my.payfast.co.za",
    features: [
      "Credit cards",
      "Instant EFT",
      "Mobicred",
      "SnapScan",
      "Masterpass",
      "Subscriptions",
    ],
    processingTime: "T+2 business days",
    fees: "3.5% + R2 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["ZAR"],
  },
  {
    id: PAYMENT_PROVIDERS.PAYNOW,
    name: "Paynow",
    description: "Zimbabwe's leading payment gateway",
    logo: "/images/providers/paynow.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-700 hover:bg-blue-800",
    color: "#003366",
    website: "https://www.paynow.co.zw",
    dashboardUrl: "https://www.paynow.co.zw/Home/Dashboard",
    features: [
      "EcoCash",
      "OneMoney",
      "Telecash",
      "Bank transfers",
      "Visa/Mastercard",
    ],
    processingTime: "Instant to T+1",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["USD", "ZWL"],
  },
  {
    id: PAYMENT_PROVIDERS.DPO_PAY,
    name: "DPO Pay",
    description: "Pan-African payment solutions",
    logo: "/images/providers/dpo.png",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    buttonColor: "bg-red-600 hover:bg-red-700",
    color: "#E31837",
    website: "https://www.dpogroup.com",
    dashboardUrl: "https://secure.3gdirectpay.com",
    features: [
      "Cards",
      "Mobile money",
      "Bank transfers",
      "QR codes",
      "Multi-currency",
    ],
    processingTime: "T+2 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["ZAR", "KES", "TZS", "UGX", "GHS", "NGN", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.OZOW,
    name: "Ozow",
    description: "Instant EFT payments for South Africa",
    logo: "/images/providers/ozow.png",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    buttonColor: "bg-purple-600 hover:bg-purple-700",
    color: "#6366F1",
    website: "https://www.ozow.com",
    dashboardUrl: "https://merchant.ozow.com",
    features: [
      "Instant EFT",
      "QR payments",
      "Bank integration",
      "Real-time notifications",
    ],
    processingTime: "Instant",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["ZAR"],
  },
  {
    id: PAYMENT_PROVIDERS.CINETPAY,
    name: "CinetPay",
    description: "West African payment gateway",
    logo: "/images/providers/cinetpay.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#00A651",
    website: "https://cinetpay.com",
    dashboardUrl: "https://my.cinetpay.com",
    features: [
      "Mobile money",
      "Cards",
      "Bank transfers",
      "Orange Money",
      "MTN Money",
    ],
    processingTime: "T+1 to T+3",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["XOF", "XAF", "GNF", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.FEDAPAY,
    name: "FedaPay",
    description: "Digital payments for Francophone Africa",
    logo: "/images/providers/fedapay.png",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-700",
    buttonColor: "bg-yellow-600 hover:bg-yellow-700",
    color: "#F59E0B",
    website: "https://fedapay.com",
    dashboardUrl: "https://app.fedapay.com",
    features: ["Mobile money", "Cards", "Bank transfers", "Recurring payments"],
    processingTime: "T+2 settlement",
    fees: "2.9% + €0.25 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.AFRICA,
    supportedCurrencies: ["XOF", "XAF", "EUR"],
  },

  // ============= MIDDLE EAST REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.PAYTABS,
    name: "PayTabs",
    description: "Payment solutions for MENA region",
    logo: "/images/providers/paytabs.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-700 hover:bg-blue-800",
    color: "#0066CC",
    website: "https://site.paytabs.com",
    dashboardUrl: "https://merchant.paytabs.com",
    features: [
      "Cards",
      "Apple Pay",
      "Samsung Pay",
      "MADA",
      "STC Pay",
      "Recurring",
    ],
    processingTime: "T+2 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.MIDDLE_EAST,
    supportedCurrencies: [
      "AED",
      "SAR",
      "BHD",
      "KWD",
      "OMR",
      "QAR",
      "EGP",
      "JOD",
      "USD",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.TAP,
    name: "Tap Payments",
    description: "MENA's leading payment platform",
    logo: "/images/providers/tap.png",
    bgColor: "bg-teal-100",
    textColor: "text-teal-700",
    buttonColor: "bg-teal-600 hover:bg-teal-700",
    color: "#2DD4BF",
    website: "https://tap.company",
    dashboardUrl: "https://dashboard.tap.company",
    features: ["Cards", "Apple Pay", "KNET", "MADA", "Benefit", "Fawry"],
    processingTime: "T+1 to T+3",
    fees: "2.5% + local fees",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.MIDDLE_EAST,
    supportedCurrencies: [
      "AED",
      "SAR",
      "BHD",
      "KWD",
      "OMR",
      "QAR",
      "EGP",
      "JOD",
      "USD",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.BENEFIT,
    name: "Benefit",
    description: "Bahrain's payment network",
    logo: "/images/providers/benefit.png",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    buttonColor: "bg-red-600 hover:bg-red-700",
    color: "#DC2626",
    website: "https://www.benefit.bh",
    dashboardUrl: "https://merchant.benefit.bh",
    features: ["Debit cards", "BenefitPay", "Bank transfers", "QR payments"],
    processingTime: "T+1 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.MIDDLE_EAST,
    supportedCurrencies: ["BHD", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.MYFATOORAH,
    name: "MyFatoorah",
    description: "Payment gateway for Kuwait & GCC",
    logo: "/images/providers/myfatoorah.png",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    buttonColor: "bg-purple-600 hover:bg-purple-700",
    color: "#7C3AED",
    website: "https://www.myfatoorah.com",
    dashboardUrl: "https://portal.myfatoorah.com",
    features: [
      "Cards",
      "KNET",
      "MADA",
      "Apple Pay",
      "Samsung Pay",
      "Recurring",
    ],
    processingTime: "T+2 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.MIDDLE_EAST,
    supportedCurrencies: [
      "KWD",
      "SAR",
      "BHD",
      "AED",
      "QAR",
      "OMR",
      "JOD",
      "EGP",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.TELR,
    name: "Telr",
    description: "Secure payments for Middle East",
    logo: "/images/providers/telr.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#22C55E",
    website: "https://telr.com",
    dashboardUrl: "https://secure.telr.com",
    features: [
      "Cards",
      "Apple Pay",
      "Samsung Pay",
      "Recurring payments",
      "Multi-currency",
    ],
    processingTime: "T+2 settlement",
    fees: "2.85% + AED1 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.MIDDLE_EAST,
    supportedCurrencies: [
      "AED",
      "SAR",
      "BHD",
      "KWD",
      "OMR",
      "QAR",
      "USD",
      "EUR",
      "GBP",
    ],
  },

  // ============= SOUTHEAST ASIA REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.MIDTRANS,
    name: "Midtrans",
    description: "Indonesia's leading payment gateway",
    logo: "/images/providers/midtrans.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#0EA5E9",
    website: "https://midtrans.com",
    dashboardUrl: "https://dashboard.midtrans.com",
    features: [
      "Cards",
      "Bank transfers",
      "E-wallets",
      "Convenience stores",
      "Cardless credit",
    ],
    processingTime: "T+1 to T+3",
    fees: "2.9% cards, 1% bank transfers",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.SOUTHEAST_ASIA,
    supportedCurrencies: ["IDR"],
  },
  {
    id: PAYMENT_PROVIDERS.XENDIT,
    name: "Xendit",
    description: "Payment infrastructure for Southeast Asia",
    logo: "/images/providers/xendit.png",
    bgColor: "bg-indigo-100",
    textColor: "text-indigo-700",
    buttonColor: "bg-indigo-600 hover:bg-indigo-700",
    color: "#4F46E5",
    website: "https://www.xendit.co",
    dashboardUrl: "https://dashboard.xendit.co",
    features: [
      "Cards",
      "E-wallets",
      "Bank transfers",
      "QR codes",
      "Retail outlets",
      "Disbursements",
    ],
    processingTime: "Real-time to T+2",
    fees: "2.9% cards, 1.5% e-wallets",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.SOUTHEAST_ASIA,
    supportedCurrencies: ["IDR", "PHP", "USD"],
  },
  {
    id: PAYMENT_PROVIDERS.TOYYIBPAY,
    name: "ToyyibPay",
    description: "Malaysian payment gateway",
    logo: "/images/providers/toyyibpay.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#16A34A",
    website: "https://toyyibpay.com",
    dashboardUrl: "https://toyyibpay.com/user/dashboard",
    features: ["FPX", "Credit cards", "E-wallets", "Direct debit"],
    processingTime: "T+1 settlement",
    fees: "1.5% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.SOUTHEAST_ASIA,
    supportedCurrencies: ["MYR"],
  },
  {
    id: PAYMENT_PROVIDERS.SENANGPAY,
    name: "SenangPay",
    description: "Payment gateway for Malaysian businesses",
    logo: "/images/providers/senangpay.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#3B82F6",
    website: "https://www.senangpay.my",
    dashboardUrl: "https://app.senangpay.my",
    features: [
      "FPX",
      "Credit cards",
      "E-wallets",
      "Recurring payments",
      "Split payments",
    ],
    processingTime: "T+1 to T+3",
    fees: "2% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.SOUTHEAST_ASIA,
    supportedCurrencies: ["MYR"],
  },
  {
    id: PAYMENT_PROVIDERS.BILLPLZ,
    name: "Billplz",
    description: "Malaysian billing & collection platform",
    logo: "/images/providers/billplz.png",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-700",
    buttonColor: "bg-yellow-600 hover:bg-yellow-700",
    color: "#EAB308",
    website: "https://www.billplz.com",
    dashboardUrl: "https://www.billplz.com/enterprise/bills",
    features: [
      "FPX",
      "Credit cards",
      "Recurring billing",
      "Mass billing",
      "Collection",
    ],
    processingTime: "T+1 settlement",
    fees: "1% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.SOUTHEAST_ASIA,
    supportedCurrencies: ["MYR"],
  },

  // ============= EUROPE REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.MOLLIE,
    name: "Mollie",
    description: "European payment solution",
    logo: "/images/providers/mollie.png",
    bgColor: "bg-black",
    textColor: "text-white",
    buttonColor: "bg-black hover:bg-gray-800",
    color: "#000000",
    website: "https://www.mollie.com",
    dashboardUrl: "https://my.mollie.com",
    features: [
      "iDEAL",
      "Credit cards",
      "Bancontact",
      "SOFORT",
      "Klarna",
      "Apple Pay",
    ],
    processingTime: "Next business day",
    fees: "€0.25 + % per payment method",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.EUROPE,
    supportedCurrencies: [
      "EUR",
      "GBP",
      "USD",
      "CHF",
      "SEK",
      "NOK",
      "DKK",
      "PLN",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.SOFORT,
    name: "Sofort",
    description: "Direct bank transfers in Europe",
    logo: "/images/providers/sofort.png",
    bgColor: "bg-pink-100",
    textColor: "text-pink-700",
    buttonColor: "bg-pink-600 hover:bg-pink-700",
    color: "#EC4899",
    website: "https://www.klarna.com/sofort/",
    dashboardUrl: "https://www.sofort.com/",
    features: [
      "Direct bank transfers",
      "Real-time confirmation",
      "No chargebacks",
      "SEPA integration",
    ],
    processingTime: "T+2 settlement",
    fees: "0.9% + €0.25 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.EUROPE,
    supportedCurrencies: ["EUR", "GBP", "CHF", "PLN"],
  },
  {
    id: PAYMENT_PROVIDERS.KLARNA,
    name: "Klarna",
    description: "Buy now, pay later solutions",
    logo: "/images/providers/klarna.png",
    bgColor: "bg-pink-100",
    textColor: "text-pink-600",
    buttonColor: "bg-pink-500 hover:bg-pink-600",
    color: "#FFB3C7",
    website: "https://www.klarna.com",
    dashboardUrl: "https://portal.klarna.com",
    features: [
      "Pay later",
      "Pay in 3",
      "Financing",
      "Direct payments",
      "Instant shopping",
    ],
    processingTime: "T+2 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.EUROPE,
    supportedCurrencies: [
      "EUR",
      "GBP",
      "USD",
      "SEK",
      "NOK",
      "DKK",
      "CHF",
      "AUD",
      "NZD",
    ],
  },

  // ============= GLOBAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.BRAINTREE,
    name: "Braintree",
    description: "Full-stack payment platform by PayPal",
    logo: "/images/providers/braintree.png",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
    buttonColor: "bg-gray-700 hover:bg-gray-800",
    color: "#374151",
    website: "https://www.braintreepayments.com",
    dashboardUrl: "https://www.braintreegateway.com",
    features: ["Cards", "PayPal", "Venmo", "Apple Pay", "Google Pay", "Vault"],
    processingTime: "2-7 business days",
    fees: "2.59% + $0.49 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: [
      "USD",
      "EUR",
      "GBP",
      "AUD",
      "CAD",
      "JPY",
      "SGD",
      "HKD",
    ],
  },
  {
    id: PAYMENT_PROVIDERS.AUTHORIZE_NET,
    name: "Authorize.Net",
    description: "Payment gateway for US businesses",
    logo: "/images/providers/authorizenet.png",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    buttonColor: "bg-red-600 hover:bg-red-700",
    color: "#DC2626",
    website: "https://www.authorize.net",
    dashboardUrl: "https://account.authorize.net",
    features: [
      "Cards",
      "eChecks",
      "Digital payments",
      "Fraud detection",
      "Recurring billing",
    ],
    processingTime: "2-4 business days",
    fees: "2.9% + $0.30 per transaction + $25/mo",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["USD", "CAD", "GBP", "EUR"],
  },
  {
    id: PAYMENT_PROVIDERS.PADDLE,
    name: "Paddle",
    description: "Merchant of record for SaaS",
    logo: "/images/providers/paddle.png",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-700",
    buttonColor: "bg-yellow-600 hover:bg-yellow-700",
    color: "#FBBF24",
    website: "https://www.paddle.com",
    dashboardUrl: "https://vendors.paddle.com",
    features: [
      "Tax handling",
      "Subscriptions",
      "Global payments",
      "Checkout",
      "Invoicing",
    ],
    processingTime: "Weekly payouts",
    fees: "5% + $0.50 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["USD", "EUR", "GBP", "AUD", "CAD", "CHF", "JPY"],
  },
  {
    id: PAYMENT_PROVIDERS.SKRILL,
    name: "Skrill",
    description: "International digital wallet",
    logo: "/images/providers/skrill.png",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    buttonColor: "bg-purple-600 hover:bg-purple-700",
    color: "#7C3AED",
    website: "https://www.skrill.com",
    dashboardUrl: "https://www.skrill.com/en/business/",
    features: [
      "Digital wallet",
      "Bank transfers",
      "Cards",
      "Crypto",
      "Rapid transfer",
    ],
    processingTime: "Instant to T+3",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF"],
  },
  {
    id: PAYMENT_PROVIDERS.COINGATE,
    name: "CoinGate",
    description: "Cryptocurrency payment processor",
    logo: "/images/providers/coingate.png",
    bgColor: "bg-orange-100",
    textColor: "text-orange-700",
    buttonColor: "bg-orange-600 hover:bg-orange-700",
    color: "#EA580C",
    website: "https://coingate.com",
    dashboardUrl: "https://coingate.com/account",
    features: [
      "Bitcoin",
      "Ethereum",
      "Litecoin",
      "50+ cryptocurrencies",
      "Instant conversion",
    ],
    processingTime: "Instant to same day",
    fees: "1% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["BTC", "ETH", "LTC", "USD", "EUR"],
  },
  {
    id: PAYMENT_PROVIDERS.PAYMENTWALL,
    name: "Paymentwall",
    description: "Global payment platform",
    logo: "/images/providers/paymentwall.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#2563EB",
    website: "https://www.paymentwall.com",
    dashboardUrl: "https://api.paymentwall.com/developers/",
    features: [
      "150+ payment methods",
      "200+ countries",
      "Virtual currency",
      "Subscriptions",
    ],
    processingTime: "T+7 to T+14",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["USD", "EUR", "GBP", "JPY", "CNY", "KRW", "RUB"],
  },

  // ============= NEPAL REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.KHALTI,
    name: "Khalti",
    description: "Nepal's digital wallet & payment gateway",
    logo: "/images/providers/khalti.png",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    buttonColor: "bg-purple-600 hover:bg-purple-700",
    color: "#5C2D91",
    website: "https://khalti.com",
    dashboardUrl: "https://admin.khalti.com",
    features: [
      "Khalti wallet",
      "Bank transfers",
      "Mobile banking",
      "Connect IPS",
      "Cards",
    ],
    processingTime: "T+1 settlement",
    fees: "2% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.NEPAL,
    supportedCurrencies: ["NPR"],
  },
  {
    id: PAYMENT_PROVIDERS.ESEWA,
    name: "eSewa",
    description: "Nepal's first digital wallet",
    logo: "/images/providers/esewa.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#60A917",
    website: "https://esewa.com.np",
    dashboardUrl: "https://merchant.esewa.com.np",
    features: [
      "eSewa wallet",
      "Mobile payments",
      "QR payments",
      "Bill payments",
    ],
    processingTime: "T+1 settlement",
    fees: "2% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.NEPAL,
    supportedCurrencies: ["NPR"],
  },

  // ============= BANGLADESH REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.AAMARPAY,
    name: "aamarPay",
    description: "Bangladesh payment gateway",
    logo: "/images/providers/aamarpay.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#1E40AF",
    website: "https://aamarpay.com",
    dashboardUrl: "https://aamarpay.com/merchant-login",
    features: ["Cards", "bKash", "Nagad", "Rocket", "Bank transfers"],
    processingTime: "T+3 settlement",
    fees: "2.5% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.BANGLADESH,
    supportedCurrencies: ["BDT"],
  },
  {
    id: PAYMENT_PROVIDERS.SSLCOMMERZ,
    name: "SSLCommerz",
    description: "Bangladesh's largest payment gateway",
    logo: "/images/providers/sslcommerz.png",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    buttonColor: "bg-red-600 hover:bg-red-700",
    color: "#B91C1C",
    website: "https://www.sslcommerz.com",
    dashboardUrl: "https://securepay.sslcommerz.com",
    features: [
      "Cards",
      "Mobile banking",
      "Internet banking",
      "bKash",
      "Nagad",
      "Recurring",
    ],
    processingTime: "T+2 settlement",
    fees: "2% per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.BANGLADESH,
    supportedCurrencies: ["BDT"],
  },

  // ============= TURKEY REGIONAL PROVIDERS =============
  {
    id: PAYMENT_PROVIDERS.PAYTR,
    name: "PayTR",
    description: "Turkish payment gateway",
    logo: "/images/providers/paytr.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    color: "#1D4ED8",
    website: "https://www.paytr.com",
    dashboardUrl: "https://www.paytr.com/magaza/",
    features: [
      "Cards",
      "Bank transfers",
      "Installments",
      "3D Secure",
      "Recurring",
    ],
    processingTime: "T+1 settlement",
    fees: "Contact for pricing",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.TURKEY,
    supportedCurrencies: ["TRY", "USD", "EUR"],
  },
  {
    id: PAYMENT_PROVIDERS.IYZIPAY,
    name: "iyzico",
    description: "Turkey's leading payment platform",
    logo: "/images/providers/iyzico.png",
    bgColor: "bg-blue-100",
    textColor: "text-blue-600",
    buttonColor: "bg-blue-500 hover:bg-blue-600",
    color: "#3B82F6",
    website: "https://www.iyzico.com",
    dashboardUrl: "https://merchant.iyzipay.com",
    features: [
      "Cards",
      "iyzico wallet",
      "BKM Express",
      "Installments",
      "Marketplace",
    ],
    processingTime: "T+1 settlement",
    fees: "2.89% + TRY0.75 per transaction",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.CREDENTIAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.TURKEY,
    supportedCurrencies: ["TRY", "USD", "EUR", "GBP"],
  },

  // ============= MANUAL/OFFLINE PAYMENT METHODS =============
  {
    id: PAYMENT_PROVIDERS.COD,
    name: "Cash on Delivery",
    description: "Collect payment when order is delivered",
    logo: "/images/providers/cod.png",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    buttonColor: "bg-green-600 hover:bg-green-700",
    color: "#16A34A",
    website: null,
    dashboardUrl: null,
    features: [
      "No online payment needed",
      "Pay on delivery",
      "Cash or card at door",
    ],
    processingTime: "At delivery",
    fees: "No transaction fees",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.MANUAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["ALL"],
  },
  {
    id: PAYMENT_PROVIDERS.BANK_TRANSFER,
    name: "Bank Transfer",
    description: "Direct bank transfer payments",
    logo: "/images/providers/bank.png",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
    buttonColor: "bg-gray-600 hover:bg-gray-700",
    color: "#4B5563",
    website: null,
    dashboardUrl: null,
    features: ["Direct bank transfer", "No fees", "Manual verification"],
    processingTime: "1-3 business days",
    fees: "No transaction fees",
    isOAuth: false,
    connectionType: CONNECTION_TYPES.MANUAL,
    isActive: true,
    isDefault: false,
    region: PAYMENT_REGIONS.GLOBAL,
    supportedCurrencies: ["ALL"],
  },
];

/**
 * Helper functions for provider management
 */

/**
 * Get payment provider configuration by ID
 * @param {string} providerId - Payment provider ID
 * @returns {Object} Provider configuration
 */
export const getProviderConfig = (providerId) => {
  return (
    PAYMENT_PROVIDERS_CONFIG.find((provider) => provider.id === providerId) ||
    PAYMENT_PROVIDERS_CONFIG.find((provider) => provider.isDefault)
  );
};

/**
 * Get default provider (SheconomyPay)
 * @returns {Object} Default provider configuration
 */
export const getDefaultProvider = () => {
  return (
    PAYMENT_PROVIDERS_CONFIG.find((provider) => provider.isDefault) ||
    PAYMENT_PROVIDERS_CONFIG[0]
  );
};

/**
 * Get all active providers
 * @returns {Array} List of active providers
 */
export const getActiveProviders = () => {
  return PAYMENT_PROVIDERS_CONFIG.filter((provider) => provider.isActive);
};

/**
 * Get all OAuth providers
 * @returns {Array} List of OAuth providers
 */
export const getOAuthProviders = () => {
  return PAYMENT_PROVIDERS_CONFIG.filter((provider) => provider.isOAuth);
};

/**
 * Get all credential-based providers (non-OAuth)
 * @returns {Array} List of credential-based providers
 */
export const getCredentialProviders = () => {
  return PAYMENT_PROVIDERS_CONFIG.filter(
    (provider) =>
      provider.connectionType === CONNECTION_TYPES.CREDENTIAL &&
      provider.isActive,
  );
};

/**
 * Get all manual payment providers (COD, Bank Transfer, etc.)
 * @returns {Array} List of manual payment providers
 */
export const getManualProviders = () => {
  return PAYMENT_PROVIDERS_CONFIG.filter(
    (provider) =>
      provider.connectionType === CONNECTION_TYPES.MANUAL && provider.isActive,
  );
};

/**
 * Check whether a provider should be visible in vendor frontend.
 * OAuth providers remain implemented but are intentionally hidden from UI.
 * @param {Object} provider - Provider configuration
 * @returns {boolean} True when provider is visible in frontend
 */
export const isFrontendVisibleProvider = (provider) => {
  if (!provider || provider.isActive === false) return false;

  const connectionType =
    provider.connectionType ||
    (provider.isOAuth ? CONNECTION_TYPES.OAUTH : CONNECTION_TYPES.CREDENTIAL);

  if (SHOW_OAUTH_IN_VENDOR_UI) {
    return true;
  }

  return connectionType !== CONNECTION_TYPES.OAUTH;
};

/**
 * Get all providers that should be visible in vendor frontend.
 * @returns {Array} List of non-OAuth active providers
 */
export const getFrontendVisibleProviders = () => {
  return PAYMENT_PROVIDERS_CONFIG.filter((provider) =>
    isFrontendVisibleProvider(provider),
  );
};

/**
 * Get providers by region
 * @param {string} region - Region code from PAYMENT_REGIONS
 * @returns {Array} List of providers for the region
 */
export const getProvidersByRegion = (region) => {
  if (!region) return [];
  return PAYMENT_PROVIDERS_CONFIG.filter(
    (provider) => provider.region === region && provider.isActive,
  );
};

/**
 * Get frontend-visible providers by region.
 * @param {string} region - Region code from PAYMENT_REGIONS
 * @returns {Array} List of non-OAuth providers for the region
 */
export const getFrontendVisibleProvidersByRegion = (region) => {
  return getProvidersByRegion(region).filter((provider) =>
    isFrontendVisibleProvider(provider),
  );
};

/**
 * Get all unique regions with active providers
 * @returns {Array} List of region objects with counts
 */
export const getActiveRegions = () => {
  const regionMap = new Map();

  PAYMENT_PROVIDERS_CONFIG.filter((p) => p.isActive).forEach((provider) => {
    const region = provider.region || PAYMENT_REGIONS.GLOBAL;
    if (!regionMap.has(region)) {
      regionMap.set(region, { region, count: 0, providers: [] });
    }
    const data = regionMap.get(region);
    data.count++;
    data.providers.push(provider.id);
  });

  return Array.from(regionMap.values()).sort((a, b) => b.count - a.count);
};

/**
 * Get credential fields for a provider
 * @param {string} providerId - Provider ID
 * @returns {Object|null} Credential field configuration or null
 */
export const getProviderCredentialFields = (providerId) => {
  return PROVIDER_CREDENTIAL_FIELDS[providerId] || null;
};

/**
 * Check if provider requires credentials (not OAuth)
 * @param {string} providerId - Provider ID
 * @returns {boolean} True if provider requires manual credential entry
 */
export const isCredentialProvider = (providerId) => {
  const provider = getProviderConfig(providerId);
  return provider?.connectionType === CONNECTION_TYPES.CREDENTIAL;
};

/**
 * Check if provider is a manual payment method
 * @param {string} providerId - Provider ID
 * @returns {boolean} True if provider is manual (COD, Bank Transfer, etc.)
 */
export const isManualProvider = (providerId) => {
  const provider = getProviderConfig(providerId);
  return provider?.connectionType === CONNECTION_TYPES.MANUAL;
};

/**
 * Validate provider credentials
 * @param {string} providerId - Provider ID
 * @param {Object} credentials - Credentials object
 * @returns {Object} Validation result { valid: boolean, errors: string[] }
 */
export const validateProviderCredentials = (providerId, credentials = {}) => {
  const credentialConfig = PROVIDER_CREDENTIAL_FIELDS[providerId];
  const errors = [];

  if (!credentialConfig) {
    return { valid: true, errors: [] }; // No credential validation needed
  }

  credentialConfig.fields.forEach((field) => {
    if (field.required && !credentials[field.key]?.trim()) {
      errors.push(`${field.label} is required`);
    }
  });

  return { valid: errors.length === 0, errors };
};

/**
 * Get providers grouped by connection type
 * @returns {Object} Grouped providers { oauth: [], credential: [], manual: [] }
 */
export const getProvidersGroupedByConnectionType = () => {
  return {
    oauth: PAYMENT_PROVIDERS_CONFIG.filter(
      (p) => p.connectionType === CONNECTION_TYPES.OAUTH && p.isActive,
    ),
    credential: PAYMENT_PROVIDERS_CONFIG.filter(
      (p) => p.connectionType === CONNECTION_TYPES.CREDENTIAL && p.isActive,
    ),
    manual: PAYMENT_PROVIDERS_CONFIG.filter(
      (p) => p.connectionType === CONNECTION_TYPES.MANUAL && p.isActive,
    ),
  };
};

/**
 * Get region display name
 * @param {string} region - Region code
 * @returns {string} Human-readable region name
 */
export const getRegionDisplayName = (region) => {
  const regionNames = {
    [PAYMENT_REGIONS.GLOBAL]: "Global",
    [PAYMENT_REGIONS.INDIA]: "India",
    [PAYMENT_REGIONS.AFRICA]: "Africa",
    [PAYMENT_REGIONS.MIDDLE_EAST]: "Middle East",
    [PAYMENT_REGIONS.SOUTHEAST_ASIA]: "Southeast Asia",
    [PAYMENT_REGIONS.EUROPE]: "Europe",
    [PAYMENT_REGIONS.NEPAL]: "Nepal",
    [PAYMENT_REGIONS.BANGLADESH]: "Bangladesh",
    [PAYMENT_REGIONS.TURKEY]: "Turkey",
    [PAYMENT_REGIONS.LATIN_AMERICA]: "Latin America",
  };
  return regionNames[region] || region;
};

/**
 * Get sorted providers (default first, then active, alphabetically)
 * @returns {Array} Sorted list of providers
 */
export const getSortedProviders = () => {
  return [...PAYMENT_PROVIDERS_CONFIG].sort((a, b) => {
    // Default provider first
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;

    // Active providers next
    if (a.isActive && !b.isActive) return -1;
    if (!a.isActive && b.isActive) return 1;

    // Alphabetical order
    return a.name.localeCompare(b.name);
  });
};

/**
 * Check if provider is OAuth
 * @param {string} providerId - Provider ID
 * @returns {boolean} True if provider uses OAuth
 */
export const isOAuthProvider = (providerId) => {
  const provider = getProviderConfig(providerId);
  return provider?.isOAuth || false;
};

/**
 * Check if provider is the default provider
 * @param {string} providerId - Provider ID
 * @returns {boolean} True if provider is default
 */
export const isDefaultProvider = (providerId) => {
  const provider = getProviderConfig(providerId);
  return provider?.isDefault || false;
};

/**
 * Validate payment provider
 * @param {string} provider - Payment provider to validate
 * @returns {boolean} True if valid provider
 */
export const isValidPaymentProvider = (provider) => {
  if (!provider || typeof provider !== "string") return false;
  return Object.values(PAYMENT_PROVIDERS).includes(provider.toLowerCase());
};

/**
 * Validate payment event type
 * @param {string} eventType - Event type to validate
 * @returns {boolean} True if valid event type
 */
export const isValidEventType = (eventType) => {
  if (!eventType || typeof eventType !== "string") return false;
  return Object.values(PAYMENT_EVENT_TYPES).includes(eventType.toLowerCase());
};

/**
 * Validate payment status
 * @param {string} status - Status to validate
 * @returns {boolean} True if valid status
 */
export const isValidPaymentStatus = (status) => {
  if (!status || typeof status !== "string") return false;
  return Object.values(PAYMENT_STATUS_TYPES).includes(status.toLowerCase());
};

/**
 * Validate currency code
 * @param {string} currency - Currency code to validate
 * @returns {boolean} True if supported currency
 */
export const isValidCurrency = (currency) => {
  if (!currency || typeof currency !== "string") return false;
  return Object.keys(SUPPORTED_CURRENCIES).includes(currency.toUpperCase());
};

/**
 * Format currency amount
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @returns {string} Formatted amount with currency symbol
 */
export const formatCurrencyAmount = (amount, currency = "INR") => {
  if (!amount || isNaN(amount)) return "0.00";

  const currencyInfo = SUPPORTED_CURRENCIES[currency.toUpperCase()];
  if (!currencyInfo) return `${amount} ${currency}`;

  const formattedAmount = parseFloat(amount).toFixed(2);
  return `${currencyInfo.symbol}${formattedAmount}`;
};

/**
 * Calculate FX markup amount
 * @param {number} baseAmount - Base amount
 * @param {number} markupPercent - Markup percentage
 * @returns {number} Markup amount
 */
export const calculateFxMarkup = (baseAmount, markupPercent) => {
  if (
    !baseAmount ||
    !markupPercent ||
    isNaN(baseAmount) ||
    isNaN(markupPercent)
  ) {
    return 0;
  }
  return (parseFloat(baseAmount) * parseFloat(markupPercent)) / 100;
};

/**
 * Generate payment reference ID
 * @param {string} prefix - Prefix for the reference ID
 * @returns {string} Unique payment reference ID
 */
export const generatePaymentReference = (prefix = "PAY") => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
};

/**
 * Validate webhook signature (generic implementation)
 * @param {string} payload - Webhook payload
 * @param {string} signature - Received signature
 * @param {string} secret - Webhook secret
 * @param {string} algorithm - Hash algorithm (default: sha256)
 * @returns {boolean} True if signature is valid
 */
export const validateWebhookSignature = (
  payload,
  signature,
  secret,
  algorithm = "sha256",
) => {
  try {
    if (!payload || !signature || !secret) return false;

    // This is a basic implementation - each provider has their own format
    // In real implementation, you'd use crypto module for hash verification
    const crypto = require("crypto");
    const expectedSignature = crypto
      .createHmac(algorithm, secret)
      .update(payload)
      .digest("hex");

    return signature === expectedSignature;
  } catch (error) {
    console.error("Webhook signature validation error:", error);
    return false;
  }
};

/**
 * Mask sensitive payment data
 * @param {string} data - Sensitive data to mask
 * @param {number} visibleChars - Number of characters to keep visible
 * @returns {string} Masked data
 */
export const maskSensitiveData = (data, visibleChars = 4) => {
  if (!data || typeof data !== "string") return "";

  if (data.length <= visibleChars) {
    return "*".repeat(data.length);
  }

  const masked = "*".repeat(data.length - visibleChars);
  const visible = data.slice(-visibleChars);
  return masked + visible;
};

/**
 * Parse payment provider from webhook URL
 * @param {string} webhookUrl - Webhook URL
 * @returns {string|null} Payment provider or null
 */
export const parseProviderFromWebhook = (webhookUrl) => {
  if (!webhookUrl) return null;

  const url = webhookUrl.toLowerCase();

  if (url.includes("razorpay")) return PAYMENT_PROVIDERS.RAZORPAY;
  if (url.includes("paypal")) return PAYMENT_PROVIDERS.PAYPAL;
  if (url.includes("stripe")) return PAYMENT_PROVIDERS.STRIPE;
  if (url.includes("payu")) return PAYMENT_PROVIDERS.PAYU;
  if (url.includes("cashfree")) return PAYMENT_PROVIDERS.CASHFREE;
  if (url.includes("phonepe")) return PAYMENT_PROVIDERS.PHONEPE;
  if (url.includes("paytm")) return PAYMENT_PROVIDERS.PAYTM;
  if (url.includes("sheconomypay")) return PAYMENT_PROVIDERS.SHECONOMYPAY;

  return null;
};

/**
 * Get payment provider display info
 * @param {string} provider - Payment provider code
 * @returns {Object} Provider display information
 */
export const getProviderDisplayInfo = (provider) => {
  const providerConfig = getProviderConfig(provider);

  if (providerConfig) {
    return {
      name: providerConfig.name,
      logo: providerConfig.logo,
      color: providerConfig.color,
      website: providerConfig.website,
      description: providerConfig.description,
      bgColor: providerConfig.bgColor,
      textColor: providerConfig.textColor,
      buttonColor: providerConfig.buttonColor,
      features: providerConfig.features,
      processingTime: providerConfig.processingTime,
      fees: providerConfig.fees,
      isOAuth: providerConfig.isOAuth,
      isActive: providerConfig.isActive,
      isDefault: providerConfig.isDefault,
      specialBenefits: providerConfig.specialBenefits,
      pricing: providerConfig.pricing,
      dashboardUrl: providerConfig.dashboardUrl,
    };
  }

  return {
    name: provider?.toUpperCase() || "Unknown",
    logo: "/images/providers/default.png",
    color: "#666666",
    website: "#",
    description: "Unknown payment provider",
    bgColor: "bg-gray-100",
    textColor: "text-gray-600",
    buttonColor: "bg-gray-600 hover:bg-gray-700",
    features: [],
    processingTime: "Unknown",
    fees: "Unknown",
    isOAuth: false,
    isActive: false,
    isDefault: false,
  };
};

/**
 * Calculate settlement date based on schedule
 * @param {string} schedule - Settlement schedule (daily, weekly, monthly)
 * @param {Date} baseDate - Base date for calculation (default: now)
 * @returns {Date} Next settlement date
 */
export const calculateNextSettlementDate = (
  schedule,
  baseDate = new Date(),
) => {
  const date = new Date(baseDate);

  switch (schedule) {
    case SETTLEMENT_SCHEDULES.DAILY:
      date.setDate(date.getDate() + 1);
      break;
    case SETTLEMENT_SCHEDULES.WEEKLY:
      // Set to next Monday
      const daysUntilMonday = (1 + 7 - date.getDay()) % 7 || 7;
      date.setDate(date.getDate() + daysUntilMonday);
      break;
    case SETTLEMENT_SCHEDULES.MONTHLY:
      // Set to 1st of next month
      date.setMonth(date.getMonth() + 1, 1);
      break;
    default:
      date.setDate(date.getDate() + 1); // Default to daily
  }

  // Set time to midnight
  date.setHours(0, 0, 0, 0);
  return date;
};

/**
 * Validate merchant ID format (basic validation)
 * @param {string} merchantId - Merchant ID to validate
 * @param {string} provider - Payment provider
 * @returns {boolean} True if format appears valid
 */
export const isValidMerchantId = (merchantId, provider) => {
  if (!merchantId || typeof merchantId !== "string") return false;

  // Basic length validation
  if (merchantId.length < 3 || merchantId.length > 50) return false;

  // Provider-specific validation (basic patterns)
  switch (provider) {
    case PAYMENT_PROVIDERS.RAZORPAY:
      return (
        merchantId.startsWith("acc_") || merchantId.match(/^[A-Za-z0-9]{14}$/)
      );
    case PAYMENT_PROVIDERS.STRIPE:
      return merchantId.startsWith("acct_");
    case PAYMENT_PROVIDERS.PAYPAL:
      return merchantId.includes("@") || merchantId.length >= 13;
    case PAYMENT_PROVIDERS.SHECONOMYPAY:
      // SheconomyPay merchant IDs are typically email-based
      return merchantId.includes("@") || merchantId.startsWith("SHM_");
    default:
      return merchantId.length >= 3; // Generic validation
  }
};

/**
 * Convert amount between currencies (placeholder for real FX service)
 * @param {number} amount - Amount to convert
 * @param {string} fromCurrency - Source currency
 * @param {string} toCurrency - Target currency
 * @param {number} exchangeRate - Exchange rate (if known)
 * @returns {number} Converted amount
 */
export const convertCurrency = (
  amount,
  fromCurrency,
  toCurrency,
  exchangeRate = null,
) => {
  if (!amount || fromCurrency === toCurrency) return amount;

  // This is a placeholder - in real implementation, you'd call a currency API
  if (exchangeRate) {
    return amount * exchangeRate;
  }

  // Simplified conversion (not for production use)
  const rates = {
    USD_INR: 83.0,
    EUR_INR: 90.0,
    GBP_INR: 105.0,
    INR_USD: 0.012,
    INR_EUR: 0.011,
    INR_GBP: 0.0095,
  };

  const rateKey = `${fromCurrency}_${toCurrency}`;
  const rate = rates[rateKey] || 1;

  return amount * rate;
};

/**
 * Export all providers as array for easy iteration
 */
export const ALL_PROVIDERS = PAYMENT_PROVIDERS_CONFIG;

export default {
  // Constants
  PAYMENT_PROVIDERS,
  PAYMENT_PROVIDERS_CONFIG,
  PAYMENT_EVENT_TYPES,
  PAYMENT_STATUS_TYPES,
  PAYMENT_ACCOUNT_STATUS,
  SUPPORTED_CURRENCIES,
  SETTLEMENT_SCHEDULES,
  CONNECTION_TYPES,
  SHOW_OAUTH_IN_VENDOR_UI,
  PAYMENT_REGIONS,
  PROVIDER_CREDENTIAL_FIELDS,
  ALL_PROVIDERS,

  // Provider getters
  getProviderConfig,
  getDefaultProvider,
  getActiveProviders,
  getOAuthProviders,
  getCredentialProviders,
  getManualProviders,
  isFrontendVisibleProvider,
  getFrontendVisibleProviders,
  getFrontendVisibleProvidersByRegion,
  getProvidersByRegion,
  getActiveRegions,
  getSortedProviders,
  getProviderCredentialFields,
  getProvidersGroupedByConnectionType,
  getRegionDisplayName,

  // Provider type checks
  isOAuthProvider,
  isCredentialProvider,
  isManualProvider,
  isDefaultProvider,

  // Validators
  isValidPaymentProvider,
  isValidEventType,
  isValidPaymentStatus,
  isValidCurrency,
  isValidMerchantId,
  validateProviderCredentials,
  validateWebhookSignature,

  // Formatters & utilities
  formatCurrencyAmount,
  calculateFxMarkup,
  generatePaymentReference,
  maskSensitiveData,
  parseProviderFromWebhook,
  getProviderDisplayInfo,
  calculateNextSettlementDate,
  convertCurrency,
};
