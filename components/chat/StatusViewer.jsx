"use client";

import { useState, useEffect, useRef } from 'react';
import { X, Heart, MessageCircle, Share, Eye, Clock, ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';
import useStatusStore from '@/stores/status-store';
import useAuthStore from '@/stores/authStore';

export default function StatusViewer({ isOpen, statuses = [], initialIndex = 0, onClose }) {
  const { user } = useAuthStore();
  const { viewStatus, addStatusReaction, removeStatusReaction, getTimeRemaining } = useStatusStore();
  
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  
  const videoRef = useRef(null);
  const progressIntervalRef = useRef(null);
  
  const currentStatus = statuses[currentIndex];
  const statusDuration = 5000; // 5 seconds per status
  const commonEmojis = ['❤️', '😂', '😮', '👏', '🔥', '💯'];

  useEffect(() => {
    if (!isOpen || !currentStatus) return;

    // Record view
    if (user?.id && currentStatus.user_id !== user.id) {
      viewStatus(currentStatus.id, user.id);
    }

    // Start progress timer
    startProgressTimer();

    return () => {
      clearProgressTimer();
    };
  }, [currentIndex, isOpen, currentStatus]);

  useEffect(() => {
    if (isPaused) {
      clearProgressTimer();
    } else {
      startProgressTimer();
    }
  }, [isPaused]);

  const startProgressTimer = () => {
    clearProgressTimer();
    setProgress(0);
    
    const startTime = Date.now();
    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = (elapsed / statusDuration) * 100;
      
      if (newProgress >= 100) {
        nextStatus();
      } else {
        setProgress(newProgress);
      }
    }, 50);
  };

  const clearProgressTimer = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const nextStatus = () => {
    if (currentIndex < statuses.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const previousStatus = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleVideoPlay = () => {
    if (videoRef.current) {
      if (isVideoPlaying) {
        videoRef.current.pause();
        setIsPaused(true);
      } else {
        videoRef.current.play();
        setIsPaused(false);
      }
      setIsVideoPlaying(!isVideoPlaying);
    }
  };

  const handleReaction = async (emoji) => {
    if (!user?.id || !currentStatus) return;
    
    await addStatusReaction(currentStatus.id, emoji, user.id);
    setShowReactions(false);
  };

  const formatTimeRemaining = (expiresAt) => {
    return getTimeRemaining(expiresAt);
  };

  if (!isOpen || !currentStatus) return null;

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
      {/* Progress bars */}
      <div className="absolute top-4 left-4 right-4 z-10">
        <div className="flex space-x-1">
          {statuses.map((_, index) => (
            <div
              key={index}
              className="flex-1 h-1 bg-white bg-opacity-30 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-white transition-all duration-100 ease-linear"
                style={{
                  width: index < currentIndex ? '100%' : 
                         index === currentIndex ? `${progress}%` : '0%'
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          {currentStatus.user_avatar ? (
            <img
              src={currentStatus.user_avatar}
              alt={currentStatus.user_name}
              className="w-10 h-10 rounded-full object-cover border-2 border-white"
            />
          ) : (
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center border-2 border-white">
              <span className="text-white font-medium">
                {currentStatus.user_name?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
          )}
          <div>
            <h3 className="text-white font-medium">
              {currentStatus.user_name || 'Unknown User'}
            </h3>
            <div className="flex items-center space-x-2 text-white text-opacity-80 text-sm">
              <Clock className="w-3 h-3" />
              <span>{formatTimeRemaining(currentStatus.expires_at)}</span>
            </div>
          </div>
        </div>
        
        <button
          onClick={onClose}
          className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Navigation areas */}
      <div className="absolute inset-0 flex">
        {/* Previous area */}
        <div
          className="flex-1 flex items-center justify-start pl-4 cursor-pointer"
          onClick={previousStatus}
          onMouseDown={() => setIsPaused(true)}
          onMouseUp={() => setIsPaused(false)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {currentIndex > 0 && (
            <ChevronLeft className="w-8 h-8 text-white opacity-50 hover:opacity-100 transition-opacity" />
          )}
        </div>

        {/* Content area */}
        <div className="flex-[3] flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            {currentStatus.media_type === 'text' ? (
              <div
                className="w-full aspect-[3/4] rounded-lg flex items-center justify-center p-6"
                style={{ backgroundColor: currentStatus.background_color }}
              >
                <p
                  className="text-center leading-relaxed break-words"
                  style={{ 
                    color: currentStatus.text_color,
                    fontSize: `${currentStatus.font_size || 16}px`,
                    fontFamily: 'system-ui, sans-serif'
                  }}
                >
                  {currentStatus.content}
                </p>
              </div>
            ) : currentStatus.media_type === 'video' ? (
              <div className="relative">
                <video
                  ref={videoRef}
                  src={currentStatus.media_url}
                  className="w-full aspect-[3/4] object-cover rounded-lg"
                  onLoadedData={() => {
                    if (videoRef.current) {
                      videoRef.current.play();
                      setIsVideoPlaying(true);
                      setIsPaused(false);
                    }
                  }}
                  onPlay={() => {
                    setIsVideoPlaying(true);
                    setIsPaused(false);
                  }}
                  onPause={() => {
                    setIsVideoPlaying(false);
                    setIsPaused(true);
                  }}
                  onEnded={() => {
                    setIsVideoPlaying(false);
                    nextStatus();
                  }}
                />
                <button
                  onClick={handleVideoPlay}
                  className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20 hover:bg-opacity-30 transition-colors"
                >
                  {!isVideoPlaying && (
                    <Play className="w-16 h-16 text-white opacity-80" />
                  )}
                </button>
                {currentStatus.content && (
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-white text-sm bg-black bg-opacity-50 rounded-lg p-2">
                      {currentStatus.content}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <img
                  src={currentStatus.media_url}
                  alt="Status"
                  className="w-full aspect-[3/4] object-cover rounded-lg"
                  onMouseDown={() => setIsPaused(true)}
                  onMouseUp={() => setIsPaused(false)}
                  onMouseLeave={() => setIsPaused(false)}
                />
                {currentStatus.content && (
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-white text-sm bg-black bg-opacity-50 rounded-lg p-2">
                      {currentStatus.content}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Next area */}
        <div
          className="flex-1 flex items-center justify-end pr-4 cursor-pointer"
          onClick={nextStatus}
          onMouseDown={() => setIsPaused(true)}
          onMouseUp={() => setIsPaused(false)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {currentIndex < statuses.length - 1 && (
            <ChevronRight className="w-8 h-8 text-white opacity-50 hover:opacity-100 transition-opacity" />
          )}
        </div>
      </div>

      {/* Bottom actions */}
      <div className="absolute bottom-8 left-4 right-4 z-10">
        <div className="flex items-center justify-between">
          {/* Status info */}
          <div className="flex items-center space-x-4 text-white text-opacity-80 text-sm">
            <div className="flex items-center space-x-1">
              <Eye className="w-4 h-4" />
              <span>{currentStatus.view_count || 0}</span>
            </div>
            {currentStatus.total_reactions > 0 && (
              <div className="flex items-center space-x-1">
                <Heart className="w-4 h-4" />
                <span>{currentStatus.total_reactions}</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowReactions(!showReactions)}
              className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
            >
              <Heart className="w-6 h-6" />
            </button>
            <button
              className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
            >
              <MessageCircle className="w-6 h-6" />
            </button>
            <button
              className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
            >
              <Share className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Reaction picker */}
        {showReactions && (
          <div className="mt-4 flex justify-center">
            <div className="bg-white bg-opacity-90 rounded-full px-4 py-2 flex space-x-2">
              {commonEmojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => handleReaction(emoji)}
                  className="text-2xl hover:scale-110 transition-transform"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
