import { supabase } from './supabase'

/**
 * Address service with fallback for RPC failures
 */
export const addressService = {
  /**
   * Get user addresses with fallback
   */
  async getUserAddresses(userId) {
    if (!userId) {
      return { data: [], error: null }
    }

    try {
      // Try RPC first
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('get_user_addresses', { user_id: userId })

      if (!rpcError && rpcData) {
        return { data: rpcData, error: null }
      }

      // Fallback to direct table query
      const { data: tableData, error: tableError } = await supabase
        .from('user_addresses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (tableError) {
        console.warn('Address service error:', tableError)
        return { data: [], error: null } // Return empty array instead of error
      }

      return { data: tableData || [], error: null }
    } catch (error) {
      console.warn('Address service fallback:', error)
      return { data: [], error: null } // Always return empty array for graceful degradation
    }
  },

  /**
   * Create user address
   */
  async createUserAddress(userId, addressData) {
    if (!userId || !addressData) {
      return { data: null, error: 'Missing required data' }
    }

    try {
      const { data, error } = await supabase
        .from('user_addresses')
        .insert({
          user_id: userId,
          ...addressData,
          created_at: new Date().toISOString()
        })
        .select()
        .single()

      return { data, error }
    } catch (error) {
      console.error('Error creating address:', error)
      return { data: null, error: error.message }
    }
  }
}