/**
 * 🛡️ Admin Security Dashboard
 *
 * Security monitoring dashboard for administrators
 * Displays middleware security metrics and events
 */

"use client";

import { useState, useEffect } from "react";
import { useAdminProtection } from "@/hooks/useRouteProtection";
import {
  Shield,
  AlertTriangle,
  Activity,
  Users,
  Lock,
  Eye,
} from "lucide-react";
import { logger } from "@/lib/log/logger";

export default function AdminSecurityDashboard() {
  const { isAuthorized, isChecking } = useAdminProtection();
  const [mounted, setMounted] = useState(false);
  const [securityStats, setSecurityStats] = useState(null);
  const [recentEvents, setRecentEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  // Broadcast modal state
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [bTitle, setBTitle] = useState("");
  const [bRecipient, setBRecipient] = useState("");

  // Broadcast modal (client-only)
  // Rendered by toggling `broadcastModalOpen` state
  // Simple modal to test the broadcast API
  function BroadcastModal({
    open,
    onClose,
    title,
    message,
    setTitle,
    setMessage,
    direct,
    setDirect,
    token,
    setToken,
    sending,
    onSend,
    result,
  }) {
    if (!open) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="w-full max-w-lg bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-3">
            Send Broadcast Notification
          </h3>

          <label className="block text-sm text-gray-700">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded px-3 py-2 mb-3"
          />

          <label className="block text-sm text-gray-700">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full border rounded px-3 py-2 mb-3"
            rows={4}
          />

          <label className="block text-sm text-gray-700">
            Recipient UUID (optional)
          </label>
          <input
            value={bRecipient}
            onChange={(e) => setBRecipient(e.target.value)}
            placeholder="Enter a user UUID to send a test notification"
            className="w-full border rounded px-3 py-2 mb-3"
          />

          <div className="flex items-center space-x-3 mb-3">
            <label className="inline-flex items-center">
              <input
                type="checkbox"
                checked={direct}
                onChange={(e) => setDirect(e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm">
                Direct send (attempt immediate in-app broadcast)
              </span>
            </label>
          </div>

          <label className="block text-sm text-gray-700">
            Admin Token (optional)
          </label>
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Bearer token (optional)"
            className="w-full border rounded px-3 py-2 mb-4"
          />

          {result && (
            <div
              className={`p-3 mb-3 rounded text-sm ${
                result.ok
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {result.message}
            </div>
          )}

          <div className="flex items-center justify-end space-x-2">
            <button onClick={onClose} className="px-3 py-2 bg-gray-100 rounded">
              Cancel
            </button>
            <button
              onClick={onSend}
              disabled={sending}
              className="px-4 py-2 bg-pink-600 text-white rounded"
            >
              {sending ? "Sending..." : "Send Broadcast"}
            </button>
          </div>
        </div>
      </div>
    );
  }
  const [bMessage, setBMessage] = useState("");
  const [bDirect, setBDirect] = useState(true);
  const [bToken, setBToken] = useState("");
  const [bSending, setBSending] = useState(false);
  const [bResult, setBResult] = useState(null);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isAuthorized) {
      fetchSecurityData();

      // Refresh data every 30 seconds
      const interval = setInterval(fetchSecurityData, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthorized]);

  const fetchSecurityData = async () => {
    try {
      setIsLoading(true);

      // Fetch security statistics
      const statsResponse = await fetch("/api/admin/security/stats", {
        credentials: "same-origin",
      });
      if (statsResponse.ok) {
        const stats = await statsResponse.json();
        setSecurityStats(stats);
      }

      // Fetch recent security events
      const eventsResponse = await fetch("/api/admin/security/events", {
        credentials: "same-origin",
      });
      if (eventsResponse.ok) {
        const events = await eventsResponse.json();
        setRecentEvents(events);
      }
    } catch (error) {
      logger.error("Failed to fetch security data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show loading state until mounted to prevent hydration mismatch
  if (!mounted || isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading security dashboard...</p>
        </div>
      </div>
    );
  }

  const handleSendBroadcast = async () => {
    try {
      if (!bTitle.trim() || !bMessage.trim()) {
        setBResult({ ok: false, message: "Title and message are required" });
        return;
      }

      setBSending(true);
      setBResult(null);

      const payload = {
        title: bTitle,
        message: bMessage,
        channels: ["in_app"],
        direct: !!bDirect,
      };

      if (bRecipient && bRecipient.trim()) {
        payload.recipient_id = bRecipient.trim();
      }

      const headers = { "Content-Type": "application/json" };
      if (bToken && bToken.trim())
        headers["authorization"] = `Bearer ${bToken.trim()}`;

      const res = await fetch("/api/admin/broadcast-notification", {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setBResult({
          ok: false,
          message: json?.error || "Failed to send broadcast",
        });
        logger.error("Broadcast API error", json);
      } else {
        setBResult({ ok: true, message: json?.message || "Broadcast sent" });
        // Clear form on success
        setBTitle("");
        setBMessage("");
        setBRecipient("");
      }
    } catch (err) {
      setBResult({ ok: false, message: String(err) });
      logger.error("Broadcast send failed", err);
    } finally {
      setBSending(false);
    }
  };

  if (!isAuthorized) {
    return null; // useAdminProtection handles unauthorized access
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-lg p-3">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Security Dashboard
              </h1>
              <p className="text-gray-600">
                Monitor middleware security and access control
              </p>
            </div>
          </div>

          <div className="ml-4">
            <button
              onClick={() => setBroadcastModalOpen(true)}
              className="inline-flex items-center px-3 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-md shadow-sm"
            >
              Send Broadcast
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Security Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total Requests"
            value={securityStats?.totalRequests || 0}
            icon={Activity}
            color="blue"
            change="+12% from yesterday"
          />

          <MetricCard
            title="Blocked Requests"
            value={securityStats?.blockedRequests || 0}
            icon={Lock}
            color="red"
            change={`${(
              (securityStats?.blockedRequests / securityStats?.totalRequests) *
              100
            ).toFixed(1)}% block rate`}
          />

          <MetricCard
            title="Active Sessions"
            value={securityStats?.activeSessions || 0}
            icon={Users}
            color="green"
            change="Currently online"
          />

          <MetricCard
            title="Threat Level"
            value={securityStats?.threatLevel || "LOW"}
            icon={AlertTriangle}
            color={getThreatColor(securityStats?.threatLevel)}
            change="Current status"
          />
        </div>

        {/* Security Events */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Events */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">
                Recent Security Events
              </h3>
            </div>
            <div className="p-6">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-pink-600 rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-gray-500">Loading events...</p>
                </div>
              ) : recentEvents.length > 0 ? (
                <div className="space-y-4">
                  {recentEvents.slice(0, 10).map((event, index) => (
                    <SecurityEvent key={index} event={event} />
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">
                  No recent security events
                </p>
              )}
            </div>
          </div>

          {/* Rate Limit Status */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">
                Rate Limiting Status
              </h3>
            </div>
            <div className="p-6">
              <RateLimitStatus stats={securityStats?.rateLimits} />
            </div>
          </div>
        </div>

        {/* IP Monitoring */}
        <div className="mt-8 bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <h3 className="text-lg font-semibold text-gray-900">
              IP Address Monitoring
            </h3>
          </div>
          <div className="p-6">
            <IPMonitoring blockedIPs={securityStats?.blockedIPs || []} />
          </div>
        </div>
      </div>
      {/* Broadcast modal */}
      <BroadcastModal
        open={broadcastModalOpen}
        onClose={() => setBroadcastModalOpen(false)}
        title={bTitle}
        message={bMessage}
        setTitle={setBTitle}
        setMessage={setBMessage}
        direct={bDirect}
        setDirect={setBDirect}
        token={bToken}
        setToken={setBToken}
        sending={bSending}
        onSend={handleSendBroadcast}
        result={bResult}
      />
    </div>
  );
}

// Helper Components
function MetricCard({ title, value, icon: Icon, color, change }) {
  const colorClasses = {
    blue: "from-blue-600 to-blue-700",
    red: "from-red-600 to-red-700",
    green: "from-green-600 to-green-700",
    yellow: "from-yellow-600 to-yellow-700",
    orange: "from-orange-600 to-orange-700",
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center">
        <div
          className={`bg-gradient-to-r ${colorClasses[color]} rounded-lg p-3`}
        >
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{change}</p>
        </div>
      </div>
    </div>
  );
}

function SecurityEvent({ event }) {
  const getEventIcon = (type) => {
    switch (type) {
      case "RATE_LIMIT_EXCEEDED":
        return <Lock className="w-4 h-4 text-red-500" />;
      case "ACCESS_DENIED":
        return <Shield className="w-4 h-4 text-orange-500" />;
      case "SUSPICIOUS_ACTIVITY":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Eye className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
      {getEventIcon(event.type)}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{event.type}</p>
        <p className="text-sm text-gray-600">{event.description}</p>
        <p className="text-xs text-gray-500">
          {event.ip} • {new Date(event.timestamp).toLocaleString()}
        </p>
      </div>
    </div>
  );
}

function RateLimitStatus({ stats }) {
  if (!stats) {
    return <p className="text-gray-500">No rate limit data available</p>;
  }

  return (
    <div className="space-y-4">
      {Object.entries(stats).map(([type, data]) => (
        <div key={type} className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900">{type}</span>
          <div className="flex items-center space-x-2">
            <div className="w-32 bg-gray-200 rounded-full h-2">
              <div
                className="bg-pink-600 h-2 rounded-full"
                style={{ width: `${(data.current / data.limit) * 100}%` }}
              ></div>
            </div>
            <span className="text-sm text-gray-600">
              {data.current}/{data.limit}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function IPMonitoring({ blockedIPs }) {
  return (
    <div className="space-y-4">
      {blockedIPs && blockedIPs.length > 0 ? (
        blockedIPs.map((ip, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200"
          >
            <div className="flex items-center space-x-3">
              <Lock className="w-4 h-4 text-red-500" />
              <span className="font-mono text-sm">{ip.address}</span>
              <span className="text-sm text-gray-600">{ip.reason}</span>
            </div>
            <button className="text-sm text-red-600 hover:text-red-800">
              Unblock
            </button>
          </div>
        ))
      ) : (
        <p className="text-gray-500 text-center py-4">
          No blocked IP addresses
        </p>
      )}
    </div>
  );
}

function getThreatColor(threatLevel) {
  switch (threatLevel) {
    case "HIGH":
    case "CRITICAL":
      return "red";
    case "MEDIUM":
      return "yellow";
    default:
      return "green";
  }
}
