"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import { useLayout } from "@/components/layout/LayoutProvider";
import { useState, useEffect } from "react";

const ConditionalFooter = () => {
  const pathname = usePathname();
  const layout = useLayout();
  const [showFooter, setShowFooter] = useState(false); // Start with false

  useEffect(() => {
    // Client-side only logic
    if (layout && layout.showFooter === false) {
      setShowFooter(false);
      return;
    }

    const hideFooterPaths = [
      "/admin",
      "/chat",
      "/checkout",
      "/oauth",
      "/auth",
      "/meeting",
      "/co-work",
    ];

    const hideFooterExactPaths = [
      "/create-listing",
      "/create-shop",
      "/curate-shop",
    ];

    const shouldHideFooter =
      hideFooterPaths.some((path) => pathname?.startsWith(path)) ||
      hideFooterExactPaths.includes(pathname);

    setShowFooter(!shouldHideFooter);
  }, [pathname, layout]);

  // Server render के लिए null return करें
  if (showFooter === false) {
    return null;
  }

  return (
    <div className="w-full hidden lg:block">
      <Footer />
    </div>
  );
};

export default ConditionalFooter;
