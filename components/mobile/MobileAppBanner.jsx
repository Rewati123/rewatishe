"use client";

import { useState, useEffect } from "react";
import { X, Smartphone } from "lucide-react";
import {
  detectMobileDevice,
  openAppOrStore,
  isAppBannerDismissed,
  dismissAppBanner,
  getAppStoreUrls,
  openAndroidStore,
  openIOSAppStore,
  isAutoOpenAllowed,
  markAutoOpenAttempt,
} from "@/lib/utils/mobile-detection";
import { MOBILE_APP_CONFIG, shouldShowBanner } from "@/config/mobile-app.config";

/**
 * Smart App Banner Component
 * 
 * Displays a banner on mobile devices that:
 * 1. Attempts to open the installed app
 * 2. If app not installed, shows download options
 * 3. Can be dismissed by user (persists for 7 days)
 */
export default function MobileAppBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [appInstallCheckDone, setAppInstallCheckDone] = useState(false);

  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    // Detect device first
    const device = detectMobileDevice();
    setDeviceInfo(device);

    // Check if user has dismissed banner
    if (isAppBannerDismissed()) {
      return;
    }

    const autoOpenEnabled = MOBILE_APP_CONFIG.detection.autoOpen;
    const shouldAutoOpen =
      autoOpenEnabled &&
      shouldShowBanner(device) &&
      device.isMobilePhone &&
      (device.os === "android" || device.os === "ios") &&
      isAutoOpenAllowed();

    if (shouldAutoOpen) {
      const delay = MOBILE_APP_CONFIG.detection.autoOpenDelay || 400;
      const timer = setTimeout(async () => {
        markAutoOpenAttempt();
        setIsLoading(true);

        try {
          await openAppOrStore({
            path: window.location.pathname,
            os: device.os,
            onAppOpened: () => {
              setIsLoading(false);
              handleDismiss();
            },
            onAppNotInstalled: () => {
              if (device.os === "ios") {
                setAppInstallCheckDone(true);
                setIsLoading(false);
                if (!MOBILE_APP_CONFIG.detection.skipBanner) {
                  setIsVisible(true);
                }
              }
            },
          });

          if (device.os === "android") {
            setTimeout(() => {
              setIsLoading(false);
              handleDismiss();
            }, 900);
          }
        } catch (error) {
          setIsLoading(false);
          setAppInstallCheckDone(true);
          if (!MOBILE_APP_CONFIG.detection.skipBanner) {
            setIsVisible(true);
          }
        }
      }, delay);

      return () => clearTimeout(timer);
    }

    // Fallback behavior: show banner when auto-open is disabled or not applicable
    if (shouldShowBanner(device) && !MOBILE_APP_CONFIG.detection.skipBanner) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, MOBILE_APP_CONFIG.banner.displayDelay);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleOpenApp = async () => {
    if (!deviceInfo || isLoading) return;

    setIsLoading(true);

    try {
      const currentPath = window.location.pathname;

      // For iOS, check if we should try to open the app or just show store
      // If user has already tried and app isn't installed, go straight to store
      if (deviceInfo.os === "ios" && appInstallCheckDone) {
        handleDownload();
        return;
      }

      await openAppOrStore({
        path: currentPath,
        os: deviceInfo.os,
        onAppOpened: () => {
          console.log("App opened successfully");
          handleDismiss();
        },
        onAppNotInstalled: () => {
          console.log("App not installed, showing download option");
          // For iOS, show the download button
          if (deviceInfo.os === "ios") {
            setAppInstallCheckDone(true);
            setIsLoading(false);
          }
        },
      });
      
      // For Android, Intent URL handles everything automatically
      // Dismiss banner after a short delay
      if (deviceInfo.os === "android") {
        setTimeout(() => {
          handleDismiss();
        }, 1000);
      }
    } catch (error) {
      console.error("Error opening app:", error);
      setAppInstallCheckDone(true);
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (deviceInfo.os === "ios") {
      // Use itms-apps:// scheme to open App Store app directly (not Safari)
      openIOSAppStore();
    } else if (deviceInfo.os === "android") {
      // Use market:// scheme to open Play Store app directly (not web)
      openAndroidStore();
    }

    // Dismiss banner after clicking download
    setTimeout(() => handleDismiss(), 500);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    dismissAppBanner();
  };

  // Don't render anything if not visible or no device info
  if (!isVisible || !deviceInfo) {
    return null;
  }

  const storeUrls = getAppStoreUrls();
  const storeName = deviceInfo.os === "ios" ? "App Store" : "Play Store";
  const storeUrl = deviceInfo.os === "ios" ? storeUrls.ios : storeUrls.android;
  const appName = MOBILE_APP_CONFIG.app.name;

  return (
    <>
      <div 
        className="fixed left-0 right-0 z-[9999] bg-gradient-to-r from-pink-600 via-pink-700 to-pink-800 text-white shadow-lg animate-slide-down"
        style={{ 
          top: MOBILE_APP_CONFIG.banner.position === 'top' ? '0' : 'auto',
          bottom: MOBILE_APP_CONFIG.banner.position === 'bottom' ? '0' : 'auto',
          writingMode: 'horizontal-tb'
        }}
      >
        <div className="w-full max-w-7xl mx-auto px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex flex-row items-center justify-between gap-2 sm:gap-3">
            {/* App Icon & Text */}
            <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 overflow-hidden">
              <div className="flex-shrink-0 bg-white/10 p-1.5 sm:p-2 rounded-lg backdrop-blur-sm">
                <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              
              <div className="flex-1 min-w-0 overflow-hidden" style={{ writingMode: 'horizontal-tb' }}>
                <h3 className="font-semibold text-xs sm:text-sm leading-tight truncate whitespace-nowrap" style={{ writingMode: 'horizontal-tb' }}>
                  {appName} App
                </h3>
                <p className="text-[10px] sm:text-xs text-pink-100 leading-tight mt-0.5 truncate whitespace-nowrap" style={{ writingMode: 'horizontal-tb' }}>
                  {MOBILE_APP_CONFIG.app.description}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-row items-center gap-1.5 sm:gap-2 flex-shrink-0">
              <button
                onClick={appInstallCheckDone ? handleDownload : handleOpenApp}
                disabled={isLoading}
                className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-white text-pink-600 rounded-lg font-semibold text-[11px] sm:text-sm hover:bg-pink-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-md hover:shadow-lg"
                style={{ writingMode: 'horizontal-tb' }}
              >
                {isLoading 
                  ? "Opening..." 
                  : appInstallCheckDone 
                    ? `Get from ${storeName}` 
                    : "Open App"
                }
              </button>

              {/* Close Button */}
              <button
                onClick={handleDismiss}
                className="p-1 sm:p-1.5 hover:bg-pink-700/50 rounded-lg transition-colors flex-shrink-0"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="h-0.5 bg-white/20">
          <div className="h-full bg-white/40 w-full animate-pulse"></div>
        </div>
      </div>

      {/* Animation styles */}
      <style jsx>{`
        @keyframes slide-down {
          from {
            transform: translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
      `}</style>
    </>
  );
}

/**
 * Alternative Minimal Banner Component
 * Smaller, less intrusive version
 */
export function MobileAppBannerMinimal() {
  const [isVisible, setIsVisible] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isAppBannerDismissed()) return;

    const device = detectMobileDevice();
    setDeviceInfo(device);

    if (device.isMobilePhone) {
      setTimeout(() => setIsVisible(true), 1000);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    dismissAppBanner();
  };

  const handleViewInApp = () => {
    if (!deviceInfo) return;

    // Open App Store or Play Store APP directly (not web store)
    if (deviceInfo.os === "ios") {
      openIOSAppStore();
    } else if (deviceInfo.os === "android") {
      openAndroidStore();
    }
    handleDismiss();
  };

  if (!isVisible || !deviceInfo) return null;

  return (
    <>
      <div 
        className="fixed bottom-20 left-4 right-4 z-[9999] bg-white rounded-xl shadow-2xl border border-gray-200 animate-slide-up max-w-md mx-auto"
        style={{ writingMode: 'horizontal-tb' }}
      >
        <div className="flex flex-row items-center justify-between p-3 sm:p-4 gap-3">
          <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 overflow-hidden">
            <div className="flex-shrink-0 bg-pink-100 p-2 rounded-lg">
              <Smartphone className="w-5 h-5 text-pink-600" />
            </div>
            <div className="flex-1 min-w-0 overflow-hidden" style={{ writingMode: 'horizontal-tb' }}>
              <p className="text-sm font-semibold text-gray-900 truncate whitespace-nowrap" style={{ writingMode: 'horizontal-tb' }}>
                Get the SHEconomy App
              </p>
              <p className="text-xs text-gray-600 truncate whitespace-nowrap" style={{ writingMode: 'horizontal-tb' }}>
                For a better experience
              </p>
            </div>
          </div>

          <div className="flex flex-row items-center gap-2 flex-shrink-0">
            <button
              onClick={handleViewInApp}
              className="px-3 py-1.5 sm:px-4 sm:py-2 bg-pink-600 text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-pink-700 transition-all whitespace-nowrap shadow-md hover:shadow-lg"
              style={{ writingMode: 'horizontal-tb' }}
            >
              Get App
            </button>
            <button
              onClick={handleDismiss}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
