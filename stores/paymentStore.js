/**
 * Payment Store
 * Zustand store for vendor payment management
 * Location: /stores/paymentStore.js
 */

import { create } from "zustand";
import {
  paymentAccountService,
  paymentSettingsService,
  paymentLogService,
} from "@/lib/services/shared";

const usePaymentStore = create((set, get) => ({
  // State
  isLoading: false,
  isConnectingAccount: false,
  isUpdatingSettings: false,
  isLoadingLogs: false,
  isLoadingAnalytics: false,
  error: null,

  // Payment account data
  paymentAccounts: [],
  connectedProviders: [],

  // Payment settings data
  paymentSettings: null,

  // Payment logs and analytics
  paymentLogs: [],
  paymentAnalytics: null,
  logFilters: {
    eventType: null,
    status: null,
    provider: null,
    dateFrom: null,
    dateTo: null,
    limit: 50,
    offset: 0,
  },

  // Setup status
  paymentSetupStatus: {
    hasPaymentAccount: false,
    activeProviders: [],
    settingsConfigured: false,
    isFullySetup: false,
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },

  /**
   * Set error state
   * @param {string} error - Error message
   */
  setError: (error) => {
    set({ error });
  },

  /**
   * Connect a payment account
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @param {string} merchantId - Merchant ID
   * @param {Object} tokens - OAuth tokens
   */
  connectPaymentAccount: async (shopId, provider, merchantId, tokens = {}) => {
    set({ isConnectingAccount: true, error: null });

    try {
      const result = await paymentAccountService.connectPaymentAccount(
        shopId,
        provider,
        merchantId,
        tokens,
      );

      if (result.success) {
        // Refresh accounts and setup status
        await get().loadPaymentAccounts(shopId);
        await get().checkPaymentSetupStatus(shopId);

        set({ isConnectingAccount: false });
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isConnectingAccount: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to connect payment account";
      set({ error: errorMessage, isConnectingAccount: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Save payment credentials for credential-based providers
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @param {Object} credentials - Provider credentials (API keys, etc.)
   */
  savePaymentCredentials: async (shopId, provider, credentials = {}) => {
    set({ isConnectingAccount: true, error: null });

    try {
      // Extract mode from credentials
      const mode = credentials.mode || "sandbox";
      const credentialsWithoutMode = { ...credentials };
      delete credentialsWithoutMode.mode;

      // Use the payment account service
      const result = await paymentAccountService.savePaymentCredentials(
        shopId,
        provider,
        credentialsWithoutMode,
        mode,
      );

      if (result.success) {
        // Refresh accounts and setup status
        await get().loadPaymentAccounts(shopId);
        await get().checkPaymentSetupStatus(shopId);

        set({ isConnectingAccount: false });
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isConnectingAccount: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to save payment credentials";
      set({ error: errorMessage, isConnectingAccount: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Disconnect a payment account
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider (optional)
   */
  disconnectPaymentAccount: async (shopId, provider = null) => {
    set({ isLoading: true, error: null });

    try {
      const result = await paymentAccountService.disconnectPaymentAccount(
        shopId,
        provider,
      );

      if (result.success) {
        // Refresh accounts and setup status
        await get().loadPaymentAccounts(shopId);
        await get().checkPaymentSetupStatus(shopId);

        set({ isLoading: false });
        return { success: true };
      } else {
        set({ error: result.error, isLoading: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to disconnect payment account";
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Load payment accounts for a shop
   * @param {string} shopId - Shop ID
   */
  loadPaymentAccounts: async (shopId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await paymentAccountService.getPaymentAccount(shopId);

      if (result.success) {
        const accounts = Array.isArray(result.data) ? result.data : [];

        // Get connected providers
        const providersResult =
          await paymentAccountService.getConnectedProviders(shopId);
        const connectedProviders = providersResult.success
          ? providersResult.data
          : [];

        set({
          paymentAccounts: accounts,
          connectedProviders,
          isLoading: false,
        });
        return { success: true, data: accounts };
      } else {
        set({ error: result.error, isLoading: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to load payment accounts";
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Load payment settings for a shop
   * @param {string} shopId - Shop ID
   */
  loadPaymentSettings: async (shopId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await paymentSettingsService.getPaymentSettings(shopId);

      if (result.success) {
        set({
          paymentSettings: result.data,
          isLoading: false,
        });
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isLoading: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to load payment settings";
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Update payment settings
   * @param {string} shopId - Shop ID
   * @param {Object} settings - Settings to update
   */
  updatePaymentSettings: async (shopId, settings) => {
    set({ isUpdatingSettings: true, error: null });

    try {
      const result = await paymentSettingsService.updatePaymentSettings(
        shopId,
        settings,
      );

      if (result.success) {
        set({
          paymentSettings: result.data,
          isUpdatingSettings: false,
        });

        // Refresh setup status
        await get().checkPaymentSetupStatus(shopId);

        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isUpdatingSettings: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to update payment settings";
      set({ error: errorMessage, isUpdatingSettings: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Check payment setup status
   * @param {string} shopId - Shop ID
   */
  checkPaymentSetupStatus: async (shopId) => {
    try {
      const result = await paymentAccountService.hasPaymentSetup(shopId);

      if (result.success) {
        set({ paymentSetupStatus: result.data });
        return { success: true, data: result.data };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      return { success: false, error: "Failed to check payment setup status" };
    }
  },

  /**
   * Load payment logs for a shop
   * @param {string} shopId - Shop ID
   */
  loadPaymentLogs: async (shopId) => {
    set({ isLoadingLogs: true, error: null });

    try {
      const filters = get().logFilters;
      const result = await paymentLogService.getLogsByShop(shopId, filters);

      if (result.success) {
        set({
          paymentLogs: result.data.logs,
          isLoadingLogs: false,
        });
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isLoadingLogs: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to load payment logs";
      set({ error: errorMessage, isLoadingLogs: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Update log filters
   * @param {Object} newFilters - New filter values
   */
  updateLogFilters: (newFilters) => {
    set((state) => ({
      logFilters: { ...state.logFilters, ...newFilters },
    }));
  },

  /**
   * Clear log filters
   */
  clearLogFilters: () => {
    set({
      logFilters: {
        eventType: null,
        status: null,
        provider: null,
        dateFrom: null,
        dateTo: null,
        limit: 50,
        offset: 0,
      },
    });
  },

  /**
   * Load payment analytics
   * @param {string} shopId - Shop ID
   * @param {Object} timeRange - Time range for analytics
   */
  loadPaymentAnalytics: async (shopId, timeRange = {}) => {
    set({ isLoadingAnalytics: true, error: null });

    try {
      const result = await paymentLogService.getPaymentAnalytics(
        shopId,
        timeRange,
      );

      if (result.success) {
        set({
          paymentAnalytics: result.data,
          isLoadingAnalytics: false,
        });
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isLoadingAnalytics: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to load payment analytics";
      set({ error: errorMessage, isLoadingAnalytics: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Log a payment event
   * @param {string} orderPaymentId - Order payment ID
   * @param {string} eventType - Event type
   * @param {string} status - Event status
   * @param {Object} payload - Event payload
   * @param {Object} options - Additional options
   */
  logPaymentEvent: async (
    orderPaymentId,
    eventType,
    status,
    payload = {},
    options = {},
  ) => {
    try {
      const result = await paymentLogService.logPaymentEvent(
        orderPaymentId,
        eventType,
        status,
        payload,
        options,
      );

      // Refresh logs if a shop ID is available
      if (options.shopId) {
        await get().loadPaymentLogs(options.shopId);
      }

      return result;
    } catch (error) {
      return { success: false, error: "Failed to log payment event" };
    }
  },

  /**
   * Toggle live mode
   * @param {string} shopId - Shop ID
   * @param {boolean} isLiveMode - Whether to enable live mode
   */
  toggleLiveMode: async (shopId, isLiveMode) => {
    set({ isUpdatingSettings: true, error: null });

    try {
      const result = await paymentSettingsService.toggleLiveMode(
        shopId,
        isLiveMode,
      );

      if (result.success) {
        set((state) => ({
          paymentSettings: {
            ...state.paymentSettings,
            is_live_mode: isLiveMode,
          },
          isUpdatingSettings: false,
        }));
        return { success: true, data: result.data };
      } else {
        set({ error: result.error, isUpdatingSettings: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      const errorMessage = "Failed to toggle live mode";
      set({ error: errorMessage, isUpdatingSettings: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Initialize payment setup for a new shop
   * @param {string} shopId - Shop ID
   */
  initializePaymentSetup: async (shopId) => {
    set({ isLoading: true, error: null });

    try {
      // Initialize default settings
      const settingsResult =
        await paymentSettingsService.initializeDefaultSettings(shopId);

      if (settingsResult.success) {
        // Load initial data
        await Promise.all([
          get().loadPaymentAccounts(shopId),
          get().loadPaymentSettings(shopId),
          get().checkPaymentSetupStatus(shopId),
        ]);

        set({ isLoading: false });
        return { success: true };
      } else {
        set({ error: settingsResult.error, isLoading: false });
        return { success: false, error: settingsResult.error };
      }
    } catch (error) {
      const errorMessage = "Failed to initialize payment setup";
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Reset store state
   */
  resetStore: () => {
    set({
      isLoading: false,
      isConnectingAccount: false,
      isUpdatingSettings: false,
      isLoadingLogs: false,
      isLoadingAnalytics: false,
      error: null,
      paymentAccounts: [],
      connectedProviders: [],
      paymentSettings: null,
      paymentLogs: [],
      paymentAnalytics: null,
      logFilters: {
        eventType: null,
        status: null,
        provider: null,
        dateFrom: null,
        dateTo: null,
        limit: 50,
        offset: 0,
      },
      paymentSetupStatus: {
        hasPaymentAccount: false,
        activeProviders: [],
        settingsConfigured: false,
        isFullySetup: false,
      },
    });
  },
}));

export default usePaymentStore;
