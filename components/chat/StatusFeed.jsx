"use client";

import { useState, useEffect } from 'react';
import { Plus, Clock, Eye } from 'lucide-react';
import useStatusStore from '@/stores/status-store';
import useAuthStore from '@/stores/authStore';
import StatusCreator from './StatusCreator';
import StatusViewer from './StatusViewer';

export default function StatusFeed() {
  const { user } = useAuthStore();
  const { 
    statusFeed, 
    myStatuses, 
    isLoading, 
    fetchStatusFeed, 
    fetchMyStatuses,
    setupRealtimeSubscriptions,
    getTimeRemaining 
  } = useStatusStore();

  const [showCreator, setShowCreator] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [viewerStatuses, setViewerStatuses] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  useEffect(() => {
    if (user) {
      fetchStatusFeed();
      fetchMyStatuses(user.id);
      
      // Setup real-time subscriptions
      const cleanup = setupRealtimeSubscriptions();
      return cleanup;
    }
  }, [user]);

  const handleViewStatus = (statuses, startIndex = 0) => {
    setViewerStatuses(statuses);
    setViewerIndex(startIndex);
    setShowViewer(true);
  };

  const handleViewMyStatus = (index = 0) => {
    if (myStatuses.length > 0) {
      const statusesWithUserInfo = myStatuses.map(status => ({
        ...status,
        user_name: user?.profile?.full_name || 'You',
        user_avatar: user?.profile?.avatar_url,
        user_id: user?.id
      }));
      handleViewStatus(statusesWithUserInfo, index);
    }
  };

  const groupStatusesByUser = (statuses) => {
    const grouped = {};
    statuses.forEach(status => {
      if (!grouped[status.user_id]) {
        grouped[status.user_id] = {
          user: {
            id: status.user_id,
            name: status.user_name,
            avatar: status.user_avatar
          },
          statuses: []
        };
      }
      grouped[status.user_id].statuses.push(status);
    });
    return Object.values(grouped);
  };

  const groupedStatuses = groupStatusesByUser(statusFeed);

  if (isLoading && statusFeed.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Status</h2>
      </div>

      {/* My Status */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
              {user?.profile?.avatar_url ? (
                <img
                  src={user.profile.avatar_url}
                  alt="Your avatar"
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-gray-600 font-medium">
                    {user?.profile?.full_name?.[0]?.toUpperCase() || 'Y'}
                  </span>
                </div>
              )}
            </div>
            {myStatuses.length === 0 && (
              <button
                onClick={() => setShowCreator(true)}
                className="absolute -bottom-1 -right-1 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            )}
          </div>
          
          <div className="flex-1">
            {myStatuses.length > 0 ? (
              <button
                onClick={() => handleViewMyStatus()}
                className="text-left"
              >
                <h3 className="font-medium text-gray-900">My Status</h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>{getTimeRemaining(myStatuses[0].expires_at)}</span>
                  <span>•</span>
                  <div className="flex items-center space-x-1">
                    <Eye className="w-3 h-3" />
                    <span>{myStatuses.reduce((sum, s) => sum + s.view_count, 0)} views</span>
                  </div>
                </div>
              </button>
            ) : (
              <button
                onClick={() => setShowCreator(true)}
                className="text-left"
              >
                <h3 className="font-medium text-gray-900">Add Status</h3>
                <p className="text-sm text-gray-500">Share what's happening</p>
              </button>
            )}
          </div>

          {myStatuses.length > 0 && (
            <button
              onClick={() => setShowCreator(true)}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Status Feed */}
      <div className="divide-y divide-gray-100">
        {groupedStatuses.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Status Updates</h3>
            <p className="text-gray-500 mb-4">
              Status updates from your connections will appear here
            </p>
            <button
              onClick={() => setShowCreator(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Share Your First Status
            </button>
          </div>
        ) : (
          groupedStatuses.map((group) => (
            <div
              key={group.user.id}
              className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => handleViewStatus(group.statuses)}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-14 h-14 rounded-full border-2 border-blue-500 p-0.5">
                    {group.user.avatar ? (
                      <img
                        src={group.user.avatar}
                        alt={group.user.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-medium">
                          {group.user.name?.[0]?.toUpperCase() || '?'}
                        </span>
                      </div>
                    )}
                  </div>
                  {group.statuses.length > 1 && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-medium">
                      {group.statuses.length}
                    </div>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{group.user.name}</h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{getTimeRemaining(group.statuses[0].expires_at)}</span>
                    {group.statuses.some(s => !s.user_viewed) && (
                      <>
                        <span>•</span>
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span>New</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Preview thumbnail */}
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  {group.statuses[0].media_type === 'text' ? (
                    <div
                      className="w-full h-full flex items-center justify-center text-xs text-white"
                      style={{ backgroundColor: group.statuses[0].background_color }}
                    >
                      Aa
                    </div>
                  ) : (
                    <img
                      src={group.statuses[0].media_url}
                      alt="Status preview"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Status Creator Modal */}
      <StatusCreator
        isOpen={showCreator}
        onClose={() => setShowCreator(false)}
      />

      {/* Status Viewer Modal */}
      <StatusViewer
        isOpen={showViewer}
        statuses={viewerStatuses}
        initialIndex={viewerIndex}
        onClose={() => setShowViewer(false)}
      />
    </div>
  );
}
