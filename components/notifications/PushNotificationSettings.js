/**
 * Push Notification Settings Component
 * Allows users to manage their push notification preferences
 */

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, BellOff, Smartphone } from "lucide-react";
import {
  getPushNotificationStatus,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
  showOneSignalPrompt,
} from "@/lib/utils/onesignal";
import { useUser } from "@/components/AuthProvider";

export default function PushNotificationSettings() {
  const { user } = useUser();
  const [status, setStatus] = useState({
    isSupported: false,
    isEnabled: false,
    permission: "unavailable",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkNotificationStatus();
  }, []);

  const checkNotificationStatus = async () => {
    try {
      const notificationStatus = await getPushNotificationStatus();
      setStatus(notificationStatus);
      setError(null);
    } catch (err) {
      setError("Failed to check notification status");
      console.error("Failed to check notification status:", err);
    }
  };

  const handleTogglePushNotifications = async () => {
    if (!user) {
      setError("Please log in to manage notification settings");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let success = false;

      if (status.isEnabled) {
        // Unsubscribe
        success = await unsubscribeFromPushNotifications();
      } else {
        // Subscribe
        if (status.permission === "denied") {
          setError(
            "Push notifications are blocked. Please enable them in your browser settings."
          );
          setIsLoading(false);
          return;
        }

        success = await subscribeToPushNotifications();
      }

      if (success) {
        // Refresh status
        await checkNotificationStatus();

        // Update user preferences in backend
        await updateUserPreferences({
          push_enabled: !status.isEnabled,
        });
      } else {
        setError("Failed to update push notification settings");
      }
    } catch (err) {
      setError(err.message || "An error occurred while updating settings");
      console.error("Error toggling push notifications:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowPrompt = async () => {
    try {
      await showOneSignalPrompt();
    } catch (err) {
      setError("Failed to show notification prompt");
      console.error("Failed to show prompt:", err);
    }
  };

  const updateUserPreferences = async (preferences) => {
    try {
      const response = await fetch("/api/user/notification-preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          preferences: preferences,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update preferences");
      }

      console.log("✅ Notification preferences updated");
    } catch (err) {
      console.error("❌ Failed to update notification preferences:", err);
      throw err;
    }
  };

  const getStatusColor = () => {
    if (!status.isSupported) return "text-gray-500";
    if (status.permission === "denied") return "text-red-500";
    if (status.isEnabled) return "text-green-500";
    return "text-yellow-500";
  };

  const getStatusText = () => {
    if (!status.isSupported) return "Not supported in this browser";
    if (status.permission === "denied") return "Blocked";
    if (status.isEnabled) return "Enabled";
    if (status.permission === "granted") return "Disabled";
    return "Not set";
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          Push Notifications
        </CardTitle>
        <CardDescription>
          Get notified about orders, messages, and updates
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {status.isEnabled ? (
              <Bell className={`h-4 w-4 ${getStatusColor()}`} />
            ) : (
              <BellOff className={`h-4 w-4 ${getStatusColor()}`} />
            )}
            <span className="text-sm font-medium">
              Status:{" "}
              <span className={getStatusColor()}>{getStatusText()}</span>
            </span>
          </div>

          {status.isSupported && status.permission !== "denied" && (
            <Switch
              checked={status.isEnabled}
              onCheckedChange={handleTogglePushNotifications}
              disabled={isLoading || !user}
            />
          )}
        </div>

        {!user && (
          <Alert>
            <AlertDescription>
              Please log in to manage your notification preferences.
            </AlertDescription>
          </Alert>
        )}

        {status.permission === "denied" && (
          <Alert>
            <AlertDescription>
              Push notifications are blocked. To enable them:
              <ol className="list-decimal list-inside mt-2 text-xs">
                <li>
                  Click the lock/settings icon in your browser's address bar
                </li>
                <li>Change notifications to "Allow"</li>
                <li>Refresh this page</li>
              </ol>
            </AlertDescription>
          </Alert>
        )}

        {!status.isSupported && (
          <Alert>
            <AlertDescription>
              Push notifications are not supported in this browser. Try using
              Chrome, Firefox, Safari, or Edge.
            </AlertDescription>
          </Alert>
        )}

        {status.isSupported && status.permission === "default" && (
          <Button
            onClick={handleShowPrompt}
            variant="outline"
            className="w-full"
            disabled={isLoading}
          >
            Enable Push Notifications
          </Button>
        )}

        <div className="text-xs text-gray-500 mt-4">
          <p>
            You can change these settings at any time. We'll only send
            notifications for:
          </p>
          <ul className="list-disc list-inside mt-1">
            <li>Order updates and confirmations</li>
            <li>New messages and chat notifications</li>
            <li>Important account updates</li>
            <li>Community interactions you've opted into</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
