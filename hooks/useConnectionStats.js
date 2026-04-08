"use client"

import { useState, useEffect } from 'react'
import { connectionStatsService } from '@/lib/services/community/connection-stats-service'
import useAuthStore from '@/stores/authStore'

export const useConnectionStats = () => {
  const { user, profile, updateProfile } = useAuthStore()
  const [stats, setStats] = useState({
    connections: 0,
    followers: 0,
    following: 0
  })
  const [loading, setLoading] = useState(false)

  // Load stats from profile or fetch fresh data
  useEffect(() => {
    if (profile) {
      setStats({
        connections: profile.connections_count || 0,
        followers: profile.followers_count || 0,
        following: profile.following_count || 0
      })
    }
  }, [profile])

  // Fetch fresh stats from database
  const refreshStats = async () => {
    if (!user?.id) return

    setLoading(true)
    try {
      const result = await connectionStatsService.refreshUserStats(user.id)
      if (result.success) {
        setStats(result.data)
        // Update the profile in auth store
        if (updateProfile) {
          updateProfile({
            connections_count: result.data.connections,
            followers_count: result.data.followers,
            following_count: result.data.following
          })
        }
      }
    } catch (error) {
      console.error('Error refreshing stats:', error)
    } finally {
      setLoading(false)
    }
  }

  // Auto-refresh on mount if stats are empty
  useEffect(() => {
    if (user?.id && stats.connections === 0 && stats.followers === 0 && stats.following === 0) {
      refreshStats()
    }
  }, [user?.id])

  return {
    stats,
    loading,
    refreshStats
  }
}