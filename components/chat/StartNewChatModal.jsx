"use client";

import { useState, useEffect } from 'react';
import { X, Search, User } from 'lucide-react';
import useChatStore from '@/stores/chat-store';
import useAuthStore from '@/stores/authStore';
import { useRouter } from 'next/navigation';

export default function StartNewChatModal({ isOpen, onClose }) {
  const { user } = useAuthStore();
  const { fetchAvailableUsers, startChatWithUser } = useChatStore();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen]);

  // Debounced search effect
  useEffect(() => {
    const searchUsers = async () => {
      if (searchText.trim()) {
        setIsSearching(true);
        try {
          // Search the database directly for users by name
          const searchResults = await searchUsersByName(searchText.trim());
          setFilteredUsers(searchResults);
        } catch (error) {
          console.error('Error searching users:', error);
          // Fallback to local filtering
          const filtered = users.filter(user =>
            user.full_name?.toLowerCase().includes(searchText.toLowerCase())
          );
          setFilteredUsers(filtered);
        } finally {
          setIsSearching(false);
        }
      } else {
        // Show initial users when no search text
        setFilteredUsers(users);
        setIsSearching(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300); // Debounce search by 300ms
    return () => clearTimeout(timeoutId);
  }, [searchText, users]);

  const loadUsers = async () => {
    setIsLoading(true);
    const availableUsers = await fetchAvailableUsers();
    // Filter out current user
    const otherUsers = availableUsers.filter(u => u.id !== user?.id);
    setUsers(otherUsers);
    setFilteredUsers(otherUsers);
    setIsLoading(false);
  };

  const searchUsersByName = async (searchQuery) => {
    try {
      // Import supabase at function level to avoid SSR issues
      const { supabase } = await import('@/lib/supabase');
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, role, occupation, business_name')
        .in('role', ['U', 'V']) // Customer, Vendor, or Admin
        .eq('gender', true) // Verified gender
        .eq('is_verified', true) // Verified users only
        .ilike('full_name', `%${searchQuery}%`) // Case-insensitive search
        .neq('id', user?.id) // Exclude current user
        .order('full_name')
        .limit(20); // Limit results to 20

      if (error) {
        console.error('Search error:', error);
        throw error;
      }

      console.log('searchUsersByName - query:', searchQuery, 'resultCount:', data?.length ?? 0, 'data:', data);

      return data || [];
        } catch (error) {
      console.error('Error searching users by name:', error);
      return [];
        }
      };

  const handleStartChat = async (targetUser) => {
    if (!user || !targetUser) return;
    
    setIsLoading(true);
    try {
      await startChatWithUser(user.id, targetUser.id, targetUser.full_name);
      onClose();
      router.push('/chat');
    } catch (error) {
      console.error('Failed to start chat:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Start New Chat</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        {/* Users List */}
        <div className="flex-1 overflow-y-auto">
          {(isLoading || isSearching) ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
              <span className="ml-2 text-gray-600">
                {isSearching ? 'Searching...' : 'Loading...'}
              </span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {searchText ? `No users found for "${searchText}"` : 'No verified users available'}
            </div>
          ) : (
            <div className="divide-y">
              {filteredUsers.map((targetUser) => (
                <div
                  key={targetUser.id}
                  onClick={() => handleStartChat(targetUser)}
                  className="flex items-center p-4 hover:bg-gray-50 cursor-pointer"
                >
                  {targetUser.avatar_url ? (
                    <img
                      src={targetUser.avatar_url}
                      alt={targetUser.full_name}
                      className="w-10 h-10 rounded-full object-cover mr-3"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center mr-3">
                      <User className="w-5 h-5 text-gray-500" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">
                      {targetUser.full_name || 'Unknown User'}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {targetUser.occupation || targetUser.business_name || 'Member'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}