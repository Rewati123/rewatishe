"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";

const LayoutContext = createContext();

export function useLayout() {
  return useContext(LayoutContext);
}

// Define layout presets
const LAYOUT_PRESETS = {
  default: {
    showHeader: true,
    showFooter: true,
    showBottomNavbar: true,
    menuHeader: true, // Added menuHeader for default
  },
  cowork: {
    showHeader: true,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: true, // No menuHeader for cowork
  },
  vendor: {
    showHeader: true,
    useVendorHeader: true,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: false, // No menuHeader for vendor
    // Define all vendor routes and their corresponding titles
    routeTitles: {
      "/vendor/dashboard": "Dashboard",
      "/vendor/products": "Products",
      "/vendor/products/[id]": "Product Details",
      "/vendor/orders": "Orders",
      "/vendor/analytics": "Analytics",
      "/vendor/customers": "Customers",
      "/vendor/reviews": "Reviews",
      "/vendor/settings": "Settings",
      "/vendor/marketing-and-promotional": "Marketing",
      "/vendor/discounts": "Discounts",
      "/vendor/inventory": "Inventory Management",
      // Add more vendor routes as needed
    },
    defaultTitle: "Vendor Dashboard", // Fallback title
  },
  admin: {
    showHeader: false,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: false,
  },
  auth: {
    showHeader: false,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: false,
  },
  minimal: {
    showHeader: false,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: false,
  },
  community: {
    showHeader: false,
    showFooter: false,
    showBottomNavbar: false,
    menuHeader: false,
  },
  custom: {}, // Fully customizable
};

export default function LayoutProvider({ children, config = {} }) {
  const pathname = usePathname();

  // Get layout type from config or pathname
  const getLayoutType = () => {
    if (config.layoutType) return config.layoutType;

    if (pathname.startsWith("/vendor")) return "vendor";
    if (pathname.startsWith("/admin")) return "admin";
    if (pathname.startsWith("/auth")) return "auth";
    if (pathname.startsWith("/community")) return "community";
    if (pathname.startsWith("/co-work")) return "cowork";
    if (pathname.startsWith("/login") || pathname.startsWith("/register"))
      return "auth";
    return "default";
  };

  const layoutType = getLayoutType();
  const presetConfig = LAYOUT_PRESETS[layoutType] || LAYOUT_PRESETS.default;

  // Get the appropriate page title
  const getPageTitle = () => {
    // Use explicitly configured title if provided
    if (config.pageTitle) return config.pageTitle;

    // For vendor routes, try to match the current path
    if (layoutType === "vendor" && presetConfig.routeTitles) {
      // Enhanced matching for dynamic routes
      const routeEntries = Object.entries(presetConfig.routeTitles);
      let matchedTitle = null;
      let matchedLength = 0;
      for (const [route, title] of routeEntries) {
        // Convert [id] to a regex wildcard
        const routeRegex = new RegExp(
          "^" + route.replace(/\[.*?\]/g, "[^/]+") + "$",
        );
        if (routeRegex.test(pathname) && route.length > matchedLength) {
          matchedTitle = title;
          matchedLength = route.length;
        }
      }
      if (matchedTitle) return matchedTitle;
      return presetConfig.defaultTitle;
    }

    // Fallback to empty string or configure other layout types as needed
    return "";
  };

  // Merge configurations (custom config overrides preset)
  const layoutConfig = {
    layoutType,
    pageTitle: getPageTitle(),
    ...presetConfig,
    ...config,
  };

  return (
    <LayoutContext.Provider value={layoutConfig}>
      {children}
    </LayoutContext.Provider>
  );
}
