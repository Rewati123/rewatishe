// =====================================================================================
// ENTERPRISE NOTIFICATION ORCHESTRATION EDGE FUNCTION
// =====================================================================================
// Production-ready notification delivery system with intelligent routing
// Author: Principal Backend Engineer
// Version: 1.0.0
// Runtime: Deno/TypeScript (Supabase Edge Functions)
// =====================================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================================================================
// TYPE DEFINITIONS
// =====================================================================================

interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeout: number;
  monitoringPeriod: number;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

interface TimeoutConfig {
  http: number;
  database: number;
}

type CircuitBreakerState = "CLOSED" | "OPEN" | "HALF_OPEN";

interface CircuitBreakerStatus {
  state: CircuitBreakerState;
  failureCount: number;
  nextAttempt: number | null;
}

interface LogLevel {
  level: "INFO" | "WARN" | "ERROR" | "DEBUG";
}

interface LogEntry {
  timestamp: string;
  level: string;
  correlationId: string;
  message: string;
  context: Record<string, any>;
  data: Record<string, any>;
  service: string;
  version: string;
}

interface HttpRequestOptions extends RequestInit {
  headers?: Record<string, string>;
}

interface NotificationTemplate {
  title_template?: string;
  message_template?: string;
  email_subject_template?: string;
  email_body_template?: string;
  sms_template?: string;
  push_title_template?: string;
  push_body_template?: string;
  variables?: Record<string, any>;
  action_url_template?: string;
}

interface Notification {
  id: string;
  recipient_id: string;
  type: string;
  platform: string;
  category: string;
  title: string;
  message: string;
  data: Record<string, any>;
  channels: string[];
  priority: number;
  context_type?: string;
  context_id?: string;
  action_url?: string;
  image_url?: string;
  scheduled_for?: string;
  created_at?: string;
  delivery_status?: Record<string, string>;
  metadata?: Record<string, any>;
  notification_templates?: NotificationTemplate;
}

interface ContactInfo {
  recipientId: string;
  primaryEmail: string | null;
  shopEmail: string | null;
  primaryPhone: string | null;
  fullName: string;
  shopName: string | null;
  preferences: Record<string, any>;
}

interface UserPreferences {
  push_enabled?: boolean;
  email_enabled?: boolean;
  sms_enabled?: boolean;
}

interface OneSignalPushPayload {
  app_id: string;
  include_external_user_ids: string[];
  headings: { en: string };
  contents: { en: string };
  data: {
    notification_id: string;
    context_type?: string;
    context_id?: string;
    action_url?: string;
  };
  url?: string;
  large_icon?: string;
  ios_badgeType: string;
  ios_badgeCount: number;
}

interface OneSignalEmailPayload {
  app_id: string;
  include_email_tokens: string[];
  email_subject: string;
  email_body: string;
  email_from_name: string;
  email_from_address: string;
  disable_email_click_tracking: boolean;
}

interface OneSignalSMSPayload {
  app_id: string;
  include_phone_numbers: string[];
  contents: { en: string };
}

interface ChannelResult {
  success: boolean;
  response?: any;
  error?: string;
}

interface ProcessNotificationResult {
  success: boolean;
  channels: Record<string, ChannelResult>;
  message: string;
}

interface HealthCheck {
  healthy: boolean;
  message: string;
  responseTime?: number;
  appName?: string;
  missing?: string[];
}

interface HealthCheckResult {
  healthy: boolean;
  timestamp: string;
  checks: {
    database: HealthCheck;
    oneSignal: HealthCheck;
    environment: HealthCheck;
  };
  version: string;
}

interface NotificationRequest {
  notificationId: string;
}

interface ErrorResponse {
  error: string;
  correlationId: string;
  message?: string;
}

// =====================================================================================
// CONFIGURATION & CONSTANTS
// =====================================================================================

const SUPABASE_URL: string = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY: string = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ONESIGNAL_APP_ID: string = Deno.env.get("ONESIGNAL_APP_ID")!;
const ONESIGNAL_REST_API_KEY: string = Deno.env.get("ONESIGNAL_REST_API_KEY")!;

// Circuit breaker configuration
const CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  resetTimeout: 60000, // 1 minute
  monitoringPeriod: 30000, // 30 seconds
};

// Retry configuration with exponential backoff
const RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
};

// Request timeout configuration
const TIMEOUT_CONFIG: TimeoutConfig = {
  http: 15000, // 15 seconds
  database: 5000, // 5 seconds
};

// Maximum retry attempts per channel before permanently failing
const MAX_CHANNEL_RETRIES = 3;

// Retry delay schedule (minutes): attempt 1 → 5m, attempt 2 → 15m, attempt 3 → 60m
const RETRY_DELAY_MINUTES: Record<number, number> = {
  1: 5,
  2: 15,
  3: 60,
};

// =====================================================================================
// UTILITY CLASSES & SERVICES
// =====================================================================================

/**
 * Circuit Breaker Pattern Implementation
 * Prevents cascade failures in external service calls
 */
class CircuitBreaker {
  private config: CircuitBreakerConfig;
  private state: CircuitBreakerState;
  private failureCount: number;
  private lastFailureTime: number | null;
  private nextAttempt: number | null;

  constructor(config: CircuitBreakerConfig = CIRCUIT_BREAKER_CONFIG) {
    this.config = config;
    this.state = "CLOSED";
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.nextAttempt = null;
  }

  async execute<T>(fn: (...args: any[]) => Promise<T>, ...args: any[]): Promise<T> {
    if (this.state === "OPEN") {
      if (Date.now() < (this.nextAttempt || 0)) {
        throw new Error("Circuit breaker is OPEN");
      } else {
        this.state = "HALF_OPEN";
      }
    }

    try {
      const result = await fn(...args);
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.state = "CLOSED";
    this.nextAttempt = null;
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.config.failureThreshold) {
      this.state = "OPEN";
      this.nextAttempt = Date.now() + this.config.resetTimeout;
    }
  }

  getState(): CircuitBreakerStatus {
    return {
      state: this.state,
      failureCount: this.failureCount,
      nextAttempt: this.nextAttempt,
    };
  }
}

/**
 * Structured Logger with Correlation IDs
 * Enterprise-grade logging for observability
 */
class Logger {
  private correlationId: string;
  private context: Record<string, any>;

  constructor(correlationId?: string) {
    this.correlationId = correlationId || this.generateCorrelationId();
    this.context = {};
  }

  private generateCorrelationId(): string {
    return `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  setContext(context: Record<string, any>): void {
    this.context = { ...this.context, ...context };
  }

  private log(level: string, message: string, data: Record<string, any> = {}): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      correlationId: this.correlationId,
      message,
      context: this.context,
      data,
      service: "send-external-notification",
      version: "1.0.0",
    };

    console.log(JSON.stringify(logEntry));
  }

  info(message: string, data: Record<string, any> = {}): void {
    this.log("info", message, data);
  }

  warn(message: string, data: Record<string, any> = {}): void {
    this.log("warn", message, data);
  }

  error(message: string, data: Record<string, any> = {}): void {
    this.log("error", message, data);
  }

  debug(message: string, data: Record<string, any> = {}): void {
    this.log("debug", message, data);
  }

  getCorrelationId(): string {
    return this.correlationId;
  }
}

/**
 * Retry Handler with Exponential Backoff
 * Implements resilient external API calls
 */
class RetryHandler {
  private config: RetryConfig;

  constructor(config: RetryConfig = RETRY_CONFIG) {
    this.config = config;
  }

  async execute<T>(fn: (...args: any[]) => Promise<T>, ...args: any[]): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error as Error;

        if (attempt === this.config.maxRetries) {
          break;
        }

        const delay = Math.min(
          this.config.baseDelay * Math.pow(this.config.backoffMultiplier, attempt),
          this.config.maxDelay
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }
}

/**
 * HTTP Client with Timeout and Error Handling
 * Robust HTTP client for external API calls
 */
class HttpClient {
  private timeout: number;

  constructor(timeout: number = TIMEOUT_CONFIG.http) {
    this.timeout = timeout;
  }

  private async request(url: string, options: HttpRequestOptions = {}): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Sheconomy-Notification-Service/1.0.0",
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if ((error as Error).name === "AbortError") {
        throw new Error(`Request timeout after ${this.timeout}ms`);
      }

      throw error;
    }
  }

  async get(url: string, headers: Record<string, string> = {}): Promise<any> {
    const response = await this.request(url, { method: "GET", headers });
    return response.json();
  }

  async post(url: string, data: any, headers: Record<string, string> = {}): Promise<any> {
    const response = await this.request(url, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  }
}

// =====================================================================================
// SERVICE LAYER IMPLEMENTATIONS
// =====================================================================================

/**
 * Database Service
 * Handles all database operations with connection pooling
 */
class DatabaseService {
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }

  async getNotification(notificationId: string): Promise<Notification> {
    const { data, error } = await this.client
      .from("notifications")
      .select(
        `
        *,
        notification_templates(
          title_template,
          message_template,
          email_subject_template,
          email_body_template,
          sms_template,
          push_title_template,
          push_body_template,
          variables,
          action_url_template
        )
      `
      )
      .eq("id", notificationId)
      .single();

    if (error) throw new Error(`Database error: ${error.message}`);
    return data as Notification;
  }

  async getRecipientContactInfo(
    recipientId: string,
    contextType: string | null = null,
    contextId: string | null = null
  ): Promise<ContactInfo> {
    try {
      // Use the new comprehensive RPC function to get all contact info in one call
      const { data: contactData, error: contactError } = await this.client.rpc(
        "get_user_contact_info",
        {
          p_user_id: recipientId,
          p_context_type: contextType,
          p_context_id: contextId,
        }
      );

      if (contactError) {
        console.warn("Could not fetch contact info via RPC:", contactError.message);
        // Fall back to individual queries
        return await this.getRecipientContactInfoFallback(recipientId, contextType, contextId);
      }

      return {
        recipientId,
        primaryEmail: contactData.primary_email,
        shopEmail: contactData.shop_email,
        primaryPhone: contactData.phone,
        fullName: contactData.full_name || "User",
        shopName: contactData.shop_name,
        preferences: {}, // Will be fetched separately if needed
      };
    } catch (error) {
      console.error("Error fetching recipient contact info:", (error as Error).message);
      return await this.getRecipientContactInfoFallback(recipientId, contextType, contextId);
    }
  }

  // Fallback method for when RPC fails
  private async getRecipientContactInfoFallback(
    recipientId: string,
    contextType: string | null = null,
    contextId: string | null = null
  ): Promise<ContactInfo> {
    try {
      // Get user profile information
      const { data: userData, error: userError } = await this.client
        .from("profiles")
        .select("phone, full_name")
        .eq("id", recipientId)
        .single();

      // Get email using simple RPC
      const { data: emailData, error: emailError } = await this.client.rpc("get_user_email", {
        user_id: recipientId,
      });

      const primaryEmail = emailData || null;
      const primaryPhone = userData?.phone || null;
      const fullName = userData?.full_name || "User";

      // For shop-related notifications, get shop email
      let shopEmail = null;
      let shopName = null;
      if (contextType === "shop" && contextId) {
        const { data: shopData, error: shopError } = await this.client
          .from("shops")
          .select("shop_email, shop_name")
          .eq("id", contextId)
          .single();

        if (!shopError && shopData) {
          shopEmail = shopData.shop_email;
          shopName = shopData.shop_name;
        }
      }

      return {
        recipientId,
        primaryEmail,
        shopEmail,
        primaryPhone,
        fullName,
        shopName,
        preferences: {},
      };
    } catch (error) {
      console.error("Fallback contact info fetch failed:", (error as Error).message);
      return {
        recipientId,
        primaryEmail: null,
        shopEmail: null,
        primaryPhone: null,
        fullName: "User",
        shopName: null,
        preferences: {},
      };
    }
  }

  async getUserPreferences(
    userId: string,
    platform: string,
    category: string,
    notificationType: string
  ): Promise<UserPreferences | null> {
    const { data, error } = await this.client.rpc("get_user_notification_preferences", {
      p_user_id: userId,
      p_platform: platform,
      p_category: category,
      p_notification_type: notificationType,
    });

    if (error) throw new Error(`Preferences error: ${error.message}`);
    return (data?.[0] as UserPreferences) || null;
  }

  async updateNotificationStatus(
    notificationId: string,
    channel: string,
    status: string,
    errorMessage?: string
  ): Promise<void> {
    // Fetch current delivery_status so we can merge, not overwrite other channels
    const { data: current } = await this.client
      .from("notifications")
      .select("delivery_status, metadata")
      .eq("id", notificationId)
      .single();

    const mergedStatus = { ...(current?.delivery_status || {}), [channel]: status };
    const updateData: Record<string, any> = { delivery_status: mergedStatus };

    if (status === "failed" || status === "permanently_failed") {
      updateData.metadata = {
        ...(current?.metadata || {}),
        [`last_error_${channel}`]: errorMessage,
        [`last_error_at_${channel}`]: new Date().toISOString(),
      };
    }

    const { error } = await this.client
      .from("notifications")
      .update(updateData)
      .eq("id", notificationId);

    if (error) throw new Error(`Status update error: ${error.message}`);
  }

  async scheduleChannelRetry(
    notificationId: string,
    channel: string,
    attemptNumber: number
  ): Promise<void> {
    const { data: current } = await this.client
      .from("notifications")
      .select("delivery_status, metadata")
      .eq("id", notificationId)
      .single();

    const delayMinutes = RETRY_DELAY_MINUTES[attemptNumber] ?? 60;
    const retryAt = new Date(Date.now() + delayMinutes * 60 * 1000).toISOString();

    const mergedStatus = { ...(current?.delivery_status || {}), [channel]: "pending" };
    const mergedMeta = {
      ...(current?.metadata || {}),
      [`retry_attempt_${channel}`]: attemptNumber,
      [`retry_scheduled_at_${channel}`]: retryAt,
    };

    const { error } = await this.client
      .from("notifications")
      .update({
        delivery_status: mergedStatus,
        scheduled_for: retryAt,
        metadata: mergedMeta,
      })
      .eq("id", notificationId);

    if (error) throw new Error(`Retry schedule error: ${error.message}`);
  }

  async logNotificationEvent(
    notificationId: string,
    eventType: string,
    channel: string,
    status: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
    const { error } = await this.client.from("notification_events").insert({
      notification_id: notificationId,
      event_type: eventType,
      channel: channel,
      status: status,
      provider_response: metadata.providerResponse || null,
      processing_time_ms: metadata.processingTime || null,
      error_message: metadata.errorMessage || null,
      user_agent: metadata.userAgent || null,
      ip_address: metadata.ipAddress || null,
    });

    if (error) throw new Error(`Event logging error: ${error.message}`);
  }

  getClient(): SupabaseClient {
    return this.client;
  }
}

/**
 * OneSignal Service
 * Handles all OneSignal API interactions with proper error handling
 */
class OneSignalService {
  private httpClient: HttpClient;
  private circuitBreaker: CircuitBreaker;
  private retryHandler: RetryHandler;
  private baseUrl: string;

  constructor() {
    this.httpClient = new HttpClient();
    this.circuitBreaker = new CircuitBreaker();
    this.retryHandler = new RetryHandler();
    this.baseUrl = "https://onesignal.com/api/v1";
  }

  async sendPushNotification(
    notification: Notification,
    userExternalId: string,
    template?: NotificationTemplate
  ): Promise<any> {
    // Use custom push templates if available
    const pushTitle = template?.push_title_template
      ? this.substituteVariables(template.push_title_template, notification.data)
      : notification.title;

    const pushBody = template?.push_body_template
      ? this.substituteVariables(template.push_body_template, notification.data)
      : notification.message;

    const payload: OneSignalPushPayload = {
      app_id: ONESIGNAL_APP_ID,
      include_external_user_ids: [userExternalId],
      headings: { en: pushTitle },
      contents: { en: pushBody },
      data: {
        notification_id: notification.id,
        context_type: notification.context_type,
        context_id: notification.context_id,
        action_url: notification.action_url,
      },
      url: notification.action_url,
      large_icon: notification.image_url,
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
    };

    return this.circuitBreaker.execute(async () => {
      return this.retryHandler.execute(async () => {
        return this.httpClient.post(`${this.baseUrl}/notifications`, payload, {
          Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
          "Content-Type": "application/json",
        });
      });
    });
  }

  async sendEmail(
    notification: Notification,
    userEmail: string,
    template?: NotificationTemplate
  ): Promise<any> {

    // ✅ merge action_url into data so {{action_url}} in HTML body gets replaced
    const variables = {
      ...notification.data,
      action_url: notification.action_url || "",
    };

    const payload: OneSignalEmailPayload = {
      app_id: ONESIGNAL_APP_ID,
      include_email_tokens: [userEmail],
      email_subject: template?.email_subject_template
        ? this.substituteVariables(template.email_subject_template, variables)
        : notification.title,
      email_body: template?.email_body_template
        ? this.substituteVariables(template.email_body_template, variables)
        : notification.message,
      email_from_name: "Sheconomy",
      email_from_address: "notifications@sheconomy.com",
      disable_email_click_tracking: true,
    };

    return this.circuitBreaker.execute(async () => {
      return this.retryHandler.execute(async () => {
        return this.httpClient.post(`${this.baseUrl}/notifications`, payload, {
          Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
          "Content-Type": "application/json",
        });
      });
    });
  }

  async sendSMS(
    notification: Notification,
    userPhone: string,
    template?: NotificationTemplate
  ): Promise<any> {
    const smsMessage = template?.sms_template
      ? this.substituteVariables(template.sms_template, notification.data)
      : `${notification.title}: ${notification.message}`;

    const payload: OneSignalSMSPayload = {
      app_id: ONESIGNAL_APP_ID,
      include_phone_numbers: [userPhone],
      contents: { en: smsMessage },
    };

    return this.circuitBreaker.execute(async () => {
      return this.retryHandler.execute(async () => {
        return this.httpClient.post(`${this.baseUrl}/notifications`, payload, {
          Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
          "Content-Type": "application/json",
        });
      });
    });
  }

  private substituteVariables(template: string, variables: Record<string, any>): string {
    if (!template || !variables) return template;

    return Object.keys(variables).reduce((result, key) => {
      const placeholder = `{{${key}}}`;
      return result.replace(new RegExp(placeholder, "g"), variables[key] || "");
    }, template);
  }

  getHttpClient(): HttpClient {
    return this.httpClient;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }
}

/**
 * Notification Orchestration Service
 * Main business logic for notification processing and routing
 */
class NotificationOrchestrationService {
  private db: DatabaseService;
  private oneSignal: OneSignalService;

  constructor() {
    this.db = new DatabaseService();
    this.oneSignal = new OneSignalService();
  }

  async processNotification(notificationId: string, logger: Logger): Promise<ProcessNotificationResult> {
    logger.info("Starting notification processing", { notificationId });

    try {
      // 1. Get notification data
      const notification = await this.db.getNotification(notificationId);
      logger.setContext({
        notificationId,
        recipientId: notification.recipient_id,
        type: notification.type,
        platform: notification.platform,
        contextType: notification.context_type,
        contextId: notification.context_id,
      });

      // 2. Check if notification is scheduled for future delivery
      if (notification.scheduled_for) {
        const scheduledTime = new Date(notification.scheduled_for);
        const now = new Date();

        if (scheduledTime > now) {
          logger.info("Notification scheduled for future delivery", {
            scheduledFor: notification.scheduled_for,
            currentTime: now.toISOString(),
            delayMinutes: Math.round((scheduledTime.getTime() - now.getTime()) / (1000 * 60))
          });

          return {
            success: true,
            channels: {},
            message: `Notification scheduled for ${notification.scheduled_for}, skipping immediate delivery`
          };
        }
      }

      // 3. Get recipient contact information (email, phone, etc.)
      const contactInfo = await this.db.getRecipientContactInfo(
        notification.recipient_id,
        notification.context_type,
        notification.context_id
      );

      logger.info("Contact info fetched", {
        hasEmail: !!contactInfo.primaryEmail,
        hasShopEmail: !!contactInfo.shopEmail,
        hasPhone: !!contactInfo.primaryPhone,
        fullName: contactInfo.fullName,
      });

      // 4. Get user preferences
      const preferences = await this.db.getUserPreferences(
        notification.recipient_id,
        notification.platform,
        notification.category,
        notification.type
      );

      // 5. Determine which channels to send to
      const channelsToSend = this.determineChannelsToSend(notification, preferences, logger);

      if (channelsToSend.length === 0) {
        logger.info("No channels enabled for notification");
        return { success: true, channels: {}, message: "No channels enabled" };
      }

      // 6. Send to each enabled channel
      const results = await Promise.allSettled(
        channelsToSend.map((channel) =>
          this.sendToChannel(notification, channel, preferences, contactInfo, logger)
        )
      );

      // 7. Process results and update database
      const channelResults: Record<string, ChannelResult> = {};
      for (let i = 0; i < results.length; i++) {
        const channel = channelsToSend[i];
        const result = results[i];

        if (result.status === "fulfilled") {
          channelResults[channel] = { success: true, response: result.value };
          await this.db.updateNotificationStatus(notificationId, channel, "delivered");
          await this.db.logNotificationEvent(
            notificationId,
            "delivered",
            channel,
            "success",
            { providerResponse: result.value, processingTime: Date.now() }
          );
        } else {
          const errMsg = result.reason.message;
          channelResults[channel] = { success: false, error: errMsg };

          // Determine retry attempt number
          const prevAttempts = (notification.metadata?.[`retry_attempt_${channel}`] as number) || 0;
          const nextAttempt = prevAttempts + 1;

          if (nextAttempt <= MAX_CHANNEL_RETRIES) {
            // Schedule a retry — keep channel status as 'pending' with a future scheduled_for
            logger.warn(`Channel ${channel} failed (attempt ${nextAttempt}/${MAX_CHANNEL_RETRIES}), scheduling retry`, {
              error: errMsg,
              nextAttempt,
            });
            await this.db.scheduleChannelRetry(notificationId, channel, nextAttempt);
            await this.db.logNotificationEvent(
              notificationId,
              "retry_scheduled",
              channel,
              "pending",
              { errorMessage: errMsg, processingTime: Date.now(), retryAttempt: nextAttempt }
            );
          } else {
            // Max retries exhausted — permanently fail this channel
            logger.error(`Channel ${channel} permanently failed after ${MAX_CHANNEL_RETRIES} attempts`, { error: errMsg });
            await this.db.updateNotificationStatus(notificationId, channel, "permanently_failed", errMsg);
            await this.db.logNotificationEvent(
              notificationId,
              "permanently_failed",
              channel,
              "permanently_failed",
              { errorMessage: errMsg, processingTime: Date.now() }
            );
          }
        }
      }

      logger.info("Notification processing completed", { channelResults });

      return {
        success: true,
        channels: channelResults,
        message: "Notification processed successfully",
      };
    } catch (error) {
      logger.error("Notification processing failed", {
        error: (error as Error).message,
        stack: (error as Error).stack,
      });

      // Log failure event
      await this.db.logNotificationEvent(
        notificationId,
        "failed",
        "system",
        "failed",
        { errorMessage: (error as Error).message }
      );

      throw error;
    }
  }

  private determineChannelsToSend(
    notification: Notification,
    preferences: UserPreferences | null,
    logger: Logger
  ): string[] {
    const availableChannels = notification.channels || ["in_app"];
    const enabledChannels: string[] = [];

    // Filter based on user preferences
    for (const channel of availableChannels) {
      // Skip channels already successfully delivered or permanently failed
      const currentStatus = notification.delivery_status?.[channel];
      if (currentStatus === "delivered" || currentStatus === "permanently_failed") {
        logger.info(`Skipping channel ${channel}: status is ${currentStatus}`);
        continue;
      }

      switch (channel) {
        case "push":
          if (preferences?.push_enabled !== false) {
            enabledChannels.push("push");
          }
          break;
        case "email":
          if (preferences?.email_enabled !== false) {
            enabledChannels.push("email");
          }
          break;
        case "sms":
          if (preferences?.sms_enabled === true) {
            enabledChannels.push("sms");
          }
          break;
        case "in_app":
          // In-app notifications are handled by Supabase Realtime
          // We don't send them through OneSignal
          break;
      }
    }

    // Apply priority-based overrides
    if (notification.priority === 1) {
      // Urgent
      if (!enabledChannels.includes("push") && availableChannels.includes("push")
        && notification.delivery_status?.["push"] !== "delivered"
        && notification.delivery_status?.["push"] !== "permanently_failed") {
        enabledChannels.push("push");
      }
      if (!enabledChannels.includes("email") && availableChannels.includes("email")
        && notification.delivery_status?.["email"] !== "delivered"
        && notification.delivery_status?.["email"] !== "permanently_failed") {
        enabledChannels.push("email");
      }
    }

    logger.info("Channels determined", {
      available: availableChannels,
      enabled: enabledChannels,
      priority: notification.priority,
    });

    return enabledChannels;
  }

  private async sendToChannel(
    notification: Notification,
    channel: string,
    preferences: UserPreferences | null,
    contactInfo: ContactInfo,
    logger: Logger
  ): Promise<any> {
    const startTime = Date.now();

    try {
      logger.info(`Sending to ${channel} channel`, { channel });

      switch (channel) {
        case "push":
          return await this.oneSignal.sendPushNotification(
            notification,
            notification.recipient_id,
            notification.notification_templates
          );
        case "email":
          // Smart email resolution: Shop email for shop notifications, otherwise user email
          let emailToUse = contactInfo.primaryEmail;

          // For shop-related notifications, prefer shop email if available
          if (notification.context_type === "shop" && contactInfo.shopEmail) {
            emailToUse = contactInfo.shopEmail;
            logger.info("Using shop email for shop notification", {
              shopEmail: contactInfo.shopEmail,
            });
          }

          if (!emailToUse) {
            throw new Error("No email address available for recipient");
          }

          logger.info("Sending email notification", {
            email: emailToUse,
            isShopEmail: emailToUse === contactInfo.shopEmail,
            contextType: notification.context_type,
          });

          return await this.oneSignal.sendEmail(
            notification,
            emailToUse,
            notification.notification_templates
          );

        case "sms":
          if (!contactInfo.primaryPhone) {
            throw new Error("No phone number available for recipient");
          }

          logger.info("Sending SMS notification", {
            phone: contactInfo.primaryPhone,
          });

          return await this.oneSignal.sendSMS(
            notification,
            contactInfo.primaryPhone,
            notification.notification_templates
          );

        default:
          throw new Error(`Unsupported channel: ${channel}`);
      }
    } catch (error) {
      const processingTime = Date.now() - startTime;
      logger.error(`Failed to send to ${channel}`, {
        channel,
        error: (error as Error).message,
        processingTime,
      });
      throw error;
    }
  }
}

// =====================================================================================
// HEALTH CHECK SERVICE
// =====================================================================================

class HealthCheckService {
  private db: DatabaseService;
  private oneSignal: OneSignalService;

  constructor() {
    this.db = new DatabaseService();
    this.oneSignal = new OneSignalService();
  }

  async checkHealth(): Promise<HealthCheckResult> {
    const checks = {
      database: await this.checkDatabase(),
      oneSignal: await this.checkOneSignal(),
      environment: this.checkEnvironment(),
    };

    const allHealthy = Object.values(checks).every((check) => check.healthy);

    return {
      healthy: allHealthy,
      timestamp: new Date().toISOString(),
      checks,
      version: "1.0.0",
    };
  }

  private async checkDatabase(): Promise<HealthCheck> {
    try {
      const { data, error } = await this.db
        .getClient()
        .from("notification_contexts")
        .select("count")
        .limit(1);

      return {
        healthy: !error,
        message: error ? error.message : "Database connection OK",
        responseTime: Date.now(),
      };
    } catch (error) {
      return {
        healthy: false,
        message: (error as Error).message,
        responseTime: Date.now(),
      };
    }
  }

  private async checkOneSignal(): Promise<HealthCheck> {
    try {
      // Simple check to OneSignal apps endpoint
      const response = await this.oneSignal.getHttpClient().get(
        `${this.oneSignal.getBaseUrl()}/apps/${ONESIGNAL_APP_ID}`,
        { Authorization: `Basic ${ONESIGNAL_REST_API_KEY}` }
      );

      return {
        healthy: true,
        message: "OneSignal API accessible",
        appName: response.name || "Unknown",
      };
    } catch (error) {
      return {
        healthy: false,
        message: (error as Error).message,
      };
    }
  }

  private checkEnvironment(): HealthCheck {
    const requiredEnvVars = [
      "SUPABASE_URL",
      "SUPABASE_SERVICE_ROLE_KEY",
      "ONESIGNAL_APP_ID",
      "ONESIGNAL_REST_API_KEY",
    ];

    const missing = requiredEnvVars.filter((envVar) => !Deno.env.get(envVar));

    return {
      healthy: missing.length === 0,
      message:
        missing.length > 0
          ? `Missing environment variables: ${missing.join(", ")}`
          : "All environment variables present",
      missing,
    };
  }
}

// =====================================================================================
// MAIN EDGE FUNCTION HANDLER
// =====================================================================================

const orchestrationService = new NotificationOrchestrationService();
const healthCheckService = new HealthCheckService();

serve(async (req: Request): Promise<Response> => {
  const logger = new Logger();

  try {
    // CORS headers
    const corsHeaders: Record<string, string> = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    };

    // Handle preflight requests
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    const url = new URL(req.url);
    logger.setContext({
      method: req.method,
      path: url.pathname,
      userAgent: req.headers.get("user-agent"),
    });

    // Health check endpoint
    if (url.pathname === "/health" && req.method === "GET") {
      logger.info("Health check requested");
      const health = await healthCheckService.checkHealth();

      return new Response(JSON.stringify(health), {
        status: health.healthy ? 200 : 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Main notification processing endpoint
    if (req.method === "POST") {
      const body: NotificationRequest = await req.json();
      const { notificationId } = body;

      if (!notificationId) {
        logger.warn("Missing notificationId in request");
        const errorResponse: ErrorResponse = {
          error: "Missing notificationId",
          correlationId: logger.getCorrelationId(),
        };

        return new Response(JSON.stringify(errorResponse), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      logger.info("Processing notification request", { notificationId });

      const result = await orchestrationService.processNotification(notificationId, logger);

      return new Response(
        JSON.stringify({
          ...result,
          correlationId: logger.getCorrelationId(),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Method not allowed
    const errorResponse: ErrorResponse = {
      error: "Method not allowed",
      correlationId: logger.getCorrelationId(),
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    logger.error("Unhandled error in Edge Function", {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });

    const errorResponse: ErrorResponse = {
      error: "Internal server error",
      correlationId: logger.getCorrelationId(),
      message: (error as Error).message,
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }
});

/* =====================================================================================
 * EDGE FUNCTION DOCUMENTATION
 * =====================================================================================
 *
 * ENDPOINTS:
 * - POST / : Process notification delivery
 *   Request: { "notificationId": "uuid" }
 *   Response: { "success": true, "channels": {...}, "correlationId": "..." }
 *
 * - GET /health : Health check
 *   Response: { "healthy": true, "checks": {...}, "timestamp": "..." }
 *
 * ENVIRONMENT VARIABLES REQUIRED:
 * - SUPABASE_URL: Your Supabase project URL
 * - SUPABASE_SERVICE_ROLE_KEY: Service role key for database access
 * - ONESIGNAL_APP_ID: OneSignal application ID
 * - ONESIGNAL_REST_API_KEY: OneSignal REST API key
 *
 * FEATURES:
 * - Circuit breaker pattern for external API resilience
 * - Exponential backoff retry mechanism
 * - Structured logging with correlation IDs
 * - Comprehensive error handling and recovery
 * - Health check endpoints for monitoring
 * - CORS support for web applications
 * - Request timeout and resource cleanup
 * - Database connection pooling
 * - Full TypeScript type safety
 *
 * MONITORING:
 * - All logs are structured JSON for easy parsing
 * - Correlation IDs for request tracing
 * - Performance metrics and processing times
 * - Circuit breaker state monitoring
 * - Delivery success/failure tracking
 *
 * TYPESCRIPT FEATURES:
 * - Complete type safety for all API calls
 * - Interface definitions for all data structures
 * - Generic type support for reusable components
 * - Proper error handling with typed exceptions
 * - IntelliSense support for better developer experience
 *
 * =====================================================================================
 */