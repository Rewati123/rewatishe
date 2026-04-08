"use client";

import { useState, useEffect } from 'react';
import { MessageCircle, X } from 'lucide-react';
import EnhancedAIChat from './EnhancedAIChat';
import useAuthStore from '@/stores/authStore';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { user } = useAuthStore();

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);

    // Listen for custom event to open chat widget
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener('openChatWidget', handleOpenChat);

    return () => window.removeEventListener('openChatWidget', handleOpenChat);
  }, []);

  const getUserType = () => {
    if (user?.role === 'admin') return 'admin';
    if (user?.role === 'vendor') return 'vendor';
    return 'customer';
  };

  // Don't render until mounted to prevent hydration issues
  if (!mounted) {
    return null;
  }

  return (
    <>
      {/* Chat Toggle Button - Hidden on mobile/tablet, only shows on desktop */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="hidden md:fixed bottom-6 right-6 bg-gradient-to-r from-pink-500 to-purple-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 z-[60] group"
        >
          <MessageCircle className="w-6 h-6" />
          <div className="absolute -top-2 -left-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
            AI
          </div>
          <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-black text-white px-3 py-1 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity hidden xl:block">
            Need help? Ask AI Assistant
          </div>
        </button>
      )}

      {/* Enhanced AI Chat */}
      <EnhancedAIChat
        userType={getUserType()}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
