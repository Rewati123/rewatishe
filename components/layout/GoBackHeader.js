"use client";

import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const getPageTitle = (pathname) => {
  if (pathname.startsWith("/profile")) return "Profile";
  if (pathname.startsWith("/settings")) return "Settings";
  if (pathname.startsWith("/notifications")) return "Notifications";
  if (pathname.startsWith("/jobs")) return "Jobs";
  if (pathname.startsWith("/business")) return "Business";
  if (pathname.startsWith("/post")) return "Post";
  if (pathname.startsWith("/payments")) return "Payments";
  return "";
};

const GoBackHeader = ({ title, fallbackUrl = "/", className }) => {
  const router = useRouter();
  const pathname = usePathname();
  const pageTitle = title || getPageTitle(pathname);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackUrl);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b bg-background ${className || ""}`}
    >
      <div className="flex h-14 items-center px-4 gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-6 w-6" />
          Back
        </Button>
        {pageTitle && (
          <h1 className="text-lg font-semibold truncate">{pageTitle}</h1>
        )}
      </div>
    </header>
  );
};

export default GoBackHeader;
