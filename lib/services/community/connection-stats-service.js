"use client"

import { supabase } from "@/lib/supabase"

export const connectionStatsService = {
  // Get connection statistics for a user
  async getConnectionStats(userId) {
    try {
      if (!userId) return { connections: 0, followers: 0, following: 0 }

      // Get connections count (accepted connections)
      const { count: connectionsCount } = await supabase
        .from('connections')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'accepted')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)

      // Get followers count (people following this user)
      const { count: followersCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId)

      // Get following count (people this user follows)
      const { count: followingCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId)

      return {
        connections: connectionsCount || 0,
        followers: followersCount || 0,
        following: followingCount || 0
      }
    } catch (error) {
      console.error('Error fetching connection stats:', error)
      return { connections: 0, followers: 0, following: 0 }
    }
  },

  // Update profile with connection stats
  async updateProfileStats(userId, stats) {
    try {
      // Check if the columns exist first
      const { data: columns } = await supabase
        .from('information_schema.columns')
        .select('column_name')
        .eq('table_name', 'profiles')
        .in('column_name', ['follower_count', 'following_count'])

      const hasFollowerCount = columns?.some(c => c.column_name === 'follower_count')
      const hasFollowingCount = columns?.some(c => c.column_name === 'following_count')

      if (hasFollowerCount && hasFollowingCount) {
        const { error } = await supabase
          .from('profiles')
          .update({
            follower_count: stats.followers,
            following_count: stats.following,
            updated_at: new Date().toISOString()
          })
          .eq('id', userId)

        if (error) throw error
      }
      
      return { success: true }
    } catch (error) {
      console.error('Error updating profile stats:', error)
      return { success: false, error: error.message }
    }
  },

  // Refresh stats and update profile
  async refreshUserStats(userId) {
    try {
      const stats = await this.getConnectionStats(userId)
      await this.updateProfileStats(userId, stats)
      return { success: true, data: stats }
    } catch (error) {
      console.error('Error refreshing user stats:', error)
      return { success: false, error: error.message }
    }
  }
}