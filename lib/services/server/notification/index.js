/**
 * =====================================================================================
 * NOTIFICATION SERVICE INITIALIZER
 * =====================================================================================
 * Auto-initializes the notification service on server startup
 * Import this in your app layout or middleware to ensure the service starts
 * =====================================================================================
 */

import { initializeNotificationService } from "./NotificationService.js";

let initializationPromise = null;
let isInitializing = false;

/**
 * Auto-initialize notification service (safe to call multiple times)
 */
export const autoInitializeNotificationService = async () => {
  if (isInitializing) {
    return initializationPromise;
  }

  if (!initializationPromise) {
    isInitializing = true;
    console.log("🚀 Auto-initializing Notification Service...");

    initializationPromise = initializeNotificationService()
      .then((service) => {
        console.log("✅ Notification Service auto-initialization complete");
        isInitializing = false;
        return service;
      })
      .catch((error) => {
        console.error(
          "❌ Notification Service auto-initialization failed:",
          error
        );
        isInitializing = false;
        initializationPromise = null; // Allow retry
        throw error;
      });
  }

  return initializationPromise;
};

// Auto-initialize when this module is imported (server-side only)
if (typeof window === "undefined") {
  // Only run on server side
  autoInitializeNotificationService().catch((error) => {
    console.error("Failed to auto-initialize notification service:", error);
  });
}

export {
  initializeNotificationService,
  getNotificationService,
} from "./NotificationService.js";
