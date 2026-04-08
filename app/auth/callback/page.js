"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import useAuthStore from "@/stores/authStore";

function sanitizeRedirectPath(target) {
  if (!target || typeof target !== "string") return "/";

  const trimmedTarget = target.trim();
  if (!trimmedTarget) return "/";

  if (trimmedTarget.startsWith("/") && !trimmedTarget.startsWith("//")) {
    return trimmedTarget;
  }

  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(trimmedTarget, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      return "/";
    }
  }

  return "/";
}

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser, setSession, initializeAuth, redirectUrl, setRedirectUrl } =
    useAuthStore();
  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Get redirect URL from query params
        const redirectTo = sanitizeRedirectPath(
          searchParams?.get("redirectTo") || redirectUrl || "/",
        );
        // Debug: log current URL so we can inspect query/hash returned by provider
        try {
          console.log("Auth callback URL:", window.location.href);
        } catch (e) {}

        // Get the session from the URL fragments (supabase will detect and exchange if configured)
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("Auth callback error:", error);
          router.push("/");
          return;
        }

        console.log("supabase.getSession() ->", {
          session: data?.session,
          error,
        });

        if (data.session) {
          // Update auth store
          setUser(data.session.user);
          setSession(data.session);

          // Initialize auth to get profile
          await initializeAuth();

          // Cleanup stored redirect once consumed
          setRedirectUrl(null);

          // Redirect to the original page or home
          console.log("🔄 Redirecting to:", redirectTo);
          router.push(redirectTo);
        } else {
          // No session found, redirect to home
          router.push("/");
        }
      } catch (error) {
        console.error("Auth callback error:", error);
        router.push("/");
      }
    };

    handleAuthCallback();
  }, [
    router,
    searchParams,
    setUser,
    setSession,
    initializeAuth,
    redirectUrl,
    setRedirectUrl,
  ]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          Processing authentication...
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
