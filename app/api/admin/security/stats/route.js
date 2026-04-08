/**
 * 🛡️ Admin Security Stats API
 *
 * API endpoint for retrieving security statistics
 * Admin access only
 */

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireServerAuth,
} from "@/lib/supabase-server";
import { USER_ROLES } from "@/lib/constants";
import { globalRequestTracker } from "@/lib/middleware-security";
import { logger } from "@/lib/log/logger";
import {
  formatProductTitle,
  formatButtonText,
  formatLabel,
  formatHeading,
  formatDescription,
  formatStatus,
  formatError,
  formatSuccess,
} from "@/lib/utils/case-converter";

export async function GET(request) {
  let user = null;
  try {
    // Verify admin authentication
    try {
      user = await requireServerAuth();
    } catch (authErr) {
      // no cookie session
    }

    // If not authenticated via cookie, try Authorization header fallback
    if (!user) {
      const authHeader = request.headers.get("authorization");
      if (!authHeader) {
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        );
      }
      const token = authHeader.replace("Bearer ", "");
      const {
        data: { user: tokenUser },
        error: tokenErr,
      } = await (await createServerSupabaseClient()).auth.getUser(token);
      if (tokenErr || !tokenUser) {
        return NextResponse.json(
          { error: "Invalid or expired token" },
          { status: 401 }
        );
      }
      user = tokenUser;
    }

    const supabase = await createServerSupabaseClient();

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== USER_ROLES.ADMIN) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    // Generate security statistics
    const stats = generateSecurityStats();

    return NextResponse.json(stats);
  } catch (error) {
    logger?.error(
      {
        error: {
          message: error?.message || String(error),
          stack: error?.stack,
        },
        component: "api",
        action: "security_stats",
        userId: user?.id || null,
        timestamp: new Date().toISOString(),
      },
      "Security stats API error"
    );

    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development"
            ? error?.message || String(error)
            : undefined,
      },
      { status: 500 }
    );
  }
}

/**
 * Generate comprehensive security statistics
 * @returns {Object} Security statistics
 */
function generateSecurityStats() {
  const trackerStats = globalRequestTracker.getStats();

  // Mock data - in production, pull from monitoring service
  const stats = {
    totalRequests: trackerStats.activeRequests + 15420,
    blockedRequests: trackerStats.blockedIPs * 5 + 23,
    activeSessions: 147,
    threatLevel: "LOW",
    rateLimits: {
      General: { current: 45, limit: 100 },
      Auth: { current: 12, limit: 20 },
      API: { current: 178, limit: 200 },
      Upload: { current: 3, limit: 10 },
    },
    blockedIPs: [
      {
        address: "192.168.1.100",
        reason: "Too many failed login attempts",
        timestamp: new Date().toISOString(),
        blockDuration: "1 hour",
      },
      {
        address: "10.0.0.50",
        reason: "Suspicious scanning activity",
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        blockDuration: "24 hours",
      },
    ],
    requestsPerHour: [
      { hour: "00:00", requests: 234 },
      { hour: "01:00", requests: 156 },
      { hour: "02:00", requests: 89 },
      { hour: "03:00", requests: 67 },
      { hour: "04:00", requests: 45 },
      { hour: "05:00", requests: 78 },
      { hour: "06:00", requests: 234 },
      { hour: "07:00", requests: 456 },
      { hour: "08:00", requests: 678 },
      { hour: "09:00", requests: 891 },
      { hour: "10:00", requests: 1023 },
      { hour: "11:00", requests: 1234 },
    ],
    topCountries: [
      { country: "United States", requests: 5432, percentage: 45.2 },
      { country: "Canada", requests: 2341, percentage: 19.5 },
      { country: "United Kingdom", requests: 1234, percentage: 10.3 },
      { country: "Australia", requests: 987, percentage: 8.2 },
      { country: "Germany", requests: 654, percentage: 5.4 },
    ],
    authenticationStats: {
      successfulLogins: 1234,
      failedLogins: 45,
      passwordResets: 23,
      newRegistrations: 67,
    },
    apiEndpointStats: [
      { endpoint: "/api/auth/login", requests: 456, avgResponseTime: 120 },
      { endpoint: "/api/listings", requests: 2341, avgResponseTime: 85 },
      { endpoint: "/api/shops", requests: 1234, avgResponseTime: 95 },
      { endpoint: "/api/verify-gender", requests: 89, avgResponseTime: 2500 },
    ],
  };

  // Determine threat level based on metrics
  if (stats.blockedRequests > 100) {
    stats.threatLevel = "HIGH";
  } else if (stats.blockedRequests > 50) {
    stats.threatLevel = "MEDIUM";
  }

  return stats;
}
