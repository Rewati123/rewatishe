import { create } from "zustand"
import { jobService } from "@/services/job-service"

/**
 * Job Store - Manages job-related state using Zustand
 */
export const useJobStore = create((set, get) => ({
  // State
  jobs: [],
  currentJob: null,
  userApplications: [],
  savedJobs: [],
  postedJobs: [],
  jobApplications: [],
  filters: {
    query: "",
    location: "",
    jobType: "",
    experienceLevel: "",
    isRemote: null,
  },
  availableFilters: {
    jobTypes: [],
    experienceLevels: [],
    locations: [],
  },
  pagination: {
    limit: 20,
    offset: 0,
    hasMore: true,
  },
  loading: {
    jobs: false,
    currentJob: false,
    applications: false,
    applying: false,
    saving: false,
  },
  error: null,
  searchQuery: "",
  selectedTab: "all", // all, applications, saved, posted

  // Actions
  /**
   * Search and load jobs
   */
  searchJobs: async (resetPagination = true) => {
    const state = get()

    if (resetPagination) {
      set((state) => ({
        ...state,
        pagination: { ...state.pagination, offset: 0, hasMore: true },
        jobs: [],
      }))
    }

    set((state) => ({
      ...state,
      loading: { ...state.loading, jobs: true },
      error: null,
    }))

    try {
      const result = await jobService.searchJobs({
        ...state.filters,
        limit: state.pagination.limit,
        offset: resetPagination ? 0 : state.pagination.offset,
      })

      if (result.success) {
        set((state) => ({
          ...state,
          jobs: resetPagination ? result.data : [...state.jobs, ...result.data],
          pagination: {
            ...state.pagination,
            offset: resetPagination ? result.data.length : state.pagination.offset + result.data.length,
            hasMore: result.hasMore,
          },
          loading: { ...state.loading, jobs: false },
        }))
      } else {
        set((state) => ({
          ...state,
          error: result.error,
          loading: { ...state.loading, jobs: false },
        }))
      }
    } catch (error) {
      set((state) => ({
        ...state,
        error: error.message,
        loading: { ...state.loading, jobs: false },
      }))
    }
  },

  /**
   * Load more jobs (pagination)
   */
  loadMoreJobs: async () => {
    const state = get()
    if (!state.pagination.hasMore || state.loading.jobs) return

    await state.searchJobs(false)
  },

  /**
   * Set search filters
   */
  setFilters: (newFilters) => {
    set((state) => ({
      ...state,
      filters: { ...state.filters, ...newFilters },
    }))
  },

  /**
   * Set search query
   */
  setSearchQuery: (query) => {
    set((state) => ({
      ...state,
      searchQuery: query,
      filters: { ...state.filters, query },
    }))
  },

  /**
   * Clear all filters
   */
  clearFilters: () => {
    set((state) => ({
      ...state,
      filters: {
        query: "",
        location: "",
        jobType: "",
        experienceLevel: "",
        isRemote: null,
      },
      searchQuery: "",
    }))
  },

  /**
   * Get job by ID
   */
  getJobById: async (jobId) => {
    set((state) => ({
      ...state,
      loading: { ...state.loading, currentJob: true },
      error: null,
    }))

    try {
      const result = await jobService.getJobById(jobId)

      if (result.success) {
        set((state) => ({
          ...state,
          currentJob: result.data,
          loading: { ...state.loading, currentJob: false },
        }))
      } else {
        set((state) => ({
          ...state,
          error: result.error,
          loading: { ...state.loading, currentJob: false },
        }))
      }
    } catch (error) {
      set((state) => ({
        ...state,
        error: error.message,
        loading: { ...state.loading, currentJob: false },
      }))
    }
  },

  /**
   * Apply to job
   */
  applyToJob: async (jobId, applicationData) => {
    set((state) => ({
      ...state,
      loading: { ...state.loading, applying: true },
      error: null,
    }))

    try {
      const result = await jobService.applyToJob({
        jobId,
        ...applicationData,
      })

      if (result.success) {
        // Update current job if it's the one being applied to
        set((state) => ({
          ...state,
          currentJob:
            state.currentJob?.id === jobId
              ? { ...state.currentJob, user_application: [result.data] }
              : state.currentJob,
          loading: { ...state.loading, applying: false },
        }))

        // Refresh user applications
        await get().getUserApplications()

        return { success: true }
      } else {
        set((state) => ({
          ...state,
          error: result.error,
          loading: { ...state.loading, applying: false },
        }))
        return { success: false, error: result.error }
      }
    } catch (error) {
      set((state) => ({
        ...state,
        error: error.message,
        loading: { ...state.loading, applying: false },
      }))
      return { success: false, error: error.message }
    }
  },

  /**
   * Withdraw job application
   */
  withdrawApplication: async (applicationId, jobId) => {
    try {
      const result = await jobService.withdrawApplication(applicationId)

      if (result.success) {
        // Update current job if it's the one being withdrawn from
        set((state) => ({
          ...state,
          currentJob: state.currentJob?.id === jobId ? { ...state.currentJob, user_application: [] } : state.currentJob,
        }))

        // Refresh user applications
        await get().getUserApplications()

        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Toggle save job
   */
  toggleSaveJob: async (jobId, save = true) => {
    set((state) => ({
      ...state,
      loading: { ...state.loading, saving: true },
    }))

    try {
      const result = await jobService.toggleSaveJob(jobId, save)

      if (result.success) {
        // Update current job if it's the one being saved/unsaved
        set((state) => ({
          ...state,
          currentJob:
            state.currentJob?.id === jobId
              ? { ...state.currentJob, user_saved: save ? [{ id: "temp" }] : [] }
              : state.currentJob,
          loading: { ...state.loading, saving: false },
        }))

        // Refresh saved jobs if on saved tab
        if (get().selectedTab === "saved") {
          await get().getSavedJobs()
        }

        return { success: true }
      } else {
        set((state) => ({
          ...state,
          loading: { ...state.loading, saving: false },
        }))
        return { success: false, error: result.error }
      }
    } catch (error) {
      set((state) => ({
        ...state,
        loading: { ...state.loading, saving: false },
      }))
      return { success: false, error: error.message }
    }
  },

  /**
   * Get user applications
   */
  getUserApplications: async () => {
    set((state) => ({
      ...state,
      loading: { ...state.loading, applications: true },
    }))

    try {
      const result = await jobService.getUserApplications()

      if (result.success) {
        set((state) => ({
          ...state,
          userApplications: result.data,
          loading: { ...state.loading, applications: false },
        }))
      } else {
        set((state) => ({
          ...state,
          error: result.error,
          loading: { ...state.loading, applications: false },
        }))
      }
    } catch (error) {
      set((state) => ({
        ...state,
        error: error.message,
        loading: { ...state.loading, applications: false },
      }))
    }
  },

  /**
   * Get saved jobs
   */
  getSavedJobs: async () => {
    try {
      const result = await jobService.getSavedJobs()

      if (result.success) {
        set((state) => ({
          ...state,
          savedJobs: result.data,
        }))
      }
    } catch (error) {
      console.error("Error getting saved jobs:", error)
    }
  },

  /**
   * Get posted jobs
   */
  getPostedJobs: async () => {
    try {
      const result = await jobService.getPostedJobs()

      if (result.success) {
        set((state) => ({
          ...state,
          postedJobs: result.data,
        }))
      }
    } catch (error) {
      console.error("Error getting posted jobs:", error)
    }
  },

  /**
   * Create job
   */
  createJob: async (jobData) => {
    try {
      const result = await jobService.createJob(jobData)

      if (result.success) {
        // Refresh posted jobs
        await get().getPostedJobs()
        return { success: true, data: result.data }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Set selected tab
   */
  setSelectedTab: (tab) => {
    set((state) => ({
      ...state,
      selectedTab: tab,
    }))

    // Load data based on selected tab
    const state = get()
    switch (tab) {
      case "applications":
        state.getUserApplications()
        break
      case "saved":
        state.getSavedJobs()
        break
      case "posted":
        state.getPostedJobs()
        break
      default:
        state.searchJobs()
        break
    }
  },

  /**
   * Load available filters
   */
  loadFilters: async () => {
    try {
      const result = await jobService.getJobFilters()

      if (result.success) {
        set((state) => ({
          ...state,
          availableFilters: result.data,
        }))
      }
    } catch (error) {
      console.error("Error loading filters:", error)
    }
  },

  /**
   * Clear current job
   */
  clearCurrentJob: () => {
    set((state) => ({
      ...state,
      currentJob: null,
    }))
  },

  /**
   * Clear error
   */
  clearError: () => {
    set((state) => ({
      ...state,
      error: null,
    }))
  },
}))
