"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import useAuthStore from "@/stores/authStore";

/**
 * Authentication Provider Component
 * Optimized for immediate auth initialization
 */
export default function AuthProvider({ children }) {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const hasInitialized = useRef(false);

  // Initialize auth after React commits the tree — avoids calling set() during
  // the render phase which triggers Zustand's "getSnapshot should be cached"
  // warning in useSyncExternalStore subscribers (e.g. OneSignalProvider).
  useLayoutEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      initializeAuth();
    }
  }, []);

  return <>{children}</>;
}
