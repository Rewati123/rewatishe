"use client";

import { useState, useRef, useEffect } from 'react';
import { Phone, Video, MoreVertical, Search, ArrowLeft, X } from 'lucide-react';
import Image from 'next/image'
import { toast } from 'react-toastify';

export default function ChatHeader({ 
  currentConversation, 
  onBack, 
  showBackButton = false,
  formatLastSeen,
  onSearch,
  matchCount = null,
  searchActive = false,
  onVoiceCall,
  onVideoCall,
  user, // Add user prop to identify current user
}) {
  const [isSearching, setIsSearching] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isSearching && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSearching]);

  const handleSearchClose = () => {
    setQuery('');
    if (typeof onSearch === 'function') onSearch('');
    setIsSearching(false);
  };

  const handleCallAction = (callType) => {
    // Production implementation - directly call the handlers
    if (callType === 'Voice' && typeof onVoiceCall === 'function') {
      onVoiceCall();
    } else if (callType === 'Video' && typeof onVideoCall === 'function') {
      onVideoCall();
    } else {
      // Fallback in case handlers are not provided
      toast.info(`${callType} call initiated`, {
        position: "bottom-center",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  if (!currentConversation) {
    return (
      <div className="bg-gray-100 border-b border-gray-200 p-4 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900">Sheconomy Chat</h3>
          <p className="text-sm text-gray-500 mt-1">Select a chat to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 border-b border-gray-200 p-3 flex items-center justify-between relative">
      {/* Left section - Back button + Contact info */}
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        {/* Back button for mobile */}
        {showBackButton && (
          <button 
            onClick={onBack}
            className="p-2 hover:bg-gray-200 rounded-full lg:hidden"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
        )}

        {/* Avatar or Search Input */}
        {isSearching ? (
          <div className="flex-1 min-w-0 flex items-center space-x-2">
            {/* Match count badge - now on the left side */}
            {(isSearching || searchActive) && typeof matchCount === 'number' && (
              <div className="flex-shrink-0">
                {matchCount > 0 ? (
                  <div className="bg-white border border-gray-200 text-xs text-gray-800 px-2 py-0.5 rounded-full shadow-sm">
                    {matchCount} match{matchCount !== 1 ? 'es' : ''}
                  </div>
                ) : (
                  <div className="bg-red-50 border border-red-200 text-xs text-red-700 px-2 py-0.5 rounded-full shadow-sm">
                    Chat not found
                  </div>
                )}
              </div>
            )}
            
            {/* Search input */}
            <div className="flex-1 min-w-0">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  setQuery(v);
                  if (typeof onSearch === 'function') onSearch(v);
                }}
                placeholder="Search messages"
                className="w-full py-2 px-3 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none"
              />
            </div>
            
            {/* Close button */}
            <button
              onClick={handleSearchClose}
              className="p-2 hover:bg-gray-200 rounded-full flex-shrink-0"
              aria-label="Close search"
            >
              <X className="w-4 h-4 text-gray-700" />
            </button>
          </div>
        ) : (
          <>
            <div className="relative flex-shrink-0">
              {/* Helper function to get display info */}
              {(() => {
                const displayName = currentConversation.display_name || 
                                   currentConversation.other_participant?.full_name || 
                                   currentConversation.title || 
                                   'Unknown Chat';
                const displayAvatar = currentConversation.display_avatar || 
                                     currentConversation.other_participant?.avatar_url;
                
                return displayAvatar ? (
                  <Image
                    src={displayAvatar}
                    alt={displayName}
                    width={40}
                    height={40}
                    className="w-10 h-10 rounded-full object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="w-10 h-10 bg-gray-400 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium text-sm">
                      {displayName?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                );
              })()}
              
              {/* Online indicator */}
              {currentConversation.other_participant?.is_online && (
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              )}
            </div>

            {/* Contact info */}
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-900 text-sm truncate">
                {(() => {
                  // Ensure we never show the current user's name
                  const displayName = currentConversation.display_name || 
                                     currentConversation.other_participant?.full_name || 
                                     currentConversation.title || 
                                     'Unknown Chat';
                  
                  // Double-check we're not showing current user's name
                  if (user && currentConversation.other_participant?.id === user.id) {
                    return currentConversation.title || 'Chat';
                  }
                  
                  return displayName;
                })()}
              </h3>
              <p className="text-xs text-gray-600 truncate">
                {currentConversation.other_participant?.is_online
                  ? 'online'
                  : currentConversation.other_participant?.last_seen && typeof formatLastSeen === 'function'
                  ? `last seen ${formatLastSeen(currentConversation.other_participant.last_seen)}`
                  : 'offline'
                }
              </p>
            </div>
          </>
        )}
      </div>

      {/* Right section - Action buttons (hidden when searching) */}
      {!isSearching && (
        <div className="flex items-center space-x-1 flex-shrink-0">
          <button
            onClick={() => setIsSearching(true)}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
            aria-label="Search messages"
          >
            <Search className="w-5 h-5 text-gray-700" />
          </button>
          <button 
            onClick={() => handleCallAction('Voice')}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
            aria-label="Voice call"
          >
            <Phone className="w-5 h-5 text-gray-700" />
          </button>
          <button 
            onClick={() => handleCallAction('Video')}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
            aria-label="Video call"
          >
            <Video className="w-5 h-5 text-gray-700" />
          </button>
          <button className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      )}
    </div>
  );
}