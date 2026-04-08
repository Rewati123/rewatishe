import { supabase } from "@/lib/supabase"

/**
 * Job Service - Handles all job-related operations
 */
class JobService {
  /**
   * Search and get jobs with filters
   * @param {Object} params - Search parameters
   * @returns {Promise<Object>} Jobs data with pagination
   */
  async searchJobs({
    query = "",
    location = "",
    jobType = "",
    experienceLevel = "",
    isRemote = null,
    limit = 20,
    offset = 0,
  } = {}) {
    try {
      const { data, error } = await supabase.rpc("search_jobs", {
        search_query: query,
        job_location: location,
        job_type_filter: jobType,
        experience_filter: experienceLevel,
        is_remote_filter: isRemote,
        limit_count: limit,
        offset_count: offset,
      })

      if (error) throw error

      return {
        success: true,
        data: data || [],
        hasMore: data?.length === limit,
      }
    } catch (error) {
      console.error("Error searching jobs:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Get job by ID with detailed information
   * @param {string} jobId - Job ID
   * @returns {Promise<Object>} Job details
   */
  async getJobById(jobId) {
    try {
      const { data, error } = await supabase
        .from("jobs")
        .select(`
          *,
          poster:users!posted_by(
            id,
            full_name,
            avatar_url,
            headline
          ),
          applications:job_applications(count),
          user_application:job_applications!inner(
            id,
            status,
            created_at
          ),
          user_saved:saved_jobs!inner(
            id,
            created_at
          )
        `)
        .eq("id", jobId)
        .eq("user_application.user_id", (await supabase.auth.getUser()).data.user?.id)
        .eq("user_saved.user_id", (await supabase.auth.getUser()).data.user?.id)
        .single()

      if (error && error.code !== "PGRST116") throw error

      // Record job view
      await this.recordJobView(jobId)

      return {
        success: true,
        data: data || null,
      }
    } catch (error) {
      console.error("Error getting job:", error)
      return {
        success: false,
        error: error.message,
        data: null,
      }
    }
  }

  /**
   * Create a new job posting
   * @param {Object} jobData - Job information
   * @returns {Promise<Object>} Created job
   */
  async createJob(jobData) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error("User not authenticated")

      const { data, error } = await supabase
        .from("jobs")
        .insert([
          {
            ...jobData,
            posted_by: user.user.id,
          },
        ])
        .select()
        .single()

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Error creating job:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Update job posting
   * @param {string} jobId - Job ID
   * @param {Object} updates - Job updates
   * @returns {Promise<Object>} Updated job
   */
  async updateJob(jobId, updates) {
    try {
      const { data, error } = await supabase.from("jobs").update(updates).eq("id", jobId).select().single()

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Error updating job:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Delete job posting
   * @param {string} jobId - Job ID
   * @returns {Promise<Object>} Success status
   */
  async deleteJob(jobId) {
    try {
      const { error } = await supabase.from("jobs").delete().eq("id", jobId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error("Error deleting job:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Apply to a job
   * @param {Object} applicationData - Application information
   * @returns {Promise<Object>} Application result
   */
  async applyToJob({ jobId, coverLetter, resumeUrl }) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error("User not authenticated")

      const { data, error } = await supabase
        .from("job_applications")
        .insert([
          {
            job_id: jobId,
            user_id: user.user.id,
            cover_letter: coverLetter,
            resume_url: resumeUrl,
          },
        ])
        .select()
        .single()

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Error applying to job:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Withdraw job application
   * @param {string} applicationId - Application ID
   * @returns {Promise<Object>} Success status
   */
  async withdrawApplication(applicationId) {
    try {
      const { error } = await supabase.from("job_applications").delete().eq("id", applicationId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error("Error withdrawing application:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get user's job applications
   * @returns {Promise<Object>} User applications
   */
  async getUserApplications() {
    try {
      const { data, error } = await supabase.rpc("get_user_applications")

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting user applications:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Save/unsave a job
   * @param {string} jobId - Job ID
   * @param {boolean} save - Whether to save or unsave
   * @returns {Promise<Object>} Success status
   */
  async toggleSaveJob(jobId, save = true) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error("User not authenticated")

      if (save) {
        const { error } = await supabase.from("saved_jobs").insert([
          {
            job_id: jobId,
            user_id: user.user.id,
          },
        ])

        if (error) throw error
      } else {
        const { error } = await supabase.from("saved_jobs").delete().eq("job_id", jobId).eq("user_id", user.user.id)

        if (error) throw error
      }

      return { success: true }
    } catch (error) {
      console.error("Error toggling save job:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get user's saved jobs
   * @returns {Promise<Object>} Saved jobs
   */
  async getSavedJobs() {
    try {
      const { data, error } = await supabase.rpc("get_saved_jobs")

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting saved jobs:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Get jobs posted by user
   * @returns {Promise<Object>} Posted jobs
   */
  async getPostedJobs() {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error("User not authenticated")

      const { data, error } = await supabase
        .from("jobs")
        .select(`
          *,
          applications:job_applications(count),
          views:job_views(count)
        `)
        .eq("posted_by", user.user.id)
        .order("created_at", { ascending: false })

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting posted jobs:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Get job applications for posted jobs
   * @param {string} jobId - Job ID (optional)
   * @returns {Promise<Object>} Job applications
   */
  async getJobApplications(jobId = null) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error("User not authenticated")

      let query = supabase
        .from("job_applications")
        .select(`
          *,
          job:jobs!inner(
            id,
            title,
            company_name,
            posted_by
          ),
          applicant:users!user_id(
            id,
            full_name,
            avatar_url,
            headline
          )
        `)
        .eq("job.posted_by", user.user.id)
        .order("created_at", { ascending: false })

      if (jobId) {
        query = query.eq("job_id", jobId)
      }

      const { data, error } = await query

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting job applications:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Update application status
   * @param {string} applicationId - Application ID
   * @param {string} status - New status
   * @param {string} notes - Optional notes
   * @returns {Promise<Object>} Success status
   */
  async updateApplicationStatus(applicationId, status, notes = "") {
    try {
      const { data, error } = await supabase
        .from("job_applications")
        .update({
          status,
          notes,
        })
        .eq("id", applicationId)
        .select()
        .single()

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Error updating application status:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Record job view for analytics
   * @param {string} jobId - Job ID
   * @returns {Promise<void>}
   */
  async recordJobView(jobId) {
    try {
      const { data: user } = await supabase.auth.getUser()

      await supabase.from("job_views").insert([
        {
          job_id: jobId,
          user_id: user.user?.id || null,
          ip_address: null, // Will be handled by database
          user_agent: navigator.userAgent,
        },
      ])
    } catch (error) {
      // Silently fail for analytics
      console.warn("Failed to record job view:", error)
    }
  }

  /**
   * Get job statistics
   * @param {string} jobId - Job ID
   * @returns {Promise<Object>} Job statistics
   */
  async getJobStats(jobId) {
    try {
      const { data, error } = await supabase.rpc("get_job_stats", {
        job_uuid: jobId,
      })

      if (error) throw error

      return {
        success: true,
        data: data || {},
      }
    } catch (error) {
      console.error("Error getting job stats:", error)
      return {
        success: false,
        error: error.message,
        data: {},
      }
    }
  }

  /**
   * Get job filters/categories
   * @returns {Promise<Object>} Available filters
   */
  async getJobFilters() {
    try {
      const { data, error } = await supabase
        .from("jobs")
        .select("job_type, experience_level, location")
        .eq("is_active", true)

      if (error) throw error

      // Process data to get unique values
      const jobTypes = [...new Set(data.map((job) => job.job_type))].filter(Boolean)
      const experienceLevels = [...new Set(data.map((job) => job.experience_level))].filter(Boolean)
      const locations = [...new Set(data.map((job) => job.location))].filter(Boolean)

      return {
        success: true,
        data: {
          jobTypes,
          experienceLevels,
          locations,
        },
      }
    } catch (error) {
      console.error("Error getting job filters:", error)
      return {
        success: false,
        error: error.message,
        data: {
          jobTypes: [],
          experienceLevels: [],
          locations: [],
        },
      }
    }
  }
}

export const jobService = new JobService()
