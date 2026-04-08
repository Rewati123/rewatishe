"use client";

import { useState, useRef } from 'react';
import { Camera, Type, X, Palette, Lock, Globe, Users, Send, Upload } from 'lucide-react';
import useStatusStore from '@/stores/status-store';
import useAuthStore from '@/stores/authStore';

export default function StatusCreator({ isOpen, onClose }) {
  const { user } = useAuthStore();
  const { createTextStatus, createMediaStatus, isUploading } = useStatusStore();
  
  const [mode, setMode] = useState('text'); // 'text' or 'media'
  const [content, setContent] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#000000');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [fontSize, setFontSize] = useState(16);
  const [privacyLevel, setPrivacyLevel] = useState('public');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const fileInputRef = useRef(null);

  const backgroundColors = [
    '#000000', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
    '#FECA57', '#FF9FF3', '#54A0FF', '#5F27CD', '#00D2D3'
  ];

  const privacyOptions = [
    { value: 'public', label: 'Public', icon: Globe, description: 'Everyone can see' },
    { value: 'connections', label: 'Connections', icon: Users, description: 'Only your connections' },
    { value: 'close_friends', label: 'Close Friends', icon: Lock, description: 'Close friends only' }
  ];

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setMode('media');
    }
  };

  const handleCreateStatus = async () => {
    if (mode === 'text') {
      if (!content.trim()) return;
      
      await createTextStatus(
        content.trim(),
        backgroundColor,
        textColor,
        fontSize,
        privacyLevel
      );
    } else if (mode === 'media' && selectedFile) {
      await createMediaStatus(selectedFile, content.trim(), privacyLevel);
    }

    // Reset form
    setContent('');
    setSelectedFile(null);
    setPreviewUrl(null);
    setMode('text');
    onClose();
  };

  const handleRemoveMedia = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setMode('text');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Create Status</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(90vh-8rem)]">
          {/* Mode Selection */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex space-x-2">
              <button
                onClick={() => setMode('text')}
                className={`flex-1 flex items-center justify-center space-x-2 p-3 rounded-lg border-2 transition-colors ${
                  mode === 'text'
                    ? 'border-blue-500 bg-blue-50 text-blue-600'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Type className="w-5 h-5" />
                <span>Text</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 flex items-center justify-center space-x-2 p-3 rounded-lg border-2 transition-colors ${
                  mode === 'media'
                    ? 'border-blue-500 bg-blue-50 text-blue-600'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Camera className="w-5 h-5" />
                <span>Photo/Video</span>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Content Area */}
          <div className="p-4">
            {mode === 'text' ? (
              <>
                {/* Text Status Preview */}
                <div
                  className="w-full h-48 rounded-lg flex items-center justify-center p-4 mb-4"
                  style={{ backgroundColor }}
                >
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="What's on your mind?"
                    className="w-full h-full bg-transparent border-none outline-none resize-none text-center"
                    style={{ 
                      color: textColor, 
                      fontSize: `${fontSize}px`,
                      fontFamily: 'system-ui, sans-serif'
                    }}
                    maxLength={200}
                  />
                </div>

                {/* Text Customization */}
                <div className="space-y-4">
                  {/* Background Colors */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Background Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {backgroundColors.map(color => (
                        <button
                          key={color}
                          onClick={() => setBackgroundColor(color)}
                          className={`w-8 h-8 rounded-full border-2 ${
                            backgroundColor === color ? 'border-gray-900' : 'border-gray-300'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Text Color */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Text Color
                    </label>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setTextColor('#FFFFFF')}
                        className={`w-8 h-8 rounded-full border-2 ${
                          textColor === '#FFFFFF' ? 'border-gray-900' : 'border-gray-300'
                        } bg-white`}
                      />
                      <button
                        onClick={() => setTextColor('#000000')}
                        className={`w-8 h-8 rounded-full border-2 ${
                          textColor === '#000000' ? 'border-gray-900' : 'border-gray-300'
                        } bg-black`}
                      />
                    </div>
                  </div>

                  {/* Font Size */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Font Size: {fontSize}px
                    </label>
                    <input
                      type="range"
                      min="12"
                      max="24"
                      value={fontSize}
                      onChange={(e) => setFontSize(parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Media Preview */}
                {previewUrl && (
                  <div className="relative mb-4">
                    {selectedFile?.type.startsWith('video/') ? (
                      <video
                        src={previewUrl}
                        className="w-full h-48 object-cover rounded-lg"
                        controls
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt="Status preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    )}
                    <button
                      onClick={handleRemoveMedia}
                      className="absolute top-2 right-2 p-1 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Caption */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Caption (optional)
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Add a caption..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    maxLength={200}
                  />
                </div>
              </>
            )}

            {/* Privacy Settings */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Who can see this?
              </label>
              <div className="space-y-2">
                {privacyOptions.map(option => {
                  const IconComponent = option.icon;
                  return (
                    <button
                      key={option.value}
                      onClick={() => setPrivacyLevel(option.value)}
                      className={`w-full flex items-center space-x-3 p-3 rounded-lg border-2 transition-colors ${
                        privacyLevel === option.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <IconComponent className="w-5 h-5 text-gray-500" />
                      <div className="flex-1 text-left">
                        <div className="font-medium text-gray-900">{option.label}</div>
                        <div className="text-sm text-gray-500">{option.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateStatus}
              disabled={
                isUploading || 
                (mode === 'text' && !content.trim()) || 
                (mode === 'media' && !selectedFile)
              }
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isUploading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isUploading ? 'Posting...' : 'Post Status'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
