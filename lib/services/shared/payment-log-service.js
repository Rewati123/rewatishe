/**
 * Payment Log Service
 * Handles payment event logging and analytics
 * Location: /lib/services/shared/payment-log-service.js
 */

import { supabase } from "@/lib/supabase";

export const paymentLogService = {
  /**
   * Log a payment event
   * @param {string} orderPaymentId - Order payment ID
   * @param {string} eventType - Type of event (success, failure, refund, etc.)
   * @param {string} status - Status of event (completed, failed, pending)
   * @param {Object} payload - Event payload data
   * @param {Object} options - Additional options (shopId, provider, etc.)
   * @returns {Object} Result with success/error status
   */
  async logPaymentEvent(
    orderPaymentId,
    eventType,
    status,
    payload = {},
    options = {}
  ) {
    try {
      if (!eventType || !status) {
        throw new Error("Event type and status are required");
      }

      const logData = {
        order_payment_id: orderPaymentId || null,
        shop_id: options.shopId || null,
        event_type: eventType.toLowerCase(),
        status: status.toLowerCase(),
        provider: options.provider ? options.provider.toLowerCase() : null,
        transaction_id: options.transactionId || null,
        amount: options.amount || null,
        currency: options.currency || "INR",
        payload: payload || {},
        error_code: options.errorCode || null,
        error_message: options.errorMessage || null,
        logged_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("payment_logs")
        .insert(logData)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.logPaymentEvent error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Get payment logs for a specific shop
   * @param {string} shopId - Shop ID
   * @param {Object} filters - Filter options
   * @returns {Object} Result with payment logs
   */
  async getLogsByShop(shopId, filters = {}) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      let query = supabase
        .from("payment_logs")
        .select("*")
        .eq("shop_id", shopId);

      // Apply filters
      if (filters.eventType) {
        query = query.eq("event_type", filters.eventType.toLowerCase());
      }

      if (filters.status) {
        query = query.eq("status", filters.status.toLowerCase());
      }

      if (filters.provider) {
        query = query.eq("provider", filters.provider.toLowerCase());
      }

      if (filters.dateFrom) {
        query = query.gte("logged_at", filters.dateFrom);
      }

      if (filters.dateTo) {
        query = query.lte("logged_at", filters.dateTo);
      }

      // Pagination
      const limit = Math.min(filters.limit || 50, 100); // Max 100 records
      const offset = filters.offset || 0;

      query = query
        .order("logged_at", { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        success: true,
        data: {
          logs: data || [],
          totalCount: count,
          hasMore: data && data.length === limit,
        },
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.getLogsByShop error:", error);
      return {
        success: false,
        data: { logs: [], totalCount: 0, hasMore: false },
        error: error.message,
      };
    }
  },

  /**
   * Get payment logs for a specific order
   * @param {string} orderPaymentId - Order payment ID
   * @returns {Object} Result with payment logs
   */
  async getLogsByOrder(orderPaymentId) {
    try {
      if (!orderPaymentId) {
        throw new Error("Order payment ID is required");
      }

      const { data, error } = await supabase
        .from("payment_logs")
        .select("*")
        .eq("order_payment_id", orderPaymentId)
        .order("logged_at", { ascending: true });

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.getLogsByOrder error:", error);
      return {
        success: false,
        data: [],
        error: error.message,
      };
    }
  },

  /**
   * Get payment analytics for a shop
   * @param {string} shopId - Shop ID
   * @param {Object} timeRange - Time range for analytics
   * @returns {Object} Result with payment analytics
   */
  async getPaymentAnalytics(shopId, timeRange = {}) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      const dateFrom =
        timeRange.dateFrom ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days ago
      const dateTo = timeRange.dateTo || new Date().toISOString();

      const { data, error } = await supabase
        .from("payment_logs")
        .select("*")
        .eq("shop_id", shopId)
        .gte("logged_at", dateFrom)
        .lte("logged_at", dateTo);

      if (error) throw error;

      // Process analytics
      const analytics = this.processPaymentAnalytics(data || []);

      return {
        success: true,
        data: analytics,
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.getPaymentAnalytics error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Process raw payment logs into analytics
   * @param {Array} logs - Raw payment logs
   * @returns {Object} Processed analytics
   */
  processPaymentAnalytics(logs) {
    const analytics = {
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      totalAmount: 0,
      successRate: 0,
      byProvider: {},
      byEventType: {},
      byStatus: {},
      timeline: {},
    };

    logs.forEach((log) => {
      analytics.totalTransactions++;

      // Count by status
      if (log.status === "completed") {
        analytics.successfulTransactions++;
        if (log.amount) {
          analytics.totalAmount += parseFloat(log.amount);
        }
      } else if (log.status === "failed") {
        analytics.failedTransactions++;
      }

      // Group by provider
      if (log.provider) {
        if (!analytics.byProvider[log.provider]) {
          analytics.byProvider[log.provider] = { count: 0, amount: 0 };
        }
        analytics.byProvider[log.provider].count++;
        if (log.amount && log.status === "completed") {
          analytics.byProvider[log.provider].amount += parseFloat(log.amount);
        }
      }

      // Group by event type
      if (!analytics.byEventType[log.event_type]) {
        analytics.byEventType[log.event_type] = 0;
      }
      analytics.byEventType[log.event_type]++;

      // Group by status
      if (!analytics.byStatus[log.status]) {
        analytics.byStatus[log.status] = 0;
      }
      analytics.byStatus[log.status]++;

      // Timeline (daily)
      const date = new Date(log.logged_at).toISOString().split("T")[0];
      if (!analytics.timeline[date]) {
        analytics.timeline[date] = { count: 0, amount: 0 };
      }
      analytics.timeline[date].count++;
      if (log.amount && log.status === "completed") {
        analytics.timeline[date].amount += parseFloat(log.amount);
      }
    });

    // Calculate success rate
    analytics.successRate =
      analytics.totalTransactions > 0
        ? Math.round(
            (analytics.successfulTransactions / analytics.totalTransactions) *
              100
          )
        : 0;

    return analytics;
  },

  /**
   * Log webhook event
   * @param {string} shopId - Shop ID
   * @param {string} provider - Payment provider
   * @param {Object} webhookData - Webhook payload and metadata
   * @returns {Object} Result with success/error status
   */
  async logWebhookEvent(shopId, provider, webhookData) {
    try {
      if (!shopId || !provider || !webhookData) {
        throw new Error("Shop ID, provider, and webhook data are required");
      }

      const webhookLogData = {
        shop_id: shopId,
        provider: provider.toLowerCase(),
        webhook_id: webhookData.webhookId || null,
        event_type: webhookData.eventType || "unknown",
        payload: webhookData.payload || {},
        signature: webhookData.signature || null,
        processed: false,
      };

      const { data, error } = await supabase
        .from("payment_webhooks")
        .insert(webhookLogData)
        .select()
        .single();

      if (error) throw error;

      // Also log as payment event
      await this.logPaymentEvent(
        webhookData.orderPaymentId,
        "webhook",
        "pending",
        webhookData.payload,
        {
          shopId,
          provider,
          transactionId: webhookData.transactionId,
        }
      );

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.logWebhookEvent error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Mark webhook as processed
   * @param {string} webhookId - Webhook ID
   * @returns {Object} Result with success/error status
   */
  async markWebhookProcessed(webhookId) {
    try {
      if (!webhookId) {
        throw new Error("Webhook ID is required");
      }

      const { data, error } = await supabase
        .from("payment_webhooks")
        .update({
          processed: true,
          processed_at: new Date().toISOString(),
        })
        .eq("id", webhookId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("PaymentLogService.markWebhookProcessed error:", error);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  },

  /**
   * Get event types for filtering
   * @returns {Array} Available event types
   */
  getEventTypes() {
    return [
      {
        value: "success",
        label: "Success",
        description: "Payment completed successfully",
      },
      { value: "failure", label: "Failure", description: "Payment failed" },
      { value: "refund", label: "Refund", description: "Payment refunded" },
      { value: "webhook", label: "Webhook", description: "Webhook received" },
      { value: "capture", label: "Capture", description: "Payment captured" },
      {
        value: "authorization",
        label: "Authorization",
        description: "Payment authorized",
      },
      {
        value: "settlement",
        label: "Settlement",
        description: "Payment settled",
      },
      {
        value: "chargeback",
        label: "Chargeback",
        description: "Payment disputed",
      },
      { value: "dispute", label: "Dispute", description: "Payment in dispute" },
    ];
  },

  /**
   * Get status types for filtering
   * @returns {Array} Available status types
   */
  getStatusTypes() {
    return [
      {
        value: "completed",
        label: "Completed",
        description: "Event completed successfully",
      },
      { value: "failed", label: "Failed", description: "Event failed" },
      { value: "pending", label: "Pending", description: "Event pending" },
      {
        value: "processing",
        label: "Processing",
        description: "Event in progress",
      },
      {
        value: "cancelled",
        label: "Cancelled",
        description: "Event cancelled",
      },
    ];
  },
};

export default paymentLogService;
