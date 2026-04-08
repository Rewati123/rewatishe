import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

const COOKIE_EXPIRES = "Thu, 01 Jan 1970 00:00:00 GMT";

// Returns an array of Set-Cookie header strings to clear auth cookies
const buildClearCookies = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const projectRefMatch = supabaseUrl.match(
    /https:\/\/([a-z0-9]+)\.supabase\.co/
  );
  const projectRef = projectRefMatch?.[1];

  const cookieBaseOptions = `; Path=/; Expires=${COOKIE_EXPIRES}; HttpOnly; SameSite=Lax; Secure`;

  const cookies = [];

  if (projectRef) {
    cookies.push(`sb-${projectRef}-auth-token=; ${cookieBaseOptions}`);
    cookies.push(`sb-${projectRef}-refresh-token=; ${cookieBaseOptions}`);
    cookies.push(
      `sb-${projectRef}-auth-token-code-verifier=; ${cookieBaseOptions}`
    );
  }

  // Generic cookie names used in client utilities
  const generic = [
    "sb-access-token",
    "sb-refresh-token",
    "sb-user-data",
    "sb-session-timestamp",
    "supabase-auth-token",
    "supabase-refresh-token",
  ];

  generic.forEach((name) => cookies.push(`${name}=; ${cookieBaseOptions}`));

  return cookies;
};

export async function POST(req) {
  try {
    // If we have a supabase admin client, try to revoke the user session from server-side
    // Expect client to send nothing; we operate based on cookies included in the request
    try {
      const cookies = req.headers.get("cookie") || "";
      // If cookies contain a supabase session token, attempt to revoke it
      // Note: supabaseAdmin may be a disabled client if SERVICE_ROLE_KEY is missing
      if (
        supabaseAdmin &&
        typeof supabaseAdmin.auth?.admin?.revokeRefreshToken === "function"
      ) {
        // Attempt to extract refresh token from known cookie names
        const match =
          cookies.match(/sb-refresh-token=([^;]+)/) ||
          cookies.match(/supabase-refresh-token=([^;]+)/);
        const refreshToken = match ? decodeURIComponent(match[1]) : null;
        if (refreshToken) {
          // revokeRefreshToken expects a refresh token
          await supabaseAdmin.auth.admin.revokeRefreshToken(refreshToken);
        }
      }
    } catch (e) {
      // non-fatal: log and continue to clear cookies
      console.warn(
        "Server logout: failed to revoke refresh token",
        e?.message || e
      );
    }

    const headers = new Headers();
    const clearCookies = buildClearCookies();
    clearCookies.forEach((c) => headers.append("Set-Cookie", c));

    // Also include a small JSON response for client-side handling
    return new NextResponse(JSON.stringify({ success: true }), {
      status: 200,
      headers: Object.fromEntries(headers.entries()),
    });
  } catch (err) {
    return new NextResponse(
      JSON.stringify({ success: false, error: err?.message || "unknown" }),
      { status: 500 }
    );
  }
}
