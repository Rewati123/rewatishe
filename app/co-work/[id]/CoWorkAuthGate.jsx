"use client";

import { useEffect } from "react";
import useAuthStore from "@/stores/authStore";

export default function CoWorkAuthGate({ redirectPath }) {
  const { setShowLoginModal, setRedirectUrl } = useAuthStore();

  useEffect(() => {
    setRedirectUrl(redirectPath || "/");
    setShowLoginModal(true);
  }, [redirectPath, setRedirectUrl, setShowLoginModal]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center max-w-md">
        <div className="w-10 h-10 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Login Required</h1>
        <p className="text-sm text-gray-600">
          Please log in to join this co-work room.
        </p>
      </div>
    </div>
  );
}
