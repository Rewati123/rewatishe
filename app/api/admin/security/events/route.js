/**
 * 🛡️ Admin Security Events API
 *
 * API endpoint for retrieving security events
 * Admin access only
 */

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireServerAuth,
} from "@/lib/supabase-server";
import { USER_ROLES } from "@/lib/constants";
import { logger } from "@/lib/log/logger";

// In-memory storage for security events (in production, use a database)
let securityEvents = [
  {
    id: 1,
    type: "RATE_LIMIT_EXCEEDED",
    description: "Client exceeded rate limit for authentication endpoints",
    ip: "192.168.1.100",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    severity: "MEDIUM",
    pathname: "/api/auth/login",
  },
  {
    id: 2,
    type: "ACCESS_DENIED",
    description: "Unauthorized access attempt to admin panel",
    ip: "10.0.0.50",
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    severity: "HIGH",
    pathname: "/admin/users",
  },
  {
    id: 3,
    type: "SUSPICIOUS_ACTIVITY",
    description: "Rapid requests to multiple endpoints detected",
    ip: "172.16.0.25",
    userAgent: "curl/7.68.0",
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    severity: "HIGH",
    pathname: "/api/listings",
  },
  {
    id: 4,
    type: "BRUTE_FORCE_ATTEMPT",
    description: "Multiple failed login attempts detected",
    ip: "203.0.113.5",
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    severity: "CRITICAL",
    pathname: "/auth/login",
  },
  {
    id: 5,
    type: "VERIFICATION_REQUIRED",
    description:
      "User attempted to access vendor features without verification",
    ip: "192.168.1.200",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)",
    timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    severity: "LOW",
    pathname: "/create-listing",
  },
];

export async function GET(request) {
  try {
    // Verify admin authentication (cookie session or bearer token)
    let user = null;
    try {
      user = await requireServerAuth();
    } catch (e) {
      // no cookie session
    }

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

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit")) || 50;
    const severity = searchParams.get("severity");
    const type = searchParams.get("type");

    // Filter events
    let filteredEvents = [...securityEvents];

    if (severity) {
      filteredEvents = filteredEvents.filter(
        (event) => event.severity === severity
      );
    }

    if (type) {
      filteredEvents = filteredEvents.filter((event) => event.type === type);
    }

    // Sort by timestamp (newest first) and limit
    filteredEvents = filteredEvents
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);

    return NextResponse.json(filteredEvents);
  } catch (error) {
    logger?.error(
      {
        error: {
          message: error?.message || String(error),
          stack: error?.stack,
        },
        component: "api",
        action: "security_events_get",
        timestamp: new Date().toISOString(),
      },
      "Security events API error"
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

export async function POST(request) {
  try {
    // Verify admin authentication (cookie session or bearer token)
    let user = null;
    try {
      user = await requireServerAuth();
    } catch (e) {
      // no cookie session
    }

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

    const body = await request.json();
    const { action, eventId, ip } = body;

    if (action === "dismiss" && eventId) {
      // Remove event from list
      securityEvents = securityEvents.filter((event) => event.id !== eventId);
      return NextResponse.json({ success: true, message: "Event dismissed" });
    }

    if (action === "unblock_ip" && ip) {
      // In production, implement IP unblocking logic
      logger?.info(
        {
          component: "api",
          action: "unblock_ip",
          adminUserId: user.id,
          targetIp: ip,
          timestamp: new Date().toISOString(),
        },
        `Admin ${user.id} unblocked IP: ${ip}`
      );

      return NextResponse.json({
        success: true,
        message: `IP ${ip} unblocked`,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    logger?.error(
      {
        error: {
          message: error?.message || String(error),
          stack: error?.stack,
        },
        component: "api",
        action: "security_events_post",
        timestamp: new Date().toISOString(),
      },
      "Security events API error"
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
 * Add a new security event (called by middleware)
 * @param {Object} event - Security event data
 */
export function addSecurityEvent(event) {
  const newEvent = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    ...event,
  };

  securityEvents.unshift(newEvent);

  // Keep only last 1000 events in memory
  if (securityEvents.length > 1000) {
    securityEvents = securityEvents.slice(0, 1000);
  }

  // In production, save to database
  logger?.info(
    {
      component: "security",
      action: "event_logged",
      eventType: newEvent.type,
      eventId: newEvent.id,
      ip: newEvent.ip,
      severity: newEvent.severity,
      timestamp: new Date().toISOString(),
    },
    `🔒 Security event logged: ${newEvent.type}`
  );
}
