"use client";

import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

const useStatusStore = create((set, get) => ({
  // State
  statuses: [],
  myStatuses: [],
  currentStatus: null,
  statusFeed: [],
  isLoading: false,
  isUploading: false,
  error: null,

  // Actions
  setCurrentStatus: (status) => set({ currentStatus: status }),
  
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),

  // Fetch status feed
  fetchStatusFeed: async () => {
    try {
      set({ isLoading: true, error: null });

      const { data, error } = await supabase.rpc('get_status_feed');

      if (error) throw error;

      set({
        statusFeed: data || [],
        isLoading: false
      });

      console.log('Status feed fetched successfully:', data?.length || 0, 'items');
    } catch (error) {
      console.error('Error fetching status feed:', error.message || error);
      set({
        statusFeed: [],
        isLoading: false,
        error: error.message || 'Failed to fetch status feed. Please try again.'
      });
    }
  },

  // Fetch user's own statuses
  fetchMyStatuses: async (userId) => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .rpc('get_user_statuses_with_views', { target_user_id: userId });

      if (error) throw error;

      set({ myStatuses: data || [] });

      console.log('My statuses fetched successfully:', data?.length || 0, 'items');
    } catch (error) {
      console.error('Error fetching my statuses:', error.message || error);
      set({ error: error.message || 'Failed to fetch your statuses. Please try again.' });
    }
  },

  // Create text status
  createTextStatus: async (content, backgroundColor = '#000000', textColor = '#FFFFFF', fontSize = 16, privacyLevel = 'public') => {
    const { data, error: authError } = await supabase.auth.getUser();
    if (authError || !data?.user) {
      set({ error: 'User not authenticated' });
      return null;
    }

    try {
      set({ isUploading: true, error: null });

      const { data: statusData, error } = await supabase
        .from('statuses')
        .insert({
          user_id: data.user.id,
          content,
          media_type: 'text',
          background_color: backgroundColor,
          text_color: textColor,
          font_size: fontSize,
          privacy_level: privacyLevel
        })
        .select()
        .single();

      if (error) throw error;

      // Add to local state
      set(state => ({
        myStatuses: [statusData, ...state.myStatuses],
        isUploading: false
      }));

      // Refresh feed
      get().fetchStatusFeed();

      return statusData;
    } catch (error) {
      console.error('Error creating text status:', error);
      set({ 
        isUploading: false, 
        error: error.message 
      });
      return null;
    }
  },

  // Create media status
  createMediaStatus: async (file, content = '', privacyLevel = 'public') => {
    const { data, error: authError } = await supabase.auth.getUser();
    if (authError || !data?.user) {
      set({ error: 'User not authenticated' });
      return null;
    }

    try {
      set({ isUploading: true, error: null });

      // Upload media file
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `status-media/${data.user.id}/${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('chat-files')
        .getPublicUrl(filePath);

      // Determine media type
      const mediaType = file.type.startsWith('video/') ? 'video' : 'image';

      // Create status
      const { data: statusData, error } = await supabase
        .from('statuses')
        .insert({
          user_id: data.user.id,
          content,
          media_url: publicUrl,
          media_type: mediaType,
          privacy_level: privacyLevel
        })
        .select()
        .single();

      if (error) throw error;

      // Add to local state
      set(state => ({
        myStatuses: [statusData, ...state.myStatuses],
        isUploading: false
      }));

      // Refresh feed
      get().fetchStatusFeed();

      return statusData;
    } catch (error) {
      console.error('Error creating media status:', error);
      set({ 
        isUploading: false, 
        error: error.message 
      });
      return null;
    }
  },

  // View status (record view and increment count)
  viewStatus: async (statusId, userId) => {
    if (!userId) return;

    try {
      // Record the view
      const { error } = await supabase
        .from('status_views')
        .upsert({
          status_id: statusId,
          viewer_id: userId
        });

      if (error && error.code !== '23505') { // Ignore duplicate key errors
        throw error;
      }

      // Update local state to mark as viewed
      set(state => ({
        statusFeed: state.statusFeed.map(status =>
          status.id === statusId
            ? { ...status, user_viewed: true, view_count: status.view_count + 1 }
            : status
        )
      }));

    } catch (error) {
      console.error('Error recording status view:', error);
    }
  },

  // Add reaction to status
  addStatusReaction: async (statusId, emoji, userId) => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('status_reactions')
        .insert({
          status_id: statusId,
          user_id: userId,
          emoji: emoji
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error adding status reaction:', error);
    }
  },

  // Remove reaction from status
  removeStatusReaction: async (statusId, emoji, userId) => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('status_reactions')
        .delete()
        .eq('status_id', statusId)
        .eq('user_id', userId)
        .eq('emoji', emoji);

      if (error) throw error;
    } catch (error) {
      console.error('Error removing status reaction:', error);
    }
  },

  // Delete status
  deleteStatus: async (statusId) => {
    try {
      const { error } = await supabase
        .from('statuses')
        .update({ is_active: false })
        .eq('id', statusId);

      if (error) throw error;

      // Remove from local state
      set(state => ({
        myStatuses: state.myStatuses.filter(status => status.id !== statusId),
        statusFeed: state.statusFeed.filter(status => status.id !== statusId)
      }));

    } catch (error) {
      console.error('Error deleting status:', error);
      set({ error: error.message });
    }
  },

  // Get status viewers
  getStatusViewers: async (statusId) => {
    try {
      const { data, error } = await supabase
        .from('status_views')
        .select(`
          viewed_at,
          profiles(id, full_name, avatar_url)
        `)
        .eq('status_id', statusId)
        .order('viewed_at', { ascending: false });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching status viewers:', error);
      return [];
    }
  },

  // Get status reactions
  getStatusReactions: async (statusId) => {
    try {
      const { data, error } = await supabase
        .from('status_reactions')
        .select(`
          emoji,
          created_at,
          profiles(id, full_name, avatar_url)
        `)
        .eq('status_id', statusId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by emoji
      const grouped = {};
      data?.forEach(reaction => {
        if (!grouped[reaction.emoji]) {
          grouped[reaction.emoji] = [];
        }
        grouped[reaction.emoji].push(reaction);
      });

      return grouped;
    } catch (error) {
      console.error('Error fetching status reactions:', error);
      return {};
    }
  },

  // Setup real-time subscriptions
  setupRealtimeSubscriptions: () => {
    // Subscribe to new statuses
    const statusSubscription = supabase
      .channel('statuses')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'statuses' },
        (payload) => {
          const newStatus = payload.new;
          // Refresh feed to get the new status with user info
          get().fetchStatusFeed();
        }
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'statuses' },
        (payload) => {
          const updatedStatus = payload.new;
          if (!updatedStatus.is_active) {
            // Status was deleted, remove from feed
            set(state => ({
              statusFeed: state.statusFeed.filter(status => status.id !== updatedStatus.id)
            }));
          }
        }
      )
      .subscribe();

    return () => {
      statusSubscription.unsubscribe();
    };
  },

  // Get time remaining for status
  getTimeRemaining: (expiresAt) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) return 'Expired';
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  },

  // Check if status is expired
  isStatusExpired: (expiresAt) => {
    return new Date(expiresAt) <= new Date();
  }
}));

export default useStatusStore;
