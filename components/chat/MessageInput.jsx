"use client";

import { useState, useRef, useEffect } from 'react';
import { Paperclip, Smile, Send, Mic, Image, FileText, Camera, Plus } from 'lucide-react';
import EmojiPicker from './EmojiPicker';
import VoiceRecorder from './VoiceRecorder';

export default function MessageInput({ 
  messageText, 
  onMessageChange, 
  onSendMessage, 
  onFileUpload, 
  onVoiceMessage,
  onEmojiSelect,
  isUploading = false,
  autoFocus = false,
}) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const textareaRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
        setShowAttachMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (messageText.trim()) {
        onSendMessage();
      }
    }
  };

  // Focus the textarea when requested (e.g. when a prefill URL is provided)
// MessageInput.js mein ye useEffect add/replace karo

// Auto-focus when prefill message is set
useEffect(() => {
  console.log('🎯 MessageInput useEffect - autoFocus:', autoFocus, 'messageText:', messageText);
  
  if (autoFocus && messageText && textareaRef.current) {
    console.log('🎯 Auto-focus triggered with message:', messageText);
    
    setTimeout(() => {
      try {
        textareaRef.current.focus();
        const len = messageText.length;
        textareaRef.current.setSelectionRange(len, len);
        
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 128) + 'px';
        
        console.log('✅ Auto-focus successful, textarea value:', textareaRef.current.value);
      } catch (e) {
        console.error('❌ Auto-focus error:', e);
      }
    }, 2000); // 1 second delay
  }
}, [autoFocus, messageText]);

  const handleFileSelect = (type) => {
    const input = document.createElement('input');
    input.type = 'file';
    
    switch (type) {
      case 'media':
        input.accept = 'image/*';
        break;
      case 'document':
        input.accept = '.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx';
        break;
      default:
        input.accept = 'image/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx';
    }
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        onFileUpload(file, type);
      }
    };
    
    input.click();
    setShowAttachMenu(false);
  };

  return (
    <div ref={containerRef} className="bg-gray-100 border-t border-gray-200 p-3 mobile-message-input relative">
      {/* Attachment Menu */}
      {showAttachMenu && (
        <div className="absolute bottom-full left-4 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2 z-[100] min-w-48 attachment-menu"
             style={{ boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}>
          <div className="space-y-1">
            <button
              onClick={() => handleFileSelect('document')}
              className="flex items-center space-x-3 w-full p-3 hover:bg-gray-50 rounded-lg text-left"
            >
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="font-medium text-sm">Document</div>
                <div className="text-xs text-gray-500">PDF, DOC, TXT, etc.</div>
              </div>
            </button>
            
            <button
              onClick={() => handleFileSelect('media')}
              className="flex items-center space-x-3 w-full p-3 hover:bg-gray-50 rounded-lg text-left"
            >
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <Image className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <div className="font-medium text-sm">Photos & Videos</div>
                <div className="text-xs text-gray-500">Images and videos</div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="absolute bottom-full right-4 mb-2 z-[100] emoji-picker">
          <EmojiPicker
            onEmojiSelect={(emoji) => {
              onEmojiSelect(emoji);
              setShowEmojiPicker(false);
            }}
            onClose={() => setShowEmojiPicker(false)}
          />
        </div>
      )}

      {/* Voice Recorder */}
      {showVoiceRecorder ? (
        <VoiceRecorder
          onSendVoice={(audioFile) => {
            onVoiceMessage(audioFile);
            setShowVoiceRecorder(false);
          }}
          onCancel={() => setShowVoiceRecorder(false)}
        />
      ) : (
        /* Message Input */
        <div className="flex items-center space-x-2">
          {/* Attach button */}
          <button
            onClick={() => setShowAttachMenu(!showAttachMenu)}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
            disabled={isUploading}
          >
            {isUploading ? (
              <div className="w-5 h-5 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Paperclip className="w-5 h-5 text-gray-600" />
            )}
          </button>
          
          {/* Text input */}
          <div className="flex-1">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={messageText}
                onChange={(e) => {
                  const target = e.target;
                  onMessageChange(target.value);
                  
                  // Auto-resize textarea
                  target.style.height = 'auto';
                  target.style.height = Math.min(target.scrollHeight, 128) + 'px';
                }}
                placeholder="Type a message"
                className="w-full px-4 py-3 bg-white rounded-full border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none text-sm overflow-hidden"
                onKeyPress={handleKeyPress}
                rows={1}
                style={{ 
                  height: '44px',
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none'
                }}
              />
            </div>
          </div>
          
          {/* Emoji button */}
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
          >
            <Smile className="w-5 h-5 text-gray-600" />
          </button>
          
          {/* Send/Voice button */}
          {messageText.trim() ? (
            <button
              onClick={onSendMessage}
              className="p-2 bg-green-500 hover:bg-green-600 rounded-full text-white transition-colors flex-shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => setShowVoiceRecorder(true)}
              className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
            >
              <Mic className="w-5 h-5 text-gray-600" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}