'use client';
import React from 'react';
import { FiX, FiAward, FiMessageSquare, FiUsers, FiHelpCircle } from 'react-icons/fi';

const ActiveGroupBadgeModal = ({ 
  isOpen, 
  onClose, 
  groupName = "Tech Guru",
  onStartPost 
}) => {
  if (!isOpen) return null;

  const currentMonth = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const handleStartPost = () => {
    // First call onStartPost to open post composer
    onStartPost?.();
    // Then close the badge modal
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
              <FiAward className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                Active Group badge
              </h3>
              <p className="text-gray-600 text-sm">{groupName}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-2"
          >
            <FiX size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* Description Section */}
          <div className="mb-6">
            <p className="text-gray-700">
              Attract and engage new members with a badge showing that your group is active. 
              Earn a badge by reaching the monthly activity target.{" "}
              <a href="#" className="text-blue-600 hover:underline inline-flex items-center">
                Learn more <FiHelpCircle className="w-4 h-4 ml-1" />
              </a>
            </p>
          </div>

          {/* Group Activity Header */}
          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              Group activity • {currentMonth}
            </h4>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Conversations Card */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <FiMessageSquare className="w-5 h-5 text-gray-600" />
                  <span className="font-medium text-gray-900">Conversations</span>
                </div>
                <span className="text-2xl font-bold text-gray-900">0</span>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Target:</span> 10 posts with 1 or more comments
                </p>
              </div>
            </div>

            {/* Contributors Card */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <FiUsers className="w-5 h-5 text-gray-600" />
                  <span className="font-medium text-gray-900">Contributors</span>
                </div>
                <span className="text-2xl font-bold text-gray-900">0</span>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Target:</span> 10 unique members who posted or commented
                </p>
              </div>
            </div>
          </div>

          {/* Progress Visualization */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Progress towards badge</span>
              <span className="text-sm text-gray-500">0%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all duration-500"
                style={{ width: '0%' }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Start engaging with your group to earn the Active Group badge
            </p>
          </div>

          {/* Call to Action */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h5 className="font-semibold text-gray-900 mb-2">Ready to get active?</h5>
            <p className="text-sm text-gray-600 mb-4">
              Start a conversation in your group to work towards earning the Active Group badge. 
              Every post and comment counts!
            </p>
            
            {/* Basic Start Post Button */}
            <button 
              onClick={handleStartPost}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
            >
              <FiMessageSquare className="w-4 h-4" />
              <span>Start a post</span>
            </button>
          </div>

          {/* Additional Info */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h6 className="font-medium text-gray-900 mb-2 text-sm">How it works</h6>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Badges are awarded monthly based on group activity</li>
              <li>• Both posts and comments count towards engagement</li>
              <li>• The badge appears on your group's profile when earned</li>
              <li>• Targets reset at the beginning of each month</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActiveGroupBadgeModal;