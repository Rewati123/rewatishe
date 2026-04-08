"use client";

import { ChevronDown } from 'lucide-react';

export default function ScrollToBottomButton({ onClick }) {
  return (
    <div className="absolute bottom-20 right-4 z-10">
      <button
        onClick={onClick}
        className="bg-white hover:bg-gray-50 text-gray-700 p-2 rounded-full shadow-lg border border-gray-200 transition-colors"
        title="Scroll to bottom"
      >
        <ChevronDown className="w-5 h-5" />
      </button>
    </div>
  );
}