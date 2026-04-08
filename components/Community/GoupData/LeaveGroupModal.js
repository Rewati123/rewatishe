'use client';
import React from 'react';
import { FiX, FiAlertTriangle } from 'react-icons/fi';

const LeaveGroupModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  groupName = "this group",
  loading = false 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Leave this group
          </h3>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-start space-x-3 mb-4">
            <div className="flex-shrink-0 mt-0.5">
              <FiAlertTriangle className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <p className="text-gray-700">
                You will no longer be able to access the conversations in this group. 
                Would you still like to leave <span className="font-semibold">{groupName}</span>?
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Leaving...' : 'Leave'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaveGroupModal;