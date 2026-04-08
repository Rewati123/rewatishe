#!/usr/bin/env node

/**
 * Standalone Tracking Scheduler Script
 * Run this script to start the tracking scheduler as a separate process
 *
 * Usage:
 * node scripts/tracking-scheduler.js
 *
 * Or with environment variables:
 * ENABLE_TRACKING_SCHEDULER=true node scripts/tracking-scheduler.js
 */

const path = require("path");
const { fileURLToPath } = require("url");

// Load environment variables
require("dotenv").config({ path: path.join(process.cwd(), ".env") });

// Set tracking scheduler to enabled
process.env.ENABLE_TRACKING_SCHEDULER = "true";

console.log("🚀 Starting SHEconomy Tracking Scheduler...");
console.log("📍 Working directory:", process.cwd());
console.log("🌍 Environment:", process.env.NODE_ENV || "development");

// Import and start the scheduler
import("../lib/init-tracking-scheduler.js")
  .then((module) => {
    module.startTrackingScheduler();

    console.log("✅ Tracking Scheduler is now running");
    console.log("📊 To view status, visit: /api/tracking/scheduler");
    console.log("🛑 Press Ctrl+C to stop");
  })
  .catch((error) => {
    console.error("❌ Failed to start Tracking Scheduler:", error);
    process.exit(1);
  });

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Received SIGINT, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n🛑 Received SIGTERM, shutting down gracefully...");
  process.exit(0);
});

// Keep the process alive
process.on("uncaughtException", (error) => {
  console.error("❌ Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});
