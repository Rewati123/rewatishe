// components/ClientLayout.js
"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import RouteAuthGuard from "@/components/auth/RouteAuthGuard";
import { intelligentPreloader } from "@/lib/performance/preloader";
import GenderVerificationWrapper from "@/components/GenderVerificationWrapper";
import ProfileCompletionWrapper from "@/components/profile-completion-wrapper";
import RealtimeProvider from "@/components/providers/realtime-provider";

export default function ClientLayout({ children }) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Routes where GenderVerificationWrapper should not be shown
  const excludeGenderVerificationRoutes = ["/sellerlanding", "/buyerlanding"];
  // Also skip gender verification wrapper for public post pages
  const isPublicPostPage = pathname?.startsWith("/community/post/");
  const shouldShowGenderVerification =
    !isPublicPostPage && !excludeGenderVerificationRoutes.includes(pathname);

  useEffect(() => {
    setMounted(true);

    // Initialize performance optimizations
    if (typeof window !== "undefined") {
      intelligentPreloader.init();
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const onUnhandledRejection = (e) => {
      const msg = e?.reason?.message || e?.reason || "";
      const name = e?.reason?.name || "";
      const stack = e?.reason?.stack || "";
      const combined = `${stack}\n${msg}`;
      const isHmr =
        /hot-reloader|react-refresh|webpack-hmr|:\d{4,5}\/\?reload|Failed to fetch RSC payload|fetch-server-response|fullstory|fs\.js/i.test(
          combined
        );
      const isJsonError = /Unexpected end of JSON input|JSON\.parse/i.test(msg);

      // Handle chunk load errors
      if (
        !isHmr &&
        (/ChunkLoadError|Loading chunk/i.test(msg) ||
          /ChunkLoadError/i.test(name))
      ) {
        console.warn("Chunk load error detected, refreshing page");
        router.refresh();
        return;
      }

      // Silently handle JSON parsing errors
      if (isJsonError && !isHmr) {
        console.warn("JSON parsing error handled silently:", msg);
        return;
      }
    };

    const onError = (e) => {
      const msg = e?.message || "";
      const isHmr =
        /hot-reloader|react-refresh|webpack-hmr|:\d{4,5}\/\?reload|Failed to fetch RSC payload|fetch-server-response|fullstory|fs\.js/i.test(
          msg
        );
      const isJsonError = /Unexpected end of JSON input|JSON\.parse/i.test(msg);

      if (!isHmr && /ChunkLoadError|Loading chunk/i.test(msg)) {
        console.warn("Chunk load error detected, refreshing page");
        router.refresh();
        return;
      }

      // Silently handle JSON parsing errors
      if (isJsonError && !isHmr) {
        console.warn("JSON parsing error handled silently:", msg);
        return;
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("unhandledrejection", onUnhandledRejection);
      window.addEventListener("error", onError);

      return () => {
        window.removeEventListener("unhandledrejection", onUnhandledRejection);
        window.removeEventListener("error", onError);
      };
    }
  }, [mounted, router]);

  // Debug logging
  useEffect(() => {
    console.log("[ClientLayout] Debug State:", {
      mounted,
      timestamp: new Date().toISOString(),
    });

    if (mounted) {
      console.log(
        "[ClientLayout] ✅ Client mounted - wrappers should load now"
      );
    }
  }, [mounted]);

  // Always render the same structure to prevent hydration mismatch
  return (
    <RouteAuthGuard>
      {mounted ? (
        <>
          <div style={{ display: "none" }}>
            [ClientLayout] Rendering wrappers at {new Date().toISOString()}
          </div>
          {shouldShowGenderVerification ? (
            <GenderVerificationWrapper>
              <ProfileCompletionWrapper>
                <RealtimeProvider>{children}</RealtimeProvider>
              </ProfileCompletionWrapper>
            </GenderVerificationWrapper>
          ) : (
            <ProfileCompletionWrapper>
              <RealtimeProvider>{children}</RealtimeProvider>
            </ProfileCompletionWrapper>
          )}
        </>
      ) : (
        children
      )}
    </RouteAuthGuard>
  );
}
