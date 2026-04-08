import { supabase } from "@/lib/supabase.js"

export const repostService = {
  /**
   * Toggles a repost for a given post by a user.
   * If the user has already reposted, it deletes the repost.
   * If not, it creates a new repost.
   * @param {string} postId The ID of the post.
   * @param {string} userId The ID of the user.
   * @param {string} comment Optional comment when reposting.
   * @returns {Promise<boolean>} True if reposted, false if un-reposted.
   */
  async toggleRepost(postId, userId, comment = null) {
    try {
      // Try with 'original_post_id' first
      let { data: existingRepost, error: fetchError } = await supabase
        .from("reposts")
        .select("id")
        .eq("user_id", userId)
        .eq("original_post_id", postId)
        .single()

      let usePostIdColumn = false

      // If column doesn't exist, try fallback to 'post_id'
      if (fetchError && fetchError.message && fetchError.message.includes("does not exist")) {
        usePostIdColumn = true
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("reposts")
          .select("id")
          .eq("user_id", userId)
          .eq("post_id", postId)
          .single()
        
        existingRepost = fallbackData
        fetchError = fallbackError
      }

      if (fetchError && fetchError.code !== "PGRST116") {
        // PGRST116 means no rows found
        throw fetchError
      }

      if (existingRepost) {
        // Repost exists, so delete it (un-repost)
        const { error: deleteError } = await supabase.from("reposts").delete().eq("id", existingRepost.id)

        if (deleteError) throw deleteError
        return false // Un-reposted
      } else {
        // Repost does not exist, so create it
        const insertData = {
          user_id: userId,
          comment: comment
        }

        // Use the correct column name based on what worked for the select
        if (usePostIdColumn) {
          insertData.post_id = postId
        } else {
          insertData.original_post_id = postId
        }

        const { error: insertError } = await supabase.from("reposts").insert(insertData)

        if (insertError) throw insertError
        return true // Reposted
      }
    } catch (error) {
      console.error("Error toggling repost:", error.message)
      throw error
    }
  },

  /**
   * Checks if a user has reposted a specific post.
   * Handles both 'original_post_id' and 'post_id' column names for compatibility.
   * @param {string} postId The ID of the post.
   * @param {string} userId The ID of the user.
   * @returns {Promise<boolean>} True if reposted, false otherwise.
   */
  async getRepostStatus(postId, userId) {
    if (!postId || !userId) {
      return false
    }

    try {
      // Try with 'original_post_id' first (correct column name)
      let { data, error } = await supabase
        .from("reposts")
        .select("id")
        .eq("user_id", userId)
        .eq("original_post_id", postId)
        .single()

      // If column doesn't exist, try fallback to 'post_id'
      if (error && error.message && error.message.includes("does not exist")) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("reposts")
          .select("id")
          .eq("user_id", userId)
          .eq("post_id", postId)
          .single()
        
        if (fallbackError && fallbackError.code !== "PGRST116") {
          throw fallbackError
        }
        
        return !!fallbackData
      }

      if (error && error.code !== "PGRST116") {
        throw error
      }
      
      return !!data // Returns true if data exists, false otherwise
    } catch (error) {
      console.error("Error fetching repost status:", error.message)
      return false
    }
  },

  /**
   * Fetches the repost status for multiple posts for a given user.
   * Handles both 'original_post_id' and 'post_id' column names for compatibility.
   * @param {string[]} postIds An array of post IDs.
   * @param {string} userId The ID of the user.
   * @returns {Promise<Set<string>>} A Set containing IDs of posts reposted by the user.
   */
  async getMultipleRepostStatuses(postIds, userId) {
    if (!postIds || postIds.length === 0) {
      return new Set()
    }

    if (!userId) {
      return new Set()
    }

    try {
      // Try with 'original_post_id' first (correct column name)
      let { data, error } = await supabase
        .from("reposts")
        .select("original_post_id")
        .eq("user_id", userId)
        .in("original_post_id", postIds)

      // If column doesn't exist, try fallback to 'post_id'
      if (error && error.message && error.message.includes("does not exist")) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("reposts")
          .select("post_id")
          .eq("user_id", userId)
          .in("post_id", postIds)
        
        if (fallbackError) throw fallbackError
        
        if (process.env.NODE_ENV === 'development') {
          console.warn("⚠️  Reposts table using 'post_id' instead of 'original_post_id'. Please run migration 093_fix_reposts_table_column.sql")
        }
        
        return new Set(fallbackData.map((repost) => repost.post_id))
      }

      if (error) throw error

      return new Set(data.map((repost) => repost.original_post_id))
    } catch (error) {
      console.error("Error fetching multiple repost statuses:", error.message)
      return new Set()
    }
  },

  /**
   * Creates a repost with a comment.
   * @param {string} postId The ID of the post.
   * @param {string} userId The ID of the user.
   * @param {string} comment The comment to add.
   * @returns {Promise<object>} Result object with success and data/error.
   */
  async createRepostWithComment(postId, userId, comment) {
    try {
      // Try with 'original_post_id' first
      let insertData = {
        user_id: userId,
        original_post_id: postId,
        comment: comment?.trim() || null
      }

      let { data, error } = await supabase.from("reposts").insert(insertData).select().single()

      // If column doesn't exist, try fallback to 'post_id'
      if (error && error.message && error.message.includes("does not exist")) {
        insertData = {
          user_id: userId,
          post_id: postId,
          comment: comment?.trim() || null
        }

        const result = await supabase.from("reposts").insert(insertData).select().single()
        data = result.data
        error = result.error
      }

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error("Error creating repost with comment:", error.message)
      return { success: false, error: error.message }
    }
  },
}
