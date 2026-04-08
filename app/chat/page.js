"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useChatProtection } from "@/hooks/useRouteProtection";
import MobileWhatsAppChat from "@/components/chat/MobileWhatsAppChat";
import LoadingSpinner from "@/components/ui/loading-spinner";

// Chat content component
function ChatContent() {
  const router = useRouter();
  try {
    return (
      <div className="">
        <MobileWhatsAppChat />
      </div>
    );
  } catch (error) {
    console.error("Error rendering chat content:", error);
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Chat Temporarily Unavailable
          </h2>
          <p className="text-gray-600 mb-4">
            We're experiencing technical difficulties. Please try refreshing the
            page.
          </p>
          <button
            onClick={() => router.refresh()}
            className="bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }
}

/**
 * Chat Page Component
 * Direct access to chat without any authentication
 */
export default function ChatPage() {
  const router = useRouter();
  const { isAuthorized, isChecking, errorMessage } = useChatProtection();

  // Show subtle loading spinner
  if (isChecking) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" className="text-pink-600" />
        <p className="text-gray-600">Loading chat...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600 mb-4">
            {errorMessage || "You do not have permission to access chat."}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => window.history.back()}
              className="bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700"
            >
              Go Back
            </button>
            <button
              onClick={() => router.refresh()}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <ChatContent />;
}
