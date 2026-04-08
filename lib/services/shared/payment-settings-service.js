/**
 * Payment Settings Service
 * Handles vendor payment configuration and preferences
 * Location: /lib/services/shared/payment-settings-service.js
 */

import { supabase } from "@/lib/supabase";

export const paymentSettingsService = {
  /**
   * Get payment settings for a shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with payment settings data
   */
  async getPaymentSettings(shopId) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const { data, error } = await supabase
        .from("vendor_payment_settings")
        .select("*")
        .eq("shop_id", shopId)
        .single();

      if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows found

      // Return default settings if none exist
      const defaultSettings = {
        shop_id: shopId,
        accepts_international: false,
        settlement_currency: "INR",
        fx_markup_percent: 0.0,
        auto_settlement: true,
        settlement_schedule: "daily",
        minimum_settlement_amount: 100.0,
        webhook_url: null,
        webhook_secret: null,
        is_live_mode: false,
      };

      return {
        success: true,
        data: data || defaultSettings,
        error: null,
      };
    } catch (error) {
      console.error("PaymentSettingsService.getPaymentSettings error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Update payment settings for a shop
   * @param {string} shopId - Shop ID
   * @param {Object} settings - Payment settings to update
   * @returns {Object} Result with success/error status
   */
  async updatePaymentSettings(shopId, settings) {
    try {
      if (!shopId || !settings || typeof settings !== "object") {
        throw new Error("Shop ID and settings object are required");
      }

      // Validate settings
      const validatedSettings = this.validatePaymentSettings(settings);
      if (!validatedSettings.success) {
        throw new Error(validatedSettings.error);
      }

      const settingsData = {
        shop_id: shopId,
        ...validatedSettings.data,
      };

      const { data, error } = await supabase
        .from("vendor_payment_settings")
        .upsert(settingsData, {
          onConflict: "shop_id",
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
        "PaymentSettingsService.updatePaymentSettings error:",
        error
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Validate payment settings data
   * @param {Object} settings - Settings to validate
   * @returns {Object} Validation result
   */
  validatePaymentSettings(settings) {
    try {
      const validatedData = {};

      // Validate accepts_international
      if (settings.accepts_international !== undefined) {
        validatedData.accepts_international = Boolean(
          settings.accepts_international
        );
      }

      // Validate settlement_currency
      if (settings.settlement_currency !== undefined) {
        const currency = String(settings.settlement_currency).toUpperCase();
        if (currency.length !== 3) {
          throw new Error(
            "Settlement currency must be a 3-character code (e.g., INR, USD)"
          );
        }
        validatedData.settlement_currency = currency;
      }

      // Validate fx_markup_percent
      if (settings.fx_markup_percent !== undefined) {
        const markup = parseFloat(settings.fx_markup_percent);
        if (isNaN(markup) || markup < 0 || markup > 10) {
          throw new Error("FX markup percent must be between 0 and 10");
        }
        validatedData.fx_markup_percent = markup;
      }

      // Validate auto_settlement
      if (settings.auto_settlement !== undefined) {
        validatedData.auto_settlement = Boolean(settings.auto_settlement);
      }

      // Validate settlement_schedule
      if (settings.settlement_schedule !== undefined) {
        const schedule = String(settings.settlement_schedule).toLowerCase();
        const validSchedules = ["daily", "weekly", "monthly"];
        if (!validSchedules.includes(schedule)) {
          throw new Error(
            "Settlement schedule must be daily, weekly, or monthly"
          );
        }
        validatedData.settlement_schedule = schedule;
      }

      // Validate minimum_settlement_amount
      if (settings.minimum_settlement_amount !== undefined) {
        const amount = parseFloat(settings.minimum_settlement_amount);
        if (isNaN(amount) || amount < 0) {
          throw new Error(
            "Minimum settlement amount must be a positive number"
          );
        }
        validatedData.minimum_settlement_amount = amount;
      }

      // Validate webhook_url
      if (settings.webhook_url !== undefined) {
        if (settings.webhook_url && !this.isValidUrl(settings.webhook_url)) {
          throw new Error("Webhook URL must be a valid HTTPS URL");
        }
        validatedData.webhook_url = settings.webhook_url || null;
      }

      // Validate webhook_secret
      if (settings.webhook_secret !== undefined) {
        validatedData.webhook_secret = settings.webhook_secret || null;
      }

      // Validate is_live_mode
      if (settings.is_live_mode !== undefined) {
        validatedData.is_live_mode = Boolean(settings.is_live_mode);
      }

      return {
        success: true,
        data: validatedData,
        error: null,
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Validate URL format
   * @param {string} url - URL to validate
   * @returns {boolean} True if valid HTTPS URL
   */
  isValidUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === "https:";
    } catch {
      return false;
    }
  },

  /**
   * Get available settlement currencies
   * @returns {Array} List of supported currencies
   */
  getSupportedCurrencies() {
    return [
      { code: "INR", name: "Indian Rupee", symbol: "₹" },
      { code: "USD", name: "US Dollar", symbol: "$" },
      { code: "EUR", name: "Euro", symbol: "€" },
      { code: "GBP", name: "British Pound", symbol: "£" },
      { code: "AUD", name: "Australian Dollar", symbol: "A$" },
      { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
      { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
      { code: "JPY", name: "Japanese Yen", symbol: "¥" },
    ];
  },

  /**
   * Get available settlement schedules
   * @returns {Array} List of settlement schedule options
   */
  getSettlementSchedules() {
    return [
      { value: "daily", label: "Daily", description: "Settle funds every day" },
      {
        value: "weekly",
        label: "Weekly",
        description: "Settle funds weekly on Monday",
      },
      {
        value: "monthly",
        label: "Monthly",
        description: "Settle funds on 1st of every month",
      },
    ];
  },

  /**
   * Initialize default payment settings for a new shop
   * @param {string} shopId - Shop ID
   * @param {Object} customSettings - Optional custom settings to override defaults
   * @returns {Object} Result with created settings
   */
  async initializeDefaultSettings(shopId, customSettings = {}) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const defaultSettings = {
        accepts_international: false,
        settlement_currency: "INR",
        fx_markup_percent: 0.0,
        auto_settlement: true,
        settlement_schedule: "daily",
        minimum_settlement_amount: 100.0,
        is_live_mode: false,
        ...customSettings,
      };

      return await this.updatePaymentSettings(shopId, defaultSettings);
    } catch (error) {
      console.error(
        "PaymentSettingsService.initializeDefaultSettings error:",
        error
      );
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Toggle live mode for payment settings
   * @param {string} shopId - Shop ID
   * @param {boolean} isLiveMode - Whether to enable live mode
   * @returns {Object} Result with success/error status
   */
  async toggleLiveMode(shopId, isLiveMode) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const { data, error } = await supabase
        .from("vendor_payment_settings")
        .update({ is_live_mode: Boolean(isLiveMode) })
        .eq("shop_id", shopId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("PaymentSettingsService.toggleLiveMode error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },
};

export default paymentSettingsService;
