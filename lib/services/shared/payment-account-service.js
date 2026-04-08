/**
 * Payment Account Service
 * Handles payment gateway account management for vendor shops
 * Location: /lib/services/shared/payment-account-service.js
 */

import { supabase } from "@/lib/supabase";

export const paymentAccountService = {
  /**
   * Connect a payment account for a shop
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider (razorpay, paypal, etc.)
   * @param {string} merchantId - Merchant ID from payment provider
   * @param {Object} tokens - Access and refresh tokens
   * @returns {Object} Result with success/error status
   */
  async connectPaymentAccount(shopId, provider, merchantId, tokens = {}) {
    try {
      if (!shopId || !provider || !merchantId) {
        throw new Error("Shop ID, provider, and merchant ID are required");
      }

      const accountData = {
        shop_id: shopId,
        provider: provider.toLowerCase(),
        merchant_id: merchantId,
        access_token: tokens.accessToken || null,
        refresh_token: tokens.refreshToken || null,
        token_expiry: tokens.expiresAt || null,
        status: "connected",
        connected_at: new Date().toISOString(),
        metadata: tokens.metadata || {},
      };

      const { data, error } = await supabase
        .from("shop_payment_accounts")
        .upsert(accountData, {
          onConflict: "shop_id,provider",
          ignoreDuplicates: false,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error(
        "PaymentAccountService.connectPaymentAccount error:",
        error,
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Disconnect a payment account for a shop
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider to disconnect (optional, disconnects all if not provided)
   * @returns {Object} Result with success/error status
   */
  async disconnectPaymentAccount(shopId, provider = null) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      let query = supabase
        .from("shop_payment_accounts")
        .update({
          status: "disconnected",
          access_token: null,
          refresh_token: null,
          token_expiry: null,
        })
        .eq("shop_id", shopId);

      if (provider) {
        query = query.eq("provider", provider.toLowerCase());
      }

      const { data, error } = await query.select();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error(
        "PaymentAccountService.disconnectPaymentAccount error:",
        error,
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Get payment account details for a shop
   * @param {string} shopId - Shop ID
   * @param {string} provider - Specific provider (optional)
   * @returns {Object} Result with payment account data
   */
  async getPaymentAccount(shopId, provider = null) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      let query = supabase
        .from("shop_payment_accounts")
        .select(
          `
          id,
          shop_id,
          provider,
          merchant_id,
          status,
          connected_at,
          last_sync_at,
          token_expiry,
          metadata,
          created_at,
          updated_at
        `,
        )
        .eq("shop_id", shopId);

      if (provider) {
        query = query.eq("provider", provider.toLowerCase());
        const { data, error } = await query.single();

        if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows found

        return {
          success: true,
          data: data || null,
          error: null,
        };
      } else {
        const { data, error } = await query.order("created_at", {
          ascending: false,
        });

        if (error) throw error;

        return {
          success: true,
          data: data || [],
          error: null,
        };
      }
    } catch (error) {
      console.error("PaymentAccountService.getPaymentAccount error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Get all connected payment providers for a shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with list of connected providers
   */
  async getConnectedProviders(shopId) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const { data, error } = await supabase
        .from("shop_payment_accounts")
        .select("provider, status, connected_at")
        .eq("shop_id", shopId)
        .eq("status", "connected");

      if (error) throw error;

      const providers = data.map((account) => ({
        provider: account.provider,
        connectedAt: account.connected_at,
      }));

      return {
        success: true,
        data: providers,
        error: null,
      };
    } catch (error) {
      console.error(
        "PaymentAccountService.getConnectedProviders error:",
        error,
      );
      return {
        success: false,
        data: [],
        error: error.message,
      };
    }
  },

  /**
   * Update payment account tokens (for token refresh)
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @param {Object} tokens - New token data
   * @returns {Object} Result with success/error status
   */
  async updateAccountTokens(shopId, provider, tokens) {
    try {
      if (!shopId || !provider || !tokens.accessToken) {
        throw new Error("Shop ID, provider, and access token are required");
      }

      const updateData = {
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken || null,
        token_expiry: tokens.expiresAt || null,
        last_sync_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("shop_payment_accounts")
        .update(updateData)
        .eq("shop_id", shopId)
        .eq("provider", provider.toLowerCase())
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("PaymentAccountService.updateAccountTokens error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Check if a shop has any connected payment accounts
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with boolean indicating if payment is configured
   */
  async hasPaymentSetup(shopId) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const { data, error } = await supabase.rpc("get_shop_payment_status", {
        shop_uuid: shopId,
      });

      if (error) throw error;

      const status = data[0] || {
        has_payment_account: false,
        active_providers: [],
        payment_settings_configured: false,
      };

      return {
        success: true,
        data: {
          hasPaymentAccount: status.has_payment_account,
          activeProviders: status.active_providers,
          settingsConfigured: status.payment_settings_configured,
          isFullySetup:
            status.has_payment_account && status.payment_settings_configured,
        },
        error: null,
      };
    } catch (error) {
      console.error("PaymentAccountService.hasPaymentSetup error:", error);
      return {
        success: false,
        data: {
          hasPaymentAccount: false,
          activeProviders: [],
          settingsConfigured: false,
          isFullySetup: false,
        },
        error: error.message,
      };
    }
  },

  /**
   * Save payment credentials for credential-based providers (API keys, etc.)
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @param {Object} credentials - Provider API credentials
   * @param {string} mode - Environment mode ('sandbox' or 'live')
   * @returns {Object} Result with success/error status
   */
  async savePaymentCredentials(
    shopId,
    provider,
    credentials,
    mode = "sandbox",
  ) {
    try {
      if (!shopId || !provider || !credentials) {
        throw new Error("Shop ID, provider, and credentials are required");
      }

      // Encrypt/encode credentials before storing
      const encodedCredentials = JSON.stringify(credentials);

      const accountData = {
        shop_id: shopId,
        provider: provider.toLowerCase(),
        merchant_id:
          credentials.merchantId ||
          credentials.apiKey ||
          `${provider}_${Date.now()}`,
        access_token: null, // Not used for credential-based
        refresh_token: null,
        token_expiry: null,
        status: "connected",
        connected_at: new Date().toISOString(),
        metadata: {
          connection_type: "credential",
          mode: mode,
          credentials: encodedCredentials,
          configured_at: new Date().toISOString(),
        },
      };

      const { data, error } = await supabase
        .from("shop_payment_accounts")
        .upsert(accountData, {
          onConflict: "shop_id,provider",
          ignoreDuplicates: false,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: {
          id: data.id,
          provider: data.provider,
          status: data.status,
          mode: mode,
          connectedAt: data.connected_at,
        },
        error: null,
      };
    } catch (error) {
      console.error(
        "PaymentAccountService.savePaymentCredentials error:",
        error,
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Get payment credentials for a provider (for processing payments)
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @returns {Object} Result with decrypted credentials
   */
  async getPaymentCredentials(shopId, provider) {
    try {
      if (!shopId || !provider) {
        throw new Error("Shop ID and provider are required");
      }

      const { data, error } = await supabase
        .from("shop_payment_accounts")
        .select("id, provider, status, metadata, connected_at")
        .eq("shop_id", shopId)
        .eq("provider", provider.toLowerCase())
        .eq("status", "connected")
        .single();

      if (error && error.code !== "PGRST116") throw error;

      if (!data) {
        return {
          success: false,
          data: null,
          error: "Payment credentials not found",
        };
      }

      // Decode credentials from metadata
      let credentials = null;
      let mode = "sandbox";

      if (data.metadata?.credentials) {
        try {
          credentials = JSON.parse(data.metadata.credentials);
          mode = data.metadata.mode || "sandbox";
        } catch (e) {
          console.error("Failed to parse payment credentials:", e);
        }
      }

      return {
        success: true,
        data: {
          provider: data.provider,
          credentials: credentials,
          mode: mode,
          status: data.status,
          connectedAt: data.connected_at,
        },
        error: null,
      };
    } catch (error) {
      console.error(
        "PaymentAccountService.getPaymentCredentials error:",
        error,
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },
};

export default paymentAccountService;
