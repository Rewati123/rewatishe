"use client";

import { useState, useRef, useEffect } from 'react';
import { Check, CheckCheck, Download, Play, Pause, Smile, MoreHorizontal } from 'lucide-react';
import useChatStore from '@/stores/chat-store';
import useAuthStore from '@/stores/authStore';
import CallMessageBubble from './CallMessageBubble';
import MediaViewModal from './MediaViewModal';
import SHEconomyPostCard from '@/components/Community/feed/sheconomy-post-card'; // 👈 IMPORT

export default function MessageBubble({ message, isOwn, onMarkAsRead }) {
  // Defensive check for message
  if (!message) return null;

  // Handle call messages
  if (message.message_type === 'call') {
    return <CallMessageBubble message={message} isOwn={isOwn} />;
  }

  // 🔥 POST MESSAGE HANDLING - DIRECT CARD DISPLAY
  if (message.message_type === 'post') {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
        <div className={`max-w-[80%] ${isOwn ? 'bg-green-100' : 'bg-white'} rounded-lg p-2 shadow`}>
          
          {/* Optional user message jo post ke saath bheja gaya */}
          {message.content && (
            <p className="text-gray-800 mb-2 pb-2 border-b border-gray-200 text-sm">
              {message.content}
            </p>
          )}
          
          {/* 🔥 POST CARD - DIRECTLY SHOW */}
          <div className="post-preview border border-gray-200 rounded-lg overflow-hidden">
            <SHEconomyPostCard 
              post={{ 
                id: message.post_id,
                // Agar post data already fetch hai to use karo, nahi to component khud fetch karega
                ...(message.post_data || {})
              }} 
            />
          </div>
          
          {/* Time and Status */}
          <div className="flex items-center justify-end space-x-1 mt-2">
            <span className={`text-xs ${isOwn ? 'text-green-700' : 'text-gray-400'}`}>
              {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            {isOwn && message.status === 'read' && <CheckCheck className="w-3 h-3 text-blue-500" />}
            {isOwn && message.status === 'delivered' && <CheckCheck className="w-3 h-3 text-gray-400" />}
            {isOwn && message.status === 'sent' && <Check className="w-3 h-3 text-gray-400" />}
          </div>
        </div>
      </div>
    );
  }

  // Rest of your existing code for text/media messages...
  const { user } = useAuthStore();
  const { messageReactions, addMessageReaction, removeMessageReaction } = useChatStore();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const [audioError, setAudioError] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);

  const reactions = messageReactions[message.id] || [];
  const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '😡'];

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const getStatusIcon = () => {
    if (!isOwn) return null;
    
    switch (message.status) {
      case 'sent':
        return <Check className="w-3 h-3 text-gray-400" />;
      case 'delivered':
        return <CheckCheck className="w-3 h-3 text-gray-400" />;
      case 'read':
        return <CheckCheck className="w-3 h-3 text-blue-500" />;
      default:
        return null;
    }
  };

  // Media Skeleton Component
  const MediaSkeleton = ({ type }) => {
    const baseClasses = "rounded-lg max-w-xs animate-pulse";
    
    switch (type) {
      case 'image':
        return (
          <div className={`${baseClasses} bg-gray-300 w-64 h-48 flex items-center justify-center`}>
            <div className="w-8 h-8 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          </div>
        );
      case 'video':
        return (
          <div className={`${baseClasses} bg-gray-300 w-64 h-36 flex items-center justify-center`}>
            <div className="w-8 h-8 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          </div>
        );
      case 'audio':
        return (
          <div className="flex items-center space-x-2 bg-gray-300 rounded-lg p-3 max-w-xs animate-pulse">
            <div className="p-2 bg-gray-400 rounded-full w-8 h-8"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-400 rounded w-24"></div>
              <div className="h-3 bg-gray-400 rounded w-16"></div>
            </div>
          </div>
        );
      case 'document':
        return (
          <div className="flex items-center space-x-3 bg-gray-300 rounded-lg p-3 max-w-xs animate-pulse">
            <div className="p-2 bg-gray-400 rounded w-8 h-8"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-400 rounded w-32"></div>
              <div className="h-3 bg-gray-400 rounded w-20"></div>
            </div>
            <div className="w-4 h-4 bg-gray-400 rounded"></div>
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-gray-300 w-48 h-24`}></div>
        );
    }
  };

  const handleMediaClick = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedMedia({
      url: message.media_url,
      type: type,
      fileName: message.file_name
    });
    setShowMediaModal(true);
  };

  const handleDownload = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const response = await fetch(message.media_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = message.file_name || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
      // Fallback to direct link
      const link = document.createElement('a');
      link.href = message.media_url;
      link.download = message.file_name || 'download';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderMediaContent = () => {
    if (!message.media_url) return null;

    switch (message.media_type) {
      case 'image':
        return (
          <div className="relative group/media">
            {!imageLoaded && <MediaSkeleton type="image" />}
            <img
              src={message.media_url}
              alt="Shared image"
              className={`rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity ${!imageLoaded ? 'hidden' : 'block'}`}
              onLoad={() => setImageLoaded(true)}
              onClick={(e) => handleMediaClick(e, 'image')}
            />
            {/* Download icon overlay */}
            {imageLoaded && (
              <button
                onClick={handleDownload}
                className="absolute top-2 right-2 p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full text-white opacity-0 group-hover/media:opacity-100 transition-opacity"
                title="Download image"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
        );

      case 'video':
        return (
          <div className="relative max-w-xs group/media">
            {!imageLoaded && <MediaSkeleton type="video" />}
            <div 
              className="cursor-pointer relative"
              onClick={(e) => handleMediaClick(e, 'video')}
            >
              <video
                src={message.media_url}
                className={`rounded-lg max-w-full h-auto ${!imageLoaded ? 'hidden' : 'block'}`}
                preload="metadata"
                onLoadedData={() => setImageLoaded(true)}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 hover:bg-opacity-20 transition-all rounded-lg pointer-events-none">
                <Play className="w-12 h-12 text-white opacity-70" />
              </div>
            </div>
            {/* Download icon overlay */}
            {imageLoaded && (
              <button
                onClick={handleDownload}
                className="absolute top-2 right-2 p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full text-white opacity-0 group-hover/media:opacity-100 transition-opacity z-10"
                title="Download video"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
        );

      case 'audio':
        // Audio playback handling: create hidden audio element and control play/pause
        useEffect(() => {
          // Reset any previous error when source changes
          setAudioError(null);

          const audioEl = audioRef.current;
          if (!audioEl) return;

          // Ensure crossOrigin is set so fetches from other origins succeed when allowed
          try {
            audioEl.crossOrigin = 'anonymous';
          } catch (e) {
            // ignore if not supported
          }

          // Update source
          audioEl.src = message.media_url;
          audioEl.preload = 'none';

          const onEnded = () => setIsPlaying(false);
          const onError = (e) => {
            setAudioError(e?.target?.error?.message || 'Audio playback error');
            setIsPlaying(false);
          };

          audioEl.addEventListener('ended', onEnded);
          audioEl.addEventListener('error', onError);

          return () => {
            audioEl.removeEventListener('ended', onEnded);
            audioEl.removeEventListener('error', onError);
            // Pause and reset on cleanup
            try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
          };
        }, [message.media_url]);

        useEffect(() => {
          const audioEl = audioRef.current;
          if (!audioEl) return;

          if (isPlaying) {
            // Attempt to play - triggered by user gesture (button click)
            audioEl.play().catch((err) => {
              setAudioError(err?.message || 'Playback failed');
              setIsPlaying(false);
            });
          } else {
            try {
              audioEl.pause();
            } catch (e) {}
          }
        }, [isPlaying]);

        return (
          <div className="flex items-center space-x-2 bg-gray-100 rounded-lg p-3 max-w-xs">
            <button
              onClick={() => setIsPlaying(prev => !prev)}
              className="p-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-green-500">Audio Message</div>
              <div className="text-xs text-gray-500 truncate">{message.file_name}</div>
              {audioError && (
                <div className="text-xs text-red-500 mt-1">{audioError}</div>
              )}
            </div>
            <button
              onClick={handleDownload}
              className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
              title="Download audio"
            >
              <Download className="w-4 h-4 text-gray-600" />
            </button>

            {/* Hidden audio element used for playback */}
            <audio ref={audioRef} className="hidden" />
          </div>
        );

      case 'document':
        return (
          <div className="flex items-center space-x-3 bg-gray-100 rounded-lg p-3 max-w-xs">
            <div className="p-2 bg-blue-500 text-white rounded flex-shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{message.file_name}</div>
              <div className="text-xs text-gray-500">
                {message.file_size ? `${(message.file_size / 1024 / 1024).toFixed(1)} MB` : 'Document'}
              </div>
            </div>
            <button
              onClick={handleDownload}
              className="text-blue-500 hover:text-blue-600 p-2 hover:bg-blue-50 rounded-full transition-colors flex-shrink-0"
              title="Download document"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  const handleReaction = async (emoji) => {
    if (!user) return;

    const existingReaction = reactions.find(r => r.user_id === user.id && r.emoji === emoji);

    if (existingReaction) {
      await removeMessageReaction(message.id, emoji, user.id);
    } else {
      await addMessageReaction(message.id, emoji, user.id);
    }

    setShowReactionPicker(false);
  };

  const getReactionSummary = () => {
    const grouped = {};
    reactions.forEach(reaction => {
      if (!grouped[reaction.emoji]) {
        grouped[reaction.emoji] = { count: 0, userReacted: false };
      }
      grouped[reaction.emoji].count++;
      if (reaction.user_id === user?.id) {
        grouped[reaction.emoji].userReacted = true;
      }
    });
    return grouped;
  };

  const reactionSummary = getReactionSummary();

  // Regular text message UI
  return (
    <>
      <div className={`group flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2 relative`}>
        <div className="flex items-end space-x-1">
          {/* Options Menu (shows on hover) */}
          {!isOwn && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setShowReactionPicker(!showReactionPicker)}
                className="p-1 hover:bg-gray-200 rounded-full"
                title="Add reaction"
              >
                <Smile className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          )}

          <div className="relative">
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                isOwn ? 'bg-green-500 text-white' : 'bg-white text-gray-900'
              }`}
            >
              {/* Media Content */}
              {renderMediaContent()}

              {/* Text Content */}
              {message.content && (
                <p className={`text-sm ${message.media_url ? 'mt-2' : ''}`}>
                  {message.content}
                </p>
              )}

              {/* Time and Status */}
              <div className={`flex items-center justify-end space-x-1 mt-1`}>
                <span className={`text-xs ${isOwn ? 'text-green-100' : 'text-gray-400'}`}>
                  {formatTime(message.created_at)}
                </span>
                {getStatusIcon()}
              </div>
            </div>

            {/* Reactions Display */}
            {Object.keys(reactionSummary).length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {Object.entries(reactionSummary).map(([emoji, data]) => (
                  <button
                    key={emoji}
                    onClick={() => handleReaction(emoji)}
                    className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs transition-colors ${
                      data.userReacted
                        ? 'bg-blue-100 text-blue-800 border border-blue-300'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <span>{emoji}</span>
                    <span>{data.count}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Reaction Picker */}
            {showReactionPicker && (
              <div className="absolute bottom-full left-0 mb-2 bg-white border rounded-lg shadow-lg p-2 flex space-x-1 z-50">
                {commonEmojis.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => handleReaction(emoji)}
                    className="p-1 hover:bg-gray-100 rounded text-lg"
                    title={`React with ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Options Menu (shows on hover) */}
          {isOwn && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setShowOptions(!showOptions)}
                className="p-1 hover:bg-gray-200 rounded-full"
              >
                <MoreHorizontal className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          )}
        </div>

        {/* Click outside to close pickers */}
        {(showReactionPicker || showOptions) && (
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowReactionPicker(false);
              setShowOptions(false);
            }}
          />
        )}
      </div>

      {/* Media View Modal */}
      <MediaViewModal
        isOpen={showMediaModal}
        onClose={() => {
          setShowMediaModal(false);
          setSelectedMedia(null);
        }}
        mediaUrl={selectedMedia?.url}
        mediaType={selectedMedia?.type}
        fileName={selectedMedia?.fileName}
      />
    </>
  );
}