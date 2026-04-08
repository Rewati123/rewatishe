import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import  profileService  from "@/lib/services/shared/profile-service"

/**
 * Profile store using Zustand
 */
export const useProfileStore = create()(
  persist(
    (set, get) => ({
      // Profile data
      profile: null,
      experiences: [],
      education: [],
      skills: [],
      profileViews: [],

      // UI state
      isLoading: false,
      isEditing: false,
      editingSection: null,
      error: null,

      // Modal state
      showEditModal: false,
      editModalData: null,
      editModalType: null,

      // State setters
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      setEditing: (editing, section = null) => set({ isEditing: editing, editingSection: section }),

      // Modal actions
      openEditModal: (type, data = null) =>
        set({
          showEditModal: true,
          editModalType: type,
          editModalData: data,
        }),

      closeEditModal: () =>
        set({
          showEditModal: false,
          editModalType: null,
          editModalData: null,
        }),
    // Profile operations
      loadCompleteProfile: async (userId) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.getCompleteProfile(userId)

          if (response.success && response.data) {
            set({
              profile: response.data.profile,
              experiences: response.data.experiences,
              education: response.data.education,
              skills: response.data.skills,
            })
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to load profile"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      updateProfile: async (userId, updates) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.updateProfile(userId, updates)

          if (response.success && response.data) {
            set({ profile: response.data })
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to update profile"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      uploadAvatar: async (userId, file) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.uploadAvatar(userId, file)

          if (response.success && response.data) {
            set((state) => ({
              profile: state.profile ? { ...state.profile, avatar_url: response.data.avatar_url } : null,
            }))
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to upload avatar"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      // Experience operations
      addExperience: async (userId, experience) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.addExperience(userId, experience)

          if (response.success && response.data) {
            set((state) => ({
              experiences: [response.data, ...state.experiences],
            }))
            get().closeEditModal()
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to add experience"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      updateExperience: async (experienceId, updates) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.updateExperience(experienceId, updates)

          if (response.success && response.data) {
            set((state) => ({
              experiences: state.experiences.map((exp) => (exp.id === experienceId ? response.data : exp)),
            }))
            get().closeEditModal()
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to update experience"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      deleteExperience: async (experienceId) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.deleteExperience(experienceId)

          if (response.success) {
            set((state) => ({
              experiences: state.experiences.filter((exp) => exp.id !== experienceId),
            }))
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to delete experience"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      // Education operations
      addEducation: async (userId, education) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.addEducation(userId, education)

          if (response.success && response.data) {
            set((state) => ({
              education: [response.data, ...state.education],
            }))
            get().closeEditModal()
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to add education"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      updateEducation: async (educationId, updates) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.updateEducation(educationId, updates)

          if (response.success && response.data) {
            set((state) => ({
              education: state.education.map((edu) => (edu.id === educationId ? response.data : edu)),
            }))
            get().closeEditModal()
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to update education"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      deleteEducation: async (educationId) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.deleteEducation(educationId)

          if (response.success) {
            set((state) => ({
              education: state.education.filter((edu) => edu.id !== educationId),
            }))
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to delete education"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      // Skills operations
      addSkill: async (userId, skill) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.addSkill(userId, skill)

          if (response.success && response.data) {
            set((state) => ({
              skills: [...state.skills, response.data],
            }))
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to add skill"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      deleteSkill: async (skillId) => {
        set({ isLoading: true, error: null })

        try {
          const response = await profileService.deleteSkill(skillId)

          if (response.success) {
            set((state) => ({
              skills: state.skills.filter((skill) => skill.id !== skillId),
            }))
          } else {
            set({ error: response.error })
          }

          return response
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to delete skill"
          set({ error: errorMessage })
          return { data: null, error: errorMessage, success: false }
        } finally {
          set({ isLoading: false })
        }
      },

      // Profile views
      recordProfileView: async (profileUserId, viewerUserId) => {
        try {
          await profileService.recordProfileView(profileUserId, viewerUserId)
        } catch (error) {
          console.warn("Failed to record profile view:", error)
        }
      },

      loadProfileViews: async (userId) => {
        try {
          const response = await profileService.getProfileViews(userId)

          if (response.success && response.data) {
            set({ profileViews: response.data })
          }

          return response
        } catch (error) {
          console.warn("Failed to load profile views:", error)
          return { data: null, error: error.message, success: false }
        }
      },

      // Clear profile data
      clearProfile: () =>
        set({
          profile: null,
          experiences: [],
          education: [],
          skills: [],
          profileViews: [],
          error: null,
          isEditing: false,
          editingSection: null,
        }),
    }),
    {
      name: "profile-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        profile: state.profile,
        experiences: state.experiences,
        education: state.education,
        skills: state.skills,
      }),
    },
  ),
)
