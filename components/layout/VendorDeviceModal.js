"use client";

import { useEffect, useState } from "react";

export default function VendorDeviceModal() {
  const STORAGE_KEY = "vendor_device_modal_hidden_v1";
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const hidden = localStorage.getItem(STORAGE_KEY);
      if (hidden === "true") return;

      // Consider tablet/phone if viewport width is <= 1024
      const shouldShow = window.innerWidth <= 1024;
      if (shouldShow) setIsOpen(true);
    } catch (e) {
      // ignore
    }
  }, []);

  const closeAndRemember = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch (e) {}
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={closeAndRemember}
        aria-hidden
      />

      <div className="relative bg-white rounded-lg shadow-lg max-w-md w-full mx-4 p-6 z-10">
        <button
          aria-label="Close"
          onClick={closeAndRemember}
          className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>

        <h3 className="text-lg font-semibold mb-2">Better on Desktop</h3>
        <p className="text-sm text-gray-600 mb-4">
          The vendor dashboard is optimized for desktop for the best experience.
          For complex tasks (managing listings, analytics, or bulk edits) we
          recommend using a desktop or larger screen.
        </p>

        <div className="flex justify-end gap-2">
          <button
            onClick={closeAndRemember}
            className="px-3 py-2 rounded-md bg-gray-100 text-gray-800"
          >
            Okay, got it
          </button>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              closeAndRemember();
            }}
            className="px-3 py-2 rounded-md bg-pink-600 text-white"
          >
            Open on Desktop
          </a>
        </div>
      </div>
    </div>
  );
}
