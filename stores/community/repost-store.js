import { create } from "zustand";
import { repostService } from "@/lib/services/community/repost-service";
import useAuthStore from '@/stores/authStore'

export const useRepostStore = create((set, get) => ({
  userRepostedPosts: new Set(),
  repostCounts: {},

  loadInitialRepostStatus: async (postIds) => {
    try {
      // Use the hook version to get state
      const userId = useAuthStore.getState().user?.id;
      
      if (!userId || !postIds?.length) return;

      const repostedSet = await repostService.getMultipleRepostStatuses(postIds, userId);
      set((state) => ({
        userRepostedPosts: new Set([...state.userRepostedPosts, ...repostedSet])
      }));
    } catch (error) {
      console.error("Failed to load repost status:", error);
    }
  },

  toggleRepost: async (postId, comment = null) => {
    // Use the hook version to get state
    const userId = useAuthStore.getState().user?.id;

    if (!userId) {
      return { success: false, error: "Please login to repost" };
    }

    const isCurrentlyReposted = get().userRepostedPosts.has(postId);

    // Optimistic update
    set((state) => {
      const newSet = new Set(state.userRepostedPosts);
      const newCounts = { ...state.repostCounts };

      if (isCurrentlyReposted) {
        newSet.delete(postId);
        newCounts[postId] = (newCounts[postId] || 1) - 1;
      } else {
        newSet.add(postId);
        newCounts[postId] = (newCounts[postId] || 0) + 1;
      }

      return {
        userRepostedPosts: newSet,
        repostCounts: newCounts
      };
    });

    try {
      await repostService.toggleRepost(postId, userId, comment);
      return { success: true };
    } catch (error) {
      // Revert on error
      set((state) => {
        const newSet = new Set(state.userRepostedPosts);
        const newCounts = { ...state.repostCounts };

        if (isCurrentlyReposted) {
          newSet.add(postId);
          newCounts[postId] = (newCounts[postId] || 0) + 1;
        } else {
          newSet.delete(postId);
          newCounts[postId] = (newCounts[postId] || 1) - 1;
        }

        return {
          userRepostedPosts: newSet,
          repostCounts: newCounts
        };
      });

      return { success: false, error: error.message };
    }
  },

  createRepostWithComment: async (postId, comment) => {
    const userId = useAuthStore.getState().user?.id;

    if (!userId) {
      return { success: false, error: "Please login to repost" };
    }

    if (get().userRepostedPosts.has(postId)) {
      return { success: false, error: "You've already reposted this" };
    }

    if (!comment?.trim()) {
      return { success: false, error: "Please add your thoughts" };
    }

    // Optimistic update
    set((state) => {
      const newSet = new Set(state.userRepostedPosts);
      const newCounts = { ...state.repostCounts };

      newSet.add(postId);
      newCounts[postId] = (newCounts[postId] || 0) + 1;

      return {
        userRepostedPosts: newSet,
        repostCounts: newCounts
      };
    });

    try {
      const result = await repostService.createRepostWithComment(postId, userId, comment);
      if (result.success) {
        return { success: true, data: result.data };
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      // Revert on error
      set((state) => {
        const newSet = new Set(state.userRepostedPosts);
        const newCounts = { ...state.repostCounts };

        newSet.delete(postId);
        newCounts[postId] = (newCounts[postId] || 1) - 1;

        return {
          userRepostedPosts: newSet,
          repostCounts: newCounts
        };
      });

      return { success: false, error: error.message };
    }
  },

  setRepostCount: (postId, count) => {
    if (typeof count !== "number" || count < 0) return;
    set((state) => ({
      repostCounts: {
        ...state.repostCounts,
        [postId]: count
      }
    }));
  },

  setRepostCounts: (countsMap) => {
    set((state) => ({
      repostCounts: {
        ...state.repostCounts,
        ...countsMap
      }
    }));
  }
}));
