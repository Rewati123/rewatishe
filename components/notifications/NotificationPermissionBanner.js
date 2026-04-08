"use client";

import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import {
  triggerNotificationPrompt,
  isUserSubscribed,
} from "@/components/providers/OneSignalProvider";

/**
 * Firefox-compatible notification permission banner
 * Shows a user-friendly prompt that works with Firefox's user-gesture requirement
 */
export default function NotificationPermissionBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFirefox, setIsFirefox] = useState(false);

  useEffect(() => {
    // Browser detection
    const firefox = /firefox/i.test(navigator.userAgent);
    setIsFirefox(firefox);

    // Check if we should show the banner
    const checkPermission = async () => {
      // Don't show if user already granted or denied
      if (Notification.permission !== "default") {
        return;
      }

      // Don't show if user dismissed it before
      const dismissed = localStorage.getItem("notification_banner_dismissed");
      if (dismissed) {
        return;
      }

      // Check if user is already subscribed
      try {
        const subscribed = await isUserSubscribed();
        if (subscribed) {
          return;
        }
      } catch (error) {
        console.error("Failed to check subscription:", error);
      }

      // Show banner after a delay
      setTimeout(() => {
        setShowBanner(true);
      }, 3000);
    };

    checkPermission();
  }, []);

  const handleEnableNotifications = async () => {
    setIsLoading(true);

    try {
      const granted = await triggerNotificationPrompt();

      if (granted) {
        setShowBanner(false);
        localStorage.setItem("notification_banner_dismissed", "granted");
      } else {
        // User denied - hide banner
        setShowBanner(false);
        localStorage.setItem("notification_banner_dismissed", "denied");
      }
    } catch (error) {
      console.error("Failed to enable notifications:", error);

      // Show error message for Firefox users
      if (isFirefox) {
        alert(
          "Please allow notifications in your browser settings. Firefox requires explicit permission."
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem("notification_banner_dismissed", "manual");

    // Allow showing again after 7 days
    setTimeout(() => {
      localStorage.removeItem("notification_banner_dismissed");
    }, 7 * 24 * 60 * 60 * 1000);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 animate-slide-up">
      <div className="bg-gradient-to-r from-pink-500 to-purple-600 rounded-lg shadow-2xl p-4 text-white">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base mb-1">
              {isFirefox ? "🦊 Stay Updated!" : "Stay Updated!"}
            </h3>
            <p className="text-sm text-white/90 mb-3">
              Enable notifications to get updates on orders, messages, and
              exclusive offers.
              {isFirefox && (
                <span className="block mt-1 text-xs text-white/75">
                  Firefox users: Click "Allow" when prompted
                </span>
              )}
            </p>

            <div className="flex gap-2">
              <button
                onClick={handleEnableNotifications}
                disabled={isLoading}
                className="flex-1 bg-white text-pink-600 font-medium py-2 px-4 rounded-lg hover:bg-pink-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {isLoading ? "Enabling..." : "Enable Notifications"}
              </button>

              <button
                onClick={handleDismiss}
                disabled={isLoading}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-lg transition-colors disabled:opacity-50"
                aria-label="Dismiss"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
