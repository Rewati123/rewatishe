'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { FiX, FiSearch, FiCheck, FiUser, FiFilter, FiSend } from 'react-icons/fi';
import { supabase } from "@/lib/supabase";
import useAuthStore from "@/stores/authStore";
import { toast } from "sonner";

const InviteConnectionsModal = ({ isOpen, onClose, groupTitle, groupId, onInviteSent }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConnections, setSelectedConnections] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    currentCompany: '',
    school: '',
    industry: '',
    location: ''
  });
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sendingInvites, setSendingInvites] = useState(false);
  const [message, setMessage] = useState('');

  const { user } = useAuthStore();

  // Fetch connections with profile data
  const fetchConnections = useCallback(async () => {
    if (!isOpen || !user?.id) return;
    
    try {
      setLoading(true);
      
      const { data: connectionsData, error: connectionsError } = await supabase
        .from('connections')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .eq('status', 'accepted');

      if (connectionsError) {
        console.error('Connections query error:', connectionsError);
        throw connectionsError;
      }

      if (!connectionsData || connectionsData.length === 0) {
        setConnections([]);
        return;
      }

      const friendIds = connectionsData.map(connection => 
        connection.sender_id === user.id ? connection.receiver_id : connection.sender_id
      );

      const uniqueFriendIds = [...new Set(friendIds)];

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', uniqueFriendIds);

      if (profilesError) {
        console.error('Profiles query error:', profilesError);
        throw profilesError;
      }

      const friends = profilesData.map(profile => ({
        id: profile.id,
        full_name: profile.full_name || profile.username,
        username: profile.username,
        avatar_url: profile.avatar_url,
        headline: profile.headline,
        industry: profile.industry,
        location: profile.location,
        current_company: profile.current_company,
        education: profile.education,
      }));

      setConnections(friends);
    } catch (error) {
      console.error('Error fetching connections:', error);
      toast.error('Failed to load connections');
    } finally {
      setLoading(false);
    }
  }, [isOpen, user?.id]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSelectedConnections([]);
      setShowFilters(false);
      setMessage('');
      setFilters({
        currentCompany: '',
        school: '',
        industry: '',
        location: ''
      });
    }
  }, [isOpen]);

  // Fetch connections when modal opens
  useEffect(() => {
    if (isOpen && user?.id) {
      fetchConnections();
    }
  }, [isOpen, user?.id, fetchConnections]);

  // Filter connections
  const filteredConnections = React.useMemo(() => {
    return connections.filter(connection => {
      const search = searchQuery.toLowerCase();
      const matchesSearch = 
        connection.full_name?.toLowerCase().includes(search) ||
        connection.headline?.toLowerCase().includes(search) ||
        connection.industry?.toLowerCase().includes(search);

      const matchesCompany = !filters.currentCompany || 
        (connection.current_company && connection.current_company.toLowerCase().includes(filters.currentCompany.toLowerCase()));
      
      const matchesSchool = !filters.school || 
        (connection.education && typeof connection.education === 'string' && 
          connection.education.toLowerCase().includes(filters.school.toLowerCase()));
      
      const matchesIndustry = !filters.industry || 
        (connection.industry && connection.industry.toLowerCase().includes(filters.industry.toLowerCase()));
      
      const matchesLocation = !filters.location || 
        (connection.location && connection.location.toLowerCase().includes(filters.location.toLowerCase()));

      return matchesSearch && matchesCompany && matchesSchool && matchesIndustry && matchesLocation;
    });
  }, [connections, searchQuery, filters]);

  const toggleConnectionSelection = useCallback((connectionId) => {
    setSelectedConnections(prev => {
      if (prev.includes(connectionId)) {
        return prev.filter(id => id !== connectionId);
      } else {
        return [...prev, connectionId];
      }
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedConnections.length === filteredConnections.length) {
      setSelectedConnections([]);
    } else {
      setSelectedConnections(filteredConnections.map(conn => conn.id));
    }
  }, [selectedConnections, filteredConnections]);

  const handleSendInvites = useCallback(async () => {
    if (!groupId) {
      toast.error('Group information is missing');
      return;
    }

    if (selectedConnections.length === 0) {
      toast.error('Please select at least one connection to invite');
      return;
    }
    
    try {
      setSendingInvites(true);
      
      const selectedUsers = selectedConnections.map(id => 
        connections.find(conn => conn.id === id)
      ).filter(Boolean);

      if (selectedUsers.length === 0) {
        toast.error('No valid connections selected');
        return;
      }

      // Insert into group_invitations — DB trigger fires notifications automatically
      const invitations = selectedUsers.map(selectedUser => ({
        group_id: groupId,
        invited_by: user.id,
        invited_user_id: selectedUser.id,
        status: 'pending',
        message: message || null,
        created_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from('group_invitations')
        .insert(invitations);

      if (error) {
        // Handle unique constraint violation (already invited)
        if (error.code === '23505') {
          toast.error('Some connections have already been invited to this group.');
        } else {
          console.error('Error inserting invitations:', error);
          toast.error('Failed to send invitations. Please try again.');
        }
        return;
      }

      toast.success(
        `✨ Group invitation sent to ${selectedUsers.length} connection${selectedUsers.length > 1 ? 's' : ''}!`
      );

      setSelectedConnections([]);
      setMessage('');

      if (onInviteSent) {
        onInviteSent(selectedUsers);
      }

      setTimeout(() => {
        onClose();
      }, 1500);

    } catch (error) {
      console.error('Error sending invitations:', error);
      toast.error('Failed to send invitations. Please try again.');
    } finally {
      setSendingInvites(false);
    }
  }, [groupId, selectedConnections, connections, user?.id, message, onInviteSent, onClose]);

  const removeSelectedConnection = useCallback((connectionId) => {
    setSelectedConnections(prev => prev.filter(id => id !== connectionId));
  }, []);

  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({
      currentCompany: '',
      school: '',
      industry: '',
      location: ''
    });
  }, []);

  const getSelectedConnectionDetails = useCallback((id) => {
    return connections.find(conn => conn.id === id);
  }, [connections]);

  const getAvatarUrl = useCallback((avatarUrl) => {
    if (!avatarUrl) return null;
    if (avatarUrl.startsWith('http')) return avatarUrl;
    return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${avatarUrl}`;
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Panel - Connections List */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Modal Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
            <h3 className="text-lg md:text-xl font-semibold text-gray-900 truncate">
              Invite to "{groupTitle}"
            </h3>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100 flex-shrink-0"
            >
              <FiX size={20} className="md:w-6 md:h-6" />
            </button>
          </div>

          {/* Search Bar */}
          <div className="p-4 border-b border-gray-200 sticky top-[73px] bg-white z-10">
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search by name, headline, or industry"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-500 text-sm md:text-base"
              />
            </div>
          </div>

          {/* Filters Section */}
          <div className="border-b border-gray-200">
            <div className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={filteredConnections.length > 0 && selectedConnections.length === filteredConnections.length}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="text-sm text-gray-700">{selectedConnections.length} selected</span>
                  </div>
                  {selectedConnections.length > 0 && (
                    <button 
                      onClick={() => setSelectedConnections([])}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Unselect all
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-800"
                >
                  <FiFilter size={16} />
                  <span>Filters</span>
                </button>
              </div>

              {showFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <input
                    type="text"
                    placeholder="Current company"
                    value={filters.currentCompany}
                    onChange={(e) => updateFilter('currentCompany', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-500"
                  />
                  <input
                    type="text"
                    placeholder="School"
                    value={filters.school}
                    onChange={(e) => updateFilter('school', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-500"
                  />
                  <input
                    type="text"
                    placeholder="Industry"
                    value={filters.industry}
                    onChange={(e) => updateFilter('industry', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-500"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={filters.location}
                    onChange={(e) => updateFilter('location', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-500"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      onClick={clearFilters}
                      className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-50 transition-colors"
                    >
                      Clear filters
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Message Input */}
          {selectedConnections.length > 0 && (
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a personal message (optional)..."
                className="w-full h-20 p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                maxLength="500"
              />
              <div className="text-xs text-gray-500 mt-2 text-right">
                {message.length} / 500 characters
              </div>
            </div>
          )}

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="text-gray-500">Loading connections...</div>
              </div>
            ) : (
              <div className="p-4 space-y-2">
                {filteredConnections.map((connection) => (
                  <div
                    key={connection.id}
                    className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors border ${
                      selectedConnections.includes(connection.id) 
                        ? 'border-blue-300 bg-blue-50' 
                        : 'border-transparent hover:bg-gray-50'
                    }`}
                    onClick={() => toggleConnectionSelection(connection.id)}
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedConnections.includes(connection.id)}
                        onChange={() => toggleConnectionSelection(connection.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      />
                      
                      {/* Avatar */}
                      <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {connection.avatar_url ? (
                          <img 
                            src={getAvatarUrl(connection.avatar_url)} 
                            alt={connection.full_name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        ) : null}
                        <FiUser className="text-white" size={18} />
                      </div>
                      
                      {/* Connection Info */}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 text-sm md:text-base truncate">
                          {connection.full_name}
                        </div>
                        <div className="text-gray-600 text-xs md:text-sm truncate">
                          {connection.headline || 'No headline'}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                          {connection.industry && (
                            <span className="truncate">💼 {connection.industry}</span>
                          )}
                          {connection.location && (
                            <span className="truncate">📍 {connection.location}</span>
                          )}
                        </div>
                      </div>
                      {selectedConnections.includes(connection.id) && (
                        <div className="w-5 h-5 md:w-6 md:h-6 bg-blue-600 rounded-full flex items-center justify-center ml-2 flex-shrink-0">
                          <FiCheck className="text-white" size={12} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {filteredConnections.length === 0 && !loading && (
                  <div className="text-center py-8 text-gray-500 text-sm md:text-base">
                    {connections.length === 0 ? 'No connections found.' : 'No connections found matching your search criteria.'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Selected Users */}
        {selectedConnections.length > 0 && (
          <div className="border-t md:border-t-0 md:border-l border-gray-200 flex flex-col max-h-[300px] md:max-h-full">
            {/* Selected Users Header */}
            <div className="p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">
                  Selected ({selectedConnections.length})
                </span>
                <button 
                  onClick={() => setSelectedConnections([])}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  Clear all
                </button>
              </div>
            </div>

            {/* Selected Users List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {selectedConnections.map(connectionId => {
                const connection = getSelectedConnectionDetails(connectionId);
                return (
                  <div key={connectionId} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {connection?.avatar_url ? (
                          <img 
                            src={getAvatarUrl(connection.avatar_url)} 
                            alt={connection.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FiUser className="text-white" size={12} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 text-sm truncate">
                          {connection?.full_name}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => removeSelectedConnection(connectionId)}
                      className="text-gray-400 hover:text-gray-600 p-1 flex-shrink-0"
                    >
                      <FiX size={14} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Invite Button */}
            <div className="p-4 border-t border-gray-200 sticky bottom-0 bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500">
                  {selectedConnections.length} connection{selectedConnections.length > 1 ? 's' : ''} selected
                </span>
              </div>
              <button
                onClick={handleSendInvites}
                disabled={sendingInvites}
                className="w-full py-2.5 md:py-3 text-sm md:text-base font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingInvites ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <FiSend size={16} />
                    <span>Send Invites</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InviteConnectionsModal;