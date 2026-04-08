// lib/services/server/tracking-scheduler.js
/**
 * Tracking Scheduler Service
 * Automated tracking synchronization service that runs every 5 minutes
 * This service calls the tracking sync API to update order delivery statuses
 */

import { createServerSupabaseClient } from "@/lib/supabase-server";

class TrackingScheduler {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
    this.syncInterval = 5 * 60 * 1000; // 5 minutes in milliseconds
    this.apiEndpoint = process.env.NEXT_PUBLIC_SITE_URL
      ? `${process.env.NEXT_PUBLIC_SITE_URL}/api/tracking/sync`
      : "http://localhost:3000/api/tracking/sync";
    this.lastSyncTime = null;
    this.syncCount = 0;
    this.errorCount = 0;
  }

  /**
   * Start the tracking scheduler
   */
  start() {
    if (this.isRunning) {
      console.log("⚠️ Tracking scheduler is already running");
      return;
    }

    console.log(
      `🚀 Starting tracking scheduler - will sync every ${
        this.syncInterval / 60000
      } minutes`
    );
    console.log(`📡 Sync endpoint: ${this.apiEndpoint}`);

    this.isRunning = true;

    // Run initial sync
    this.performSync()
      .then(() => {
        console.log("✅ Initial tracking sync completed");
      })
      .catch((error) => {
        console.error("❌ Initial tracking sync failed:", error);
      });

    // Set up recurring sync
    this.intervalId = setInterval(() => {
      this.performSync().catch((error) => {
        console.error("❌ Scheduled tracking sync failed:", error);
        this.errorCount++;
      });
    }, this.syncInterval);

    console.log("✅ Tracking scheduler started successfully");
  }

  /**
   * Stop the tracking scheduler
   */
  stop() {
    if (!this.isRunning) {
      console.log("⚠️ Tracking scheduler is not running");
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log("🛑 Tracking scheduler stopped");
    console.log(
      `📊 Final stats - Total syncs: ${this.syncCount}, Errors: ${this.errorCount}`
    );
  }

  /**
   * Perform a single sync operation
   */
  async performSync() {
    const syncStartTime = Date.now();
    this.syncCount++;

    try {
      console.log(
        `🔄 Starting tracking sync #${
          this.syncCount
        } at ${new Date().toISOString()}`
      );

      // Make request to sync API
      const response = await fetch(this.apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "SHEconomy-Tracking-Scheduler",
        },
        // Add timeout to prevent hanging
        signal: AbortSignal.timeout(60000), // 60 second timeout
      });

      if (!response.ok) {
        throw new Error(`Sync API responded with status: ${response.status}`);
      }

      const result = await response.json();
      const syncDuration = Date.now() - syncStartTime;
      this.lastSyncTime = new Date().toISOString();

      if (result.success) {
        const { processed, updated, errors } = result.data;
        console.log(
          `✅ Sync #${this.syncCount} completed in ${syncDuration}ms - Processed: ${processed}, Updated: ${updated}, Errors: ${errors}`
        );

        if (errors > 0 && result.data.error_details) {
          console.warn(
            "⚠️ Sync completed with errors:",
            result.data.error_details
          );
        }
      } else {
        console.error(`❌ Sync #${this.syncCount} failed:`, result.error);
        this.errorCount++;
      }

      // Log stats every 10 syncs
      if (this.syncCount % 10 === 0) {
        this.logStats();
      }

      return result;
    } catch (error) {
      const syncDuration = Date.now() - syncStartTime;
      console.error(
        `❌ Sync #${this.syncCount} failed after ${syncDuration}ms:`,
        error.message
      );
      this.errorCount++;
      throw error;
    }
  }

  /**
   * Get current scheduler status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      syncInterval: this.syncInterval,
      syncCount: this.syncCount,
      errorCount: this.errorCount,
      lastSyncTime: this.lastSyncTime,
      nextSyncTime:
        this.isRunning && this.lastSyncTime
          ? new Date(Date.now() + this.syncInterval).toISOString()
          : null,
      apiEndpoint: this.apiEndpoint,
    };
  }

  /**
   * Log current statistics
   */
  logStats() {
    const status = this.getStatus();
    console.log("📊 Tracking Scheduler Stats:", {
      running: status.isRunning,
      totalSyncs: status.syncCount,
      errors: status.errorCount,
      successRate:
        status.syncCount > 0
          ? `${(
              ((status.syncCount - status.errorCount) / status.syncCount) *
              100
            ).toFixed(1)}%`
          : "0%",
      lastSync: status.lastSyncTime,
      nextSync: status.nextSyncTime,
    });
  }

  /**
   * Trigger a manual sync (outside of schedule)
   */
  async triggerManualSync() {
    console.log("🔄 Triggering manual tracking sync...");

    try {
      const result = await this.performSync();
      console.log("✅ Manual sync completed successfully");
      return result;
    } catch (error) {
      console.error("❌ Manual sync failed:", error);
      throw error;
    }
  }

  /**
   * Update sync interval (useful for dynamic configuration)
   */
  updateInterval(newIntervalMinutes) {
    const newInterval = newIntervalMinutes * 60 * 1000;

    if (newInterval < 60000) {
      // Minimum 1 minute
      throw new Error("Sync interval cannot be less than 1 minute");
    }

    const oldInterval = this.syncInterval;
    this.syncInterval = newInterval;

    console.log(
      `🔄 Updated sync interval from ${oldInterval / 60000} minutes to ${
        newInterval / 60000
      } minutes`
    );

    // Restart scheduler if running
    if (this.isRunning) {
      console.log("🔄 Restarting scheduler with new interval...");
      this.stop();
      this.start();
    }
  }
}

// Create singleton instance
const trackingScheduler = new TrackingScheduler();

/**
 * Initialize tracking scheduler
 * This function should be called when the application starts
 */
export const initializeTrackingScheduler = () => {
  console.log("🚀 Initializing tracking scheduler...");

  // Only start in production or when explicitly enabled
  const shouldStart =
    process.env.NODE_ENV === "production" ||
    process.env.ENABLE_TRACKING_SCHEDULER === "true";

  if (shouldStart) {
    trackingScheduler.start();

    // Graceful shutdown handlers
    process.on("SIGINT", () => {
      console.log("🛑 Received SIGINT, stopping tracking scheduler...");
      trackingScheduler.stop();
      process.exit(0);
    });

    process.on("SIGTERM", () => {
      console.log("🛑 Received SIGTERM, stopping tracking scheduler...");
      trackingScheduler.stop();
      process.exit(0);
    });
  } else {
    console.log(
      "⏭️ Tracking scheduler disabled (set ENABLE_TRACKING_SCHEDULER=true to enable in development)"
    );
  }
};

/**
 * Get scheduler instance for manual control
 */
export const getTrackingScheduler = () => trackingScheduler;

export default trackingScheduler;
