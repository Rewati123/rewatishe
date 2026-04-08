// lib/init-tracking-scheduler.js
/**
 * Tracking Scheduler Initialization
 * Import and call this in your main application to start the tracking scheduler
 */

import { initializeTrackingScheduler } from "./services/server/tracking-scheduler.js";

/**
 * Initialize the tracking scheduler
 * This should be called once when your application starts
 */
export const startTrackingScheduler = () => {
  try {
    console.log("🚀 Initializing SHEconomy Tracking Scheduler...");
    initializeTrackingScheduler();
    console.log("✅ Tracking Scheduler initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize Tracking Scheduler:", error);
  }
};

// Auto-start if this file is imported and the environment variable is set
if (process.env.AUTO_START_TRACKING_SCHEDULER === "true") {
  startTrackingScheduler();
}
