/**
 * Auth User Service
 * Handles operations related to auth.users table
 */

import { supabase } from '@/lib/supabase'

export const authUserService = {
  /**
   * Get user's email and phone from auth.users table
   * @param {string} userId - User ID
   * @returns {Object} User auth data or error
   */
  async getUserAuthData(userId) {
    try {
      if (!userId) {
        return { data: null, error: 'User ID is required' }
      }

      // Get current user data from auth.users
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error) {
        throw error
      }

      if (!user || user.id !== userId) {
        return { data: null, error: 'User not found or unauthorized' }
      }

      return {
        data: {
          email: user.email || null,
          phone: user.phone || null,
          email_confirmed_at: user.email_confirmed_at,
          phone_confirmed_at: user.phone_confirmed_at
        },
        error: null
      }
    } catch (error) {
      return { data: null, error: error.message }
    }
  }
}

export default authUserService