// =====================================================================================
// SCHEDULED NOTIFICATION PROCESSOR EDGE FUNCTION
// =====================================================================================
// Processes notifications that were scheduled for future delivery
// Author: Principal Backend Engineer
// Version: 1.0.0
// Runtime: Deno/TypeScript (Supabase Edge Functions)
// =====================================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Environment variables
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface ProcessedNotification {
    id: string;
    type: string;
    scheduled_for: string;
    processed_at: string;
    channels: string[];
}

interface ProcessingResult {
    success: boolean;
    processedCount: number;
    errorCount: number;
    processed: ProcessedNotification[];
    errors: Array<{ id: string; error: string }>;
}

/**
 * Scheduled Notification Processor Service
 */
class ScheduledNotificationProcessor {
    private client;

    constructor() {
        this.client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
            auth: { persistSession: false },
        });
    }

    async processScheduledNotifications(): Promise<ProcessingResult> {
        const result: ProcessingResult = {
            success: true,
            processedCount: 0,
            errorCount: 0,
            processed: [],
            errors: []
        };

        // Maximum retry attempts across all channels (3 channels × 3 retries = 9 total attempts)
        const MAX_TOTAL_RETRY_ATTEMPTS = 9;

        try {
            const now = new Date().toISOString();

            // Fetch notifications that have a pending external channel AND whose scheduled_for
            // time has passed. We use a raw PostgREST filter to check JSONB delivery_status.
            // in_app is handled by Supabase Realtime — never dispatched here.
            const { data: notifications, error: fetchError } = await this.client
                .from("notifications")
                .select("id, type, scheduled_for, channels, recipient_id, title, delivery_status, metadata")
                .not("scheduled_for", "is", null)
                .lte("scheduled_for", now)
                .or(
                    "delivery_status->>email.eq.pending," +
                    "delivery_status->>push.eq.pending," +
                    "delivery_status->>sms.eq.pending"
                )
                .order("scheduled_for", { ascending: true })
                .limit(50); // Keep batches small so each job finishes quickly

            if (fetchError) {
                throw new Error(`Failed to fetch scheduled notifications: ${fetchError.message}`);
            }

            if (!notifications || notifications.length === 0) {
                console.log("No scheduled notifications to process");
                return result;
            }

            console.log(`Processing ${notifications.length} scheduled notifications`);

            // Process one by one so a single failure never cancels the rest
            for (const notification of notifications) {
                try {
                    // Guard: skip notifications that have exceeded the overall retry budget
                    const totalAttempts =
                        (notification.metadata?.retry_attempt_email || 0) +
                        (notification.metadata?.retry_attempt_push || 0) +
                        (notification.metadata?.retry_attempt_sms || 0);

                    if (totalAttempts >= MAX_TOTAL_RETRY_ATTEMPTS) {
                        console.warn(
                            `Notification ${notification.id} exceeded max retry budget (${totalAttempts}), skipping`
                        );
                        // Mark all still-pending external channels as permanently_failed
                        const ds = notification.delivery_status || {};
                        const updatedDs: Record<string, string> = { ...ds };
                        for (const ch of ["email", "push", "sms"]) {
                            if (ds[ch] === "pending") updatedDs[ch] = "permanently_failed";
                        }
                        await this.client
                            .from("notifications")
                            .update({
                                delivery_status: updatedDs,
                                metadata: {
                                    ...notification.metadata,
                                    scheduler_skipped_reason: "max_retry_budget_exceeded",
                                    scheduler_skipped_at: new Date().toISOString(),
                                },
                            })
                            .eq("id", notification.id);
                        result.errorCount++;
                        result.errors.push({ id: notification.id, error: "max_retry_budget_exceeded" });
                        continue;
                    }

                    // Dispatch to send-external-notification which handles per-channel retry logic
                    const response = await fetch(
                        `${SUPABASE_URL}/functions/v1/send-external-notification`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
                            },
                            body: JSON.stringify({ notificationId: notification.id }),
                        }
                    );

                    if (!response.ok) {
                        const body = await response.text().catch(() => "");
                        throw new Error(`HTTP ${response.status}: ${body || response.statusText}`);
                    }

                    // Record that the scheduler handed this off successfully;
                    // actual delivery_status updates are owned by send-external-notification
                    await this.client
                        .from("notifications")
                        .update({
                            metadata: {
                                ...notification.metadata,
                                last_processed_by_scheduler: new Date().toISOString(),
                            },
                        })
                        .eq("id", notification.id);

                    result.processed.push({
                        id: notification.id,
                        type: notification.type,
                        scheduled_for: notification.scheduled_for,
                        processed_at: new Date().toISOString(),
                        channels: notification.channels || [],
                    });
                    result.processedCount++;
                    console.log(`Dispatched notification ${notification.id}`);

                } catch (error) {
                    const errMsg = (error as Error).message;
                    console.error(`Error dispatching notification ${notification.id}:`, errMsg);

                    result.errors.push({ id: notification.id, error: errMsg });
                    result.errorCount++;

                    // Record dispatch error in metadata only — do NOT touch delivery_status
                    // so send-external-notification can re-attempt on the next scheduler run
                    await this.client
                        .from("notifications")
                        .update({
                            metadata: {
                                ...notification.metadata,
                                scheduler_dispatch_error: errMsg,
                                scheduler_dispatch_error_at: new Date().toISOString(),
                            },
                        })
                        .eq("id", notification.id);
                }
            }

            result.success = result.errorCount === 0;
            console.log(
                `Batch complete: ${result.processedCount} dispatched, ${result.errorCount} errors`
            );
            return result;

        } catch (error) {
            console.error("Critical error in scheduled notification processor:", error);
            result.success = false;
            result.errors.push({ id: "system", error: (error as Error).message });
            return result;
        }
    }

    async getScheduledNotificationStats(): Promise<{
        total: number;
        overdue: number;
        upcoming: number;
        permanentlyFailed: number;
    }> {
        const now = new Date().toISOString();

        const { data: stats, error } = await this.client
            .from("notifications")
            .select("scheduled_for, delivery_status")
            .not("scheduled_for", "is", null);

        if (error) {
            throw new Error(`Failed to get stats: ${error.message}`);
        }

        const hasPendingExternalChannel = (ds: Record<string, string> | null): boolean => {
            if (!ds) return false;
            return ds.email === "pending" || ds.push === "pending" || ds.sms === "pending";
        };

        const hasPermanentlyFailed = (ds: Record<string, string> | null): boolean => {
            if (!ds) return false;
            return (
                ds.email === "permanently_failed" ||
                ds.push === "permanently_failed" ||
                ds.sms === "permanently_failed"
            );
        };

        const total = stats?.length || 0;

        type StatRow = { scheduled_for: string; delivery_status: Record<string, string> | null };

        const overdue = (stats as StatRow[])?.filter(
            n => n.scheduled_for <= now && hasPendingExternalChannel(n.delivery_status)
        ).length || 0;

        const upcoming = (stats as StatRow[])?.filter(
            n => n.scheduled_for > now && hasPendingExternalChannel(n.delivery_status)
        ).length || 0;

        const permanentlyFailed = (stats as StatRow[])?.filter(
            n => hasPermanentlyFailed(n.delivery_status)
        ).length || 0;

        return { total, overdue, upcoming, permanentlyFailed };
    }
}

// =====================================================================================
// MAIN EDGE FUNCTION HANDLER
// =====================================================================================

const processor = new ScheduledNotificationProcessor();

serve(async (req: Request): Promise<Response> => {
    try {
        // CORS headers
        const corsHeaders: Record<string, string> = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
            "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        };

        // Handle preflight requests
        if (req.method === "OPTIONS") {
            return new Response("ok", { headers: corsHeaders });
        }

        const url = new URL(req.url);

        // Health check endpoint
        if (url.pathname === "/health" && req.method === "GET") {
            return new Response(
                JSON.stringify({
                    healthy: true,
                    timestamp: new Date().toISOString(),
                    service: "process-scheduled-notifications",
                    version: "1.0.0"
                }),
                {
                    status: 200,
                    headers: { ...corsHeaders, "Content-Type": "application/json" }
                }
            );
        }

        // Stats endpoint
        if (url.pathname === "/stats" && req.method === "GET") {
            const stats = await processor.getScheduledNotificationStats();
            return new Response(
                JSON.stringify({
                    ...stats,
                    timestamp: new Date().toISOString()
                }),
                {
                    status: 200,
                    headers: { ...corsHeaders, "Content-Type": "application/json" }
                }
            );
        }

        // Main processing endpoint
        if (req.method === "POST") {
            console.log("Starting scheduled notification processing");
            const result = await processor.processScheduledNotifications();

            return new Response(
                JSON.stringify({
                    ...result,
                    timestamp: new Date().toISOString()
                }),
                {
                    status: result.success ? 200 : 207, // 207 Multi-Status for partial success
                    headers: { ...corsHeaders, "Content-Type": "application/json" }
                }
            );
        }

        // Method not allowed
        return new Response(
            JSON.stringify({ error: "Method not allowed" }),
            {
                status: 405,
                headers: { ...corsHeaders, "Content-Type": "application/json" }
            }
        );

    } catch (error) {
        console.error("Unhandled error in scheduled notification processor:", error);

        return new Response(
            JSON.stringify({
                error: "Internal server error",
                message: (error as Error).message,
                timestamp: new Date().toISOString()
            }),
            {
                status: 500,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                }
            }
        );
    }
});

/* =====================================================================================
 * SCHEDULED NOTIFICATION PROCESSOR DOCUMENTATION
 * =====================================================================================
 *
 * ENDPOINTS:
 * - POST / : Process scheduled notifications
 *   Response: { "success": true, "processedCount": 5, "errorCount": 0, ... }
 *
 * - GET /health : Health check
 *   Response: { "healthy": true, "timestamp": "...", "service": "..." }
 *
 * - GET /stats : Get scheduling statistics
 *   Response: { "total": 10, "overdue": 2, "upcoming": 8, "failed": 0 }
 *
 * DEPLOYMENT:
 * 1. Deploy this function to Supabase
 * 2. Set up a cron job to call this function every minute:
 *    - Use GitHub Actions, cron-job.org, or similar
 *    - POST to: https://your-project.supabase.co/functions/v1/process-scheduled-notifications
 *
 * MONITORING:
 * - Check /stats endpoint for scheduling health
 * - Monitor function logs for processing errors
 * - Set up alerts for high error counts
 *
 * FEATURES:
 * - Batch processing (100 notifications per run)
 * - Error handling with partial success support
 * - Comprehensive logging and monitoring
 * - Statistics endpoint for observability
 * - Health check endpoint
 *
 * =====================================================================================
 */