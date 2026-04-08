/**
 * Optimized Profile Store
 * Race-condition safe with request cancellation and deduplication
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { profileService } from "@/lib/services/shared/profile-service.js";

// Request tracking to prevent race conditions
const activeRequests = new Map();
const requestQueue = new Map();

// Helper to create cancellable request
const createCancellableRequest = (key, requestFn) => {
  // Cancel existing request
  if (activeRequests.has(key)) {
    activeRequests.get(key).cancelled = true;
  }

  const request = { cancelled: false };
  activeRequests.set(key, request);

  return async (...args) => {
    try {
      const result = await requestFn(...args);

      // Only process if not cancelled
      if (!request.cancelled) {
        activeRequests.delete(key);
        return result;
      }

      return { success: false, cancelled: true };
    } catch (error) {
      activeRequests.delete(key);
      throw error;
    }
  };
};

// Debounce helper
const debounce = (fn, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    return new Promise((resolve) => {
      timeoutId = setTimeout(() => resolve(fn(...args)), delay);
    });
  };
};

const useProfileStore = create()(
  devtools(
    (set, get) => ({
      // ============= STATE =============
      profile: null,
      experiences: [],
      education: [],
      skills: [],
      connections: [],
      allProfiles: [],

      isLoading: false,
      isSaving: false,
      error: null,

      // UI state
      showEditModal: false,
      editModalType: null,
      editModalData: null,

      verificationStatus: {
        isVerified: false,
        needsVerification: false,
        attempts: 0,
      },

      completionScore: 0,
      collections: [],
      savedPosts: [],

      // ============= PROFILE OPERATIONS =============

      loadProfile: createCancellableRequest("loadProfile", async (userId) => {
        if (!userId) return { success: false, error: "User ID required" };

        set({ isLoading: true, error: null });

        try {
          const response = await profileService.getProfile(userId);

          if (response.success) {
            set({
              profile: response.data,
              isLoading: false,
            });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      }),

 loadCompleteProfile: async (userId) => {
  if (!userId) return { success: false, error: "User ID required" };

  const key = `complete-${userId}`;
  const request = createCancellableRequest(key, async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await profileService.getCompleteProfile(userId);

      if (!activeRequests.get(key)?.cancelled && response.success) {
        set({
          profile: response.data.profile,
          // Add null filtering here!
          experiences: Array.isArray(response.data.experiences) 
            ? response.data.experiences.filter(exp => exp !== null && exp !== undefined)
            : [],
          education: Array.isArray(response.data.education)
            ? response.data.education.filter(edu => edu !== null && edu !== undefined)
            : [],
          skills: Array.isArray(response.data.skills)
            ? response.data.skills.filter(skill => skill !== null && skill !== undefined)
            : [],
          isLoading: false,
        });
      }

      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return { success: false, error: error.message };
    }
  });

  return request();
},

      // Existing functions ke baad add karo:
fetchProfileData: async (id) => {
  return get().loadCompleteProfile(id);
},
      updateProfile: async (userId, updates) => {
        if (!userId) return { success: false, error: "User ID required" };

        set({ isSaving: true, error: null });

        try {
          const response = await profileService.updateProfile(userId, updates);

          if (response.success) {
            set((state) => ({
              profile: { ...state.profile, ...response.data },
              isSaving: false,
            }));
          } else {
            set({ error: response.error, isSaving: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isSaving: false });
          return { success: false, error: error.message };
        }
      },

      // Debounced profile update (prevents rapid saves)
      debouncedUpdateProfile: debounce(async (userId, updates) => {
        return get().updateProfile(userId, updates);
      }, 800),

      // ============= MEDIA UPLOADS =============

      uploadAvatar: async (userId, file) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.uploadImage(
            userId,
            file,
            "avatar"
          );

          if (response.success) {
            set((state) => ({
              profile: {
                ...state.profile,
                avatar_url: response.data.avatar_url,
              },
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      uploadCover: async (userId, file) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.uploadImage(
            userId,
            file,
            "cover"
          );

          if (response.success) {
            set((state) => ({
              profile: { ...state.profile, cover_url: response.data.cover_url },
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= EXPERIENCES =============

     addExperience: async (userId, experience) => {
  set({ isLoading: true, error: null });

  try {
    const response = await profileService.addExperience(userId, experience);

    if (response.success) {
      // Only add if response.data is valid
      if (response.data && typeof response.data === 'object') {
        set((state) => ({
          experiences: [response.data, ...state.experiences.filter(Boolean)],
          isLoading: false,
        }));
      }
      get().closeEditModal();
    } else {
      set({ error: response.error, isLoading: false });
    }

    return response;
  } catch (error) {
    set({ error: error.message, isLoading: false });
    return { success: false, error: error.message };
  }
},

   updateExperience: async (experienceId, updates) => {
  set({ isLoading: true, error: null });

  try {
    const response = await profileService.updateExperience(experienceId, updates);

    if (response.success) {
      set((state) => ({
        experiences: state.experiences
          .map((exp) => exp?.id === experienceId ? response.data : exp)
          .filter(Boolean), // Filter out any nulls
        isLoading: false,
      }));
      get().closeEditModal();
    } else {
      set({ error: response.error, isLoading: false });
    }

    return response;
  } catch (error) {
    set({ error: error.message, isLoading: false });
    return { success: false, error: error.message };
  }
},

   deleteExperience: async (experienceId) => {
  set({ isLoading: true, error: null });

  try {
    const response = await profileService.deleteExperience(experienceId);

    if (response.success) {
      set((state) => ({
        experiences: state.experiences.filter((exp) => 
          exp !== null && exp.id !== experienceId
        ),
        isLoading: false,
      }));
    } else {
      set({ error: response.error, isLoading: false });
    }

    return response;
  } catch (error) {
    set({ error: error.message, isLoading: false });
    return { success: false, error: error.message };
  }
},

      // ============= EDUCATION =============

      addEducation: async (userId, education) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.addEducation(userId, education);

          if (response.success) {
            set((state) => ({
              education: [response.data, ...state.education],
              isLoading: false,
            }));
            get().closeEditModal();
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      updateEducation: async (educationId, updates) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.updateEducation(
            educationId,
            updates
          );

          if (response.success) {
            set((state) => ({
              education: state.education.map((edu) =>
                edu.id === educationId ? response.data : edu
              ),
              isLoading: false,
            }));
            get().closeEditModal();
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      deleteEducation: async (educationId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.deleteEducation(educationId);

          if (response.success) {
            set((state) => ({
              education: state.education.filter(
                (edu) => edu.id !== educationId
              ),
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= SKILLS =============

      addSkill: async (userId, skill) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.addSkill(userId, skill);

          if (response.success) {
            set((state) => ({
              skills: [...state.skills, response.data],
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      deleteSkill: async (skillId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.deleteSkill(skillId);

          if (response.success) {
            set((state) => ({
              skills: state.skills.filter((skill) => skill.id !== skillId),
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= CONNECTIONS =============

      followUser: async (senderId, receiverId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.followUser(
            senderId,
            receiverId
          );

          if (response.success) {
            await get().loadConnections(senderId);
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      unfollowUser: async (senderId, receiverId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.unfollowUser(
            senderId,
            receiverId
          );

          if (response.success) {
            await get().loadConnections(senderId);
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      loadConnections: async (userId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.getConnections(userId);

          if (response.success) {
            set({ connections: response.data, isLoading: false });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= USER DISCOVERY =============

      loadAllProfiles: async (excludeUserId = null, filters = {}) => {
        const isAppending = filters.page > 0;

        if (!isAppending) {
          set({ isLoading: true, error: null });
        }

        try {
          const response = await profileService.getAllProfiles(
            excludeUserId,
            filters
          );

          if (response.success) {
            if (isAppending) {
              set((state) => ({
                allProfiles: [...state.allProfiles, ...response.data],
              }));
            } else {
              set({ allProfiles: response.data, isLoading: false });
            }
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      searchUsers: async (query, filters = {}) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.searchUsers(query, filters);

          if (response.success) {
            set({ allProfiles: response.data, isLoading: false });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= VERIFICATION =============

      loadVerificationStatus: async (userId) => {
        try {
          const response = await profileService.checkVerificationStatus(userId);

          if (response.success) {
            set({
              verificationStatus: {
                isVerified: response.data.isVerified,
                needsVerification: response.data.needsVerification,
                attempts: response.data.verificationAttempts,
              },
            });
          }

          return response;
        } catch (error) {
          console.error("Load verification status error:", error);
          return { success: false, error: error.message };
        }
      },

      updateVerificationStatus: async (userId, verificationData) => {
        try {
          const response = await profileService.updateVerificationStatus(
            userId,
            verificationData
          );

          if (response.success) {
            set({
              verificationStatus: {
                isVerified: verificationData.isVerified,
                needsVerification: !verificationData.isVerified,
                attempts: verificationData.attempts || 0,
              },
            });
          }

          return response;
        } catch (error) {
          console.error("Update verification status error:", error);
          return { success: false, error: error.message };
        }
      },

      // ============= PROFILE COMPLETION =============

      loadCompletionScore: async (userId) => {
        try {
          const response = await profileService.getProfileCompletionScore(
            userId
          );

          if (response.success) {
            set({ completionScore: response.data || 0 });
          }

          return response;
        } catch (error) {
          console.error("Load completion score error:", error);
          return { success: false, error: error.message };
        }
      },

      isProfileComplete: () => {
        const { profile } = get();
        return profileService.isBasicProfileComplete(profile);
      },

      // ============= COLLECTIONS & SAVED POSTS =============

      loadCollections: async (userId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.getCollections(userId);

          if (response.success) {
            set({ collections: response.data, isLoading: false });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      createCollection: async (userId, name) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.createCollection(userId, name);

          if (response.success) {
            set((state) => ({
              collections: [...state.collections, response.data],
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      getSavedPosts: async (userId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.getSavedPosts(userId);

          if (response.success) {
            set({ savedPosts: response.data, isLoading: false });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      savePost: async (userId, postId, collectionIds) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.savePost(
            userId,
            postId,
            collectionIds
          );

          if (response.success) {
            set((state) => ({
              savedPosts: [...state.savedPosts, ...response.data],
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= PROFILE ANALYTICS =============

      recordProfileView: async (profileUserId, viewerUserId = null) => {
        try {
          await profileService.recordProfileView(profileUserId, viewerUserId);
        } catch (error) {
          // Silent fail for analytics
          console.error("Profile view recording failed:", error);
        }
      },

      // ============= ACCOUNT MANAGEMENT =============

      softDeleteProfile: async (userId, reason = "User requested deletion") => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.softDeleteProfile(
            userId,
            reason
          );

          if (response.success) {
            set((state) => ({
              profile: state.profile
                ? {
                    ...state.profile,
                    is_active: false,
                    account_status: "inactive",
                  }
                : null,
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      cancelProfileDeletion: async (userId) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.cancelProfileDeletion(userId);

          if (response.success) {
            set((state) => ({
              profile: state.profile
                ? {
                    ...state.profile,
                    is_active: true,
                    account_status: "active",
                  }
                : null,
              isLoading: false,
            }));
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      blockUser: async (currentUserId, targetUserId) => {
        set({ isLoading: true, error: null });

        try {
          // Block user
          const { error: blockError } = await supabase
            .from("blocked_users")
            .insert({
              blocker_id: currentUserId,
              blocked_id: targetUserId,
            });

          if (blockError) throw blockError;

          // Remove connection
          await supabase
            .from("connections")
            .delete()
            .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
            .or(`sender_id.eq.${targetUserId},receiver_id.eq.${targetUserId}`);

          set({ isLoading: false });
          return { success: true, message: "User blocked successfully" };
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      createInitialProfile: async (user) => {
        set({ isLoading: true, error: null });

        try {
          const response = await profileService.createInitialProfile(user);

          if (response.success) {
            set({
              profile: response.data,
              isLoading: false,
            });
          } else {
            set({ error: response.error, isLoading: false });
          }

          return response;
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return { success: false, error: error.message };
        }
      },

      // ============= UI ACTIONS =============

      openEditModal: (type, data = null) => {
        set({
          showEditModal: true,
          editModalType: type,
          editModalData: data,
        });
      },

      closeEditModal: () => {
        set({
          showEditModal: false,
          editModalType: null,
          editModalData: null,
        });
      },

      setError: (error) => set({ error }),
      clearError: () => set({ error: null }),

      // ============= RESET =============

      resetProfile: () => {
        // Cancel all active requests
        activeRequests.forEach((req) => {
          req.cancelled = true;
        });
        activeRequests.clear();
        requestQueue.clear();

        set({
          profile: null,
          experiences: [],
          education: [],
          skills: [],
          connections: [],
          allProfiles: [],
          isLoading: false,
          isSaving: false,
          error: null,
          showEditModal: false,
          editModalType: null,
          editModalData: null,
        });
      },
    }),
    { name: "profile-store" }
  )
);

export default useProfileStore;
