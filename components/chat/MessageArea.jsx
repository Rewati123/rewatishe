"use client";

import { useRef, useEffect, useCallback } from 'react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import ScrollToBottomButton from './ScrollToBottomButton';
import LoadingSpinner from '@/components/ui/loading-spinner'; 

export default function MessageArea({ 
  messages, 
  user, 
  typingUsers, 
  autoScrollEnabled, 
  onScroll, 
  onScrollToBottom,
  isLoading 
}) {
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (autoScrollEnabled && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'end' 
      });
    }
  }, [messages, autoScrollEnabled]);

  // Handle scroll events
  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;
    
    const container = messagesContainerRef.current;
    const scrollTop = container.scrollTop;
    const scrollHeight = container.scrollHeight;
    const clientHeight = container.clientHeight;
    
    // Calculate distance from bottom
    const scrollBottom = scrollHeight - scrollTop - clientHeight;
    const isNearBottom = scrollBottom <= 100;
    
    onScroll(isNearBottom);
  }, [onScroll]);

  // Setup scroll event listener
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  // WhatsApp-like background pattern
  const backgroundStyle = {
    backgroundImage: `url('/whatsapp/desktop-bg1.jpg')`,
    backgroundColor: '#e5ddd5'
  };

  return (
    <div className="flex-1 relative overflow-hidden">
      <div 
        ref={messagesContainerRef}
        className="absolute inset-0 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
        style={backgroundStyle}
      >
        {/* Loading spinner when switching conversations */}
        {isLoading && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center space-y-3">
              <LoadingSpinner size="md" className="text-pink-500" />
              <p className="text-sm text-gray-500">Loading messages...</p>
            </div>
          </div>
        )}
        
        <div className="space-y-2 pb-4">
          {messages.map((message, idx) => {
            const isOwn = message.sender_id === user?.id;
            const safeKey = `${message.id}-${message.created_at || ''}-${message.sender_id || ''}-${idx}`;
            
            return (
              <MessageBubble
                key={safeKey}
                message={message}
                isOwn={isOwn}
              />
            );
          })}
          
          {/* Typing Indicator */}
          {typingUsers && typingUsers.length > 0 && (
            <TypingIndicator users={typingUsers} />
          )}
          
          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Scroll to bottom button */}
      {!autoScrollEnabled && (
        <ScrollToBottomButton onClick={onScrollToBottom} />
      )}
    </div>
  );
}