"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton({ onLogout, className = "" }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      // Clear local storage
      localStorage.removeItem("userToken");
      localStorage.removeItem("userData");
      localStorage.removeItem("isAuthenticated");

      // Clear session storage
      sessionStorage.clear();

      // Clear Supabase auth cookies (include Secure flag on HTTPS)
      try {
        const isSecure =
          typeof window !== "undefined" &&
          window.location.protocol === "https:";

        const expires =
          "; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax" +
          (isSecure ? "; Secure" : "");

        // Try to remove project-specific cookie if possible
        const projectRef =
          typeof process !== "undefined" && process.env.NEXT_PUBLIC_SUPABASE_URL
            ? process.env.NEXT_PUBLIC_SUPABASE_URL.match(
                /https:\/\/([a-z0-9]+)\.supabase\.co/
              )?.[1]
            : null;

        const cookiesToClear = [];
        if (projectRef) cookiesToClear.push(`sb-${projectRef}-auth-token`);
        cookiesToClear.push(
          "sb-access-token",
          "sb-refresh-token",
          "sb-user-data",
          "sb-session-timestamp",
          "supabase-auth-token",
          "supabase-refresh-token"
        );

        cookiesToClear.forEach((name) => {
          try {
            document.cookie = `${name}=${expires}`;
          } catch (e) {
            // Continue trying other cookies
            console.warn("Failed to clear cookie", name, e);
          }
        });

        console.log("🗑️ Cleared all auth cookies and storage");
      } catch (cookieError) {
        console.warn("Error while clearing cookies:", cookieError);
      }

      // Call the logout API if provided, but don't let it hang forever
      if (onLogout) {
        const waitWithTimeout = (p, ms) =>
          Promise.race([
            p,
            new Promise((resolve) =>
              setTimeout(() => resolve({ timeout: true }), ms)
            ),
          ]);

        try {
          // Wait up to 5 seconds for signOut to complete; continue anyway
          const res = await waitWithTimeout(onLogout(), 5000);
          if (res && res.timeout) {
            console.warn("onLogout() timed out after 5s, continuing cleanup");
          }
        } catch (onLogoutError) {
          console.warn(
            "onLogout() threw an error, continuing cleanup:",
            onLogoutError
          );
        }
      }

      // Call server logout endpoint to clear HttpOnly cookies (best-effort, with timeout)
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);

        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
        })
          .catch((e) => {
            // ignore fetch errors (timeout or network) — we still want to navigate away
            console.warn(
              "Server logout request failed or timed out",
              e?.message || e
            );
          })
          .finally(() => clearTimeout(timeout));
      } catch (e) {
        console.warn("Failed to call server logout endpoint", e?.message || e);
      }

      // Force a full navigation to the home page so middleware/SSR re-evaluates unauthenticated state
      try {
        router.replace("/");
        router.refresh();
      } catch (navErr) {
        console.warn("Failed to force navigation after logout", navErr);
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoggingOut}
      className={`inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${className}`}
    >
      {isLoggingOut ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
          <span>Logging out...</span>
        </>
      ) : (
        <>
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </>
      )}
    </button>
  );
}
