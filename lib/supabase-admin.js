import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Provide a safe disabled client to avoid crashing imports when env vars are missing
function createDisabledClient(reason = "Supabase admin not configured") {
  const chain = {
    select: async () => {
      throw new Error(reason);
    },
    insert: async () => {
      throw new Error(reason);
    },
    update: async () => {
      throw new Error(reason);
    },
    delete: async () => {
      throw new Error(reason);
    },
    eq: () => chain,
    single: async () => {
      throw new Error(reason);
    },
    limit: () => chain,
  };
  return {
    from: () => chain,
    __disabled: true,
    __disabledReason: reason,
  };
}

// Create client based on configuration
const isConfigured = !!(supabaseUrl && supabaseServiceKey);
const client = isConfigured
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : createDisabledClient("Missing environment variables");

// Add metadata for debugging
if (isConfigured) {
  client.__isAdminClient = true;
  client.__supabaseUrl = supabaseUrl;
} else {
  client.__disabled = true;
  client.__disabledReason = "Missing environment variables";
}

// AUTO-LOG: This runs immediately when module is imported (API is hit)
console.log("🔄 Supabase Admin Client Status:");
console.log("----------------------------------------");
console.log("✅ Status:", isConfigured ? "CONFIGURED" : "NOT CONFIGURED");
console.log("🔗 URL Present:", !!supabaseUrl);
console.log("🗝️  Service Key Present:", !!supabaseServiceKey);
console.log("📅 Timestamp:", new Date().toISOString());
console.log("----------------------------------------");

// Suppress additional logs unless debugging is enabled
if (process.env.DEBUG_SUPABASE === "true") {
  console.log("🔍 Debug Details:", {
    urlLength: supabaseUrl?.length,
    serviceKeyLength: supabaseServiceKey?.length,
    urlPrefix: supabaseUrl?.substring(0, 20) + "...",
    serviceKeyPrefix: supabaseServiceKey?.substring(0, 10) + "...",
  });
}

export const supabaseAdmin = client;

/**
 * Quick status check function you can call from APIs
 */
export function getSupabaseAdminStatus() {
  return {
    configured: isConfigured,
    hasUrl: !!supabaseUrl,
    hasServiceKey: !!supabaseServiceKey,
    timestamp: new Date().toISOString(),
  };
}
