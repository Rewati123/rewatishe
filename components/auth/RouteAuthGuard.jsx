"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import useAuthStore from "@/stores/authStore";

/**
 * RouteAuthGuard
 * Forces authentication for protected route prefixes by opening the global auth modal.
 * Blocks access to protected content until the user signs in.
 */
export default function RouteAuthGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { 
    isAuthenticated, 
    isLoading, 
    isInitializing,
    hasInitialized,
    setShowLoginModal, 
    setRedirectUrl, 
    showLoginModal 
  } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [authCheckComplete, setAuthCheckComplete] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const isProtected = useMemo(() => {
    if (!pathname) return false;
    // Public sub-paths that must be accessible without login
    const publicPrefixes = ["/community/post"];
    if (publicPrefixes.some((p) => pathname.startsWith(p))) return false;
    // Protect community, chat and vendor routes. Shop pages are public.
    const protectedPrefixes = [ "/chat", "/vendor"];
    return protectedPrefixes.some((p) => pathname.startsWith(p));
  }, [pathname]);

  // Wait for auth initialization to complete before making decisions
  useEffect(() => {
    if (hasInitialized && !isLoading && !isInitializing) {
      setAuthCheckComplete(true);
    }
  }, [hasInitialized, isLoading, isInitializing]);

  useEffect(() => {
    if (!isProtected) return;
    if (!authCheckComplete) return; // Wait for auth check to complete
    
    if (!isAuthenticated) {
      setRedirectUrl(pathname || "/");
      setShowLoginModal(true);
    }
  }, [isProtected, isAuthenticated, authCheckComplete, pathname, setRedirectUrl, setShowLoginModal]);

  // If user closes the auth modal without logging in on a protected route, redirect to home
  useEffect(() => {
    if (!isProtected) return;
    if (!authCheckComplete) return;
    
    if (!isAuthenticated && showLoginModal === false) {
      setRedirectUrl(null);
      router.replace("/");
    }
  }, [isProtected, isAuthenticated, authCheckComplete, showLoginModal, router, setRedirectUrl]);

  // Always render children on server to prevent hydration mismatch
  if (!mounted) {
    return children;
  }

  // Show loading state while auth is being checked
  if (isProtected && !authCheckComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (isProtected && authCheckComplete && !isAuthenticated) {
    // Prevent access to protected content until auth is completed or redirected
    return null;
  }

  return children;
}
