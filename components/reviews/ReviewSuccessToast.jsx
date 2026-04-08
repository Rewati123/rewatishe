"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";

export default function ReviewSuccessToast({ message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-up z-50">
      <Check className="w-5 h-5" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}