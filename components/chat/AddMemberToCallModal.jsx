"use client";

import { useState, useEffect } from 'react';
import { X, Search, User, Phone, Video } from 'lucide-react';
import useAuthStore from '@/stores/authStore';

export default function AddMemberToCallModal({ isOpen, onClose, onAddMember, currentParticipants = [] }) {
  const { user } = useAuthStore();
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Debounced search effect
  useEffect(() => {
    const searchUsers = async () => {
      if (searchText.trim()) {
        setIsSearching(true);
        try {
          const searchResults = await searchUsersByName(searchText.trim());
          setFilteredUsers(searchResults);
        } catch (error) {
          console.error('Error searching users:', error);
          setFilteredUsers([]);
        } finally {
          setIsSearching(false);
        }
      } else {
        setFilteredUsers([]);
        setIsSearching(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300);
    return () => clearTimeout(timeoutId);
  }, [searchText]);

  const searchUsersByName = async (searchQuery) => {
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, role, occupation, business_name')
        .in('role', ['U', 'V'])
        .eq('gender', true)
        .eq('is_verified', true)
        .ilike('full_name', `%${searchQuery}%`)
        .neq('id', user?.id)
        .order('full_name')
        .limit(20);

      if (error) throw error;
      
      // Filter out existing participants
      const existingIds = currentParticipants.map(p => p.id);
      return (data || []).filter(p => !existingIds.includes(p.id));
    } catch (error) {
      console.error('Error searching users by name:', error);
      return [];
    }
  };

  const handleAddClick = async (targetUser) => {
    if (!user || !targetUser) return;
    onAddMember(targetUser);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[80vh] animate-in fade-in zoom-in-95 duration-200">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">Add Member to Call</h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-4 border-b bg-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500 transition-all"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {isSearching ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
            </div>
          ) : filteredUsers.length > 0 ? (
            <div className="space-y-1">
              {filteredUsers.map((targetUser) => (
                <button
                  key={targetUser.id}
                  onClick={() => handleAddClick(targetUser)}
                  disabled={isLoading}
                  className="w-full p-3 flex items-center gap-3 hover:bg-gray-50 rounded-xl transition-colors group text-left"
                >
                  <div className="relative">
                    {targetUser.avatar_url ? (
                      <img
                        src={targetUser.avatar_url}
                        alt={targetUser.full_name}
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-100 group-hover:ring-pink-100 transition-all"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center ring-2 ring-gray-50 group-hover:ring-pink-50 transition-all">
                        <User size={20} className="text-gray-400" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {targetUser.full_name || targetUser.business_name || 'Unknown User'}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">
                      {targetUser.occupation || targetUser.role === 'V' ? 'Vendor' : 'Member'}
                    </p>
                  </div>

                  <div className="p-2 bg-green-50 text-green-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                     <Phone size={18} />
                  </div>
                </button>
              ))}
            </div>
          ) : searchText ? (
            <div className="text-center py-8 text-gray-500">
              No users found matching "{searchText}"
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              Type to search for people to add
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
