"use client";

import { memo } from "react";
import { X, AlertTriangle } from "lucide-react";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { Button } from "@/components/ui/button";

function GenderDeniedModal({ isOpen, onClose, onOpenGenderVerification }) {
  const isMobile = useIsMobile();

  if (!isOpen) return null;

  const handleVerify = () => {
    // Simply call the callback provided by the wrapper component
    if (typeof onOpenGenderVerification === "function") {
      onOpenGenderVerification();
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-black/50 flex items-center justify-center ${
        isMobile ? "p-0" : "p-4"
      } z-[60]`}
    >
      <div
        className={`bg-white ${
          isMobile
            ? "w-full h-full rounded-none"
            : "rounded-lg w-full max-w-md shadow-lg"
        }`}
      >
        {/* Header */}
        <div
          className={`bg-red-50 border-b border-red-200 ${
            isMobile ? "p-4" : "p-6"
          } ${isMobile ? "rounded-none" : "rounded-t-lg"}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-red-100 rounded-full p-2">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h2
                  className={`${
                    isMobile ? "text-lg" : "text-xl"
                  } font-semibold text-red-900`}
                >
                  Access Restricted
                </h2>
                <p
                  className={`${isMobile ? "text-xs" : "text-sm"} text-red-700`}
                >
                  You are not allowed to access this feature.
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-red-400 hover:text-red-600"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div
          className={`${isMobile ? "p-4" : "p-6"} overflow-y-auto`}
          style={isMobile ? { maxHeight: "calc(100vh - 200px)" } : {}}
        >
          <div className="text-center space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h3
                className={`${
                  isMobile ? "text-base" : "text-lg"
                } font-medium text-amber-900 mb-2`}
              >
                This platform is for women
              </h3>
              <p className="text-amber-800">
                Our marketplace and community is specifically designed to
                support women entrepreneurs and business owners. You have
                limited access to certain features.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">
                What you can still do:
              </h4>
              <ul className="text-sm text-blue-800 space-y-1 text-left">
                <li>• Browse and purchase products</li>
                <li>• Support women-owned businesses</li>
                <li>• Access educational content</li>
              </ul>
            </div>

            <p className="text-sm text-gray-600">
              Thank you for understanding and supporting women in business.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`bg-gray-50 ${isMobile ? "px-4 py-3" : "px-6 py-4"} ${
            isMobile ? "rounded-none" : "rounded-b-lg"
          } space-y-2`}
        >
          <Button
            onClick={handleVerify}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white"
          >
            Verify yourself
          </Button>
          <Button
            variant="secondary"
            onClick={onClose}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white"
          >
            I Understand
          </Button>
        </div>
      </div>
    </div>
  );
}

export default memo(GenderDeniedModal);
