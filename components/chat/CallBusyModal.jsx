"use client";

import { useEffect } from 'react';
import { PhoneOff, Clock } from 'lucide-react';

export default function CallBusyModal({ isOpen, onClose, participantName }) {
  // Auto-close after 3 seconds
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-sm mx-auto text-center shadow-2xl animate-fade-in">
        {/* Busy Icon */}
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto mb-4 bg-orange-100 rounded-full flex items-center justify-center">
            <Clock className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        {/* Message */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            User is Busy
          </h2>
          <p className="text-gray-600">
            {participantName || 'The user'} is currently on another call.
            Please try again later.
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-lg transition-colors font-medium"
        >
          OK
        </button>
      </div>
    </div>
  );
}
