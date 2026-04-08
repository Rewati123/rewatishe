"use client";

import { useState } from 'react';
import { MoreHorizontal, Trash2, X } from 'lucide-react';

export default function ConversationItem({ 
  conversation, 
  isActive, 
  onClick,
  user, // Add user prop to identify current user
  onDelete // Add delete callback prop
}) {
  const [showOptions, setShowOptions] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
    setShowOptions(false);
  };

  const handleConfirmDelete = (e) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(conversation.id);
    }
    setShowDeleteConfirm(false);
  };

  const handleCancelDelete = (e) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
  };

  const handleOptionsClick = (e) => {
    e.stopPropagation();
    setShowOptions(!showOptions);
  };

  const getLastMessagePreview = () => {
    if (conversation.last_message_content) {
      return conversation.last_message_content;
    }
    if (conversation.last_message) {
      return typeof conversation.last_message === 'string' 
        ? conversation.last_message 
        : conversation.last_message.content || 'Message';
    }
    return 'No messages yet';
  };

  return (
    <>
      <div
        className={`relative flex items-center p-3 hover:bg-gray-50 cursor-pointer transition-colors group ${
          isActive ? 'bg-gray-100' : ''
        }`}
      >
        <div onClick={onClick} className="flex items-center flex-1 min-w-0">
          {/* Avatar */}
          <div className="relative mr-3 flex-shrink-0">
            {(() => {
              // Use display fields if available, fallback to other_participant
              const displayName = conversation.display_name || 
                                 conversation.other_participant?.full_name || 
                                 conversation.title || 
                                 'Unknown Chat';
              const displayAvatar = conversation.display_avatar || 
                                   conversation.other_participant?.avatar_url;
              
              return displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-gray-600 font-medium">
                    {displayName?.[0]?.toUpperCase() || '?'}
                  </span>
                </div>
              );
            })()}
            
            {/* Online indicator */}
            {conversation.other_participant?.is_online && (
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-medium text-gray-900 truncate text-sm">
                {(() => {
                  // Ensure we never show the current user's name
                  const displayName = conversation.display_name || 
                                     conversation.other_participant?.full_name || 
                                     conversation.title || 
                                     'Unknown Chat';
                  
                  // Double-check we're not showing current user's name
                  if (user && conversation.other_participant?.id === user.id) {
                    return conversation.title || 'Chat';
                  }
                  
                  return displayName;
                })()}
              </h3>
              <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                {formatTime(conversation.last_message_at || conversation.updated_at)}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 truncate flex-1">
                {getLastMessagePreview()}
              </p>
              
              {/* Unread count */}
              {conversation.unread_count > 0 && (
                <div className="ml-2 bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                  {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Options button - shows on hover */}
        <button
          onClick={handleOptionsClick}
          className="ml-2 p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-200 rounded-full transition-all flex-shrink-0"
          title="Options"
        >
          <MoreHorizontal className="w-4 h-4 text-gray-600" />
        </button>

        {/* Options dropdown */}
        {showOptions && (
          <div className="absolute right-2 top-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1 min-w-[120px]">
            <button
              onClick={handleDeleteClick}
              className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Chat</span>
            </button>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Delete Conversation
            </h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this conversation? This action cannot be undone.
            </p>
            <div className="flex space-x-3 justify-end">
              <button
                onClick={handleCancelDelete}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Click outside to close options */}
      {showOptions && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowOptions(false)}
        />
      )}
    </>
  );
}