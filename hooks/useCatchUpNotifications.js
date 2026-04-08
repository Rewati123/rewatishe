// hooks/useCatchUpNotifications.js
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import useAuthStore from '@/stores/authStore'

export const useCatchUpNotifications = () => {
  const { user } = useAuthStore()
  const [catchUpNotifications, setCatchUpNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState({
    total: 0,
    birthdays: 0,
    anniversaries: 0,
    updates: 0
  })

  const fetchCatchUpNotifications = useCallback(async (filter = 'all') => {
    if (!user) return
    
    setLoading(true)
    setError(null)
    
    try {
      // Get current session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError) {
        throw new Error('Session error: ' + sessionError.message)
      }

      if (!sessionData.session) {
        throw new Error('No active session')
      }

      // Call Edge Function
      const response = await supabase.functions.invoke('catchup-notifications', {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: { filter }
      })

      if (response.error) {
        throw new Error(response.error.message || 'Failed to fetch notifications')
      }

      const data = response.data
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch notifications')
      }

      setCatchUpNotifications(data.notifications || [])
      
      // Calculate stats
      const birthdayCount = (data.notifications || []).filter(n => n.type === 'birthday').length
      const anniversaryCount = (data.notifications || []).filter(n => n.type === 'anniversary').length
      const updateCount = (data.notifications || []).filter(n => n.type === 'new_role').length
      
      setStats({
        total: data.count || 0,
        birthdays: birthdayCount,
        anniversaries: anniversaryCount,
        updates: updateCount
      })

    } catch (err) {
      console.error('Error fetching catch-up notifications:', err)
      setError(err.message)
      
      // Fallback to dummy data if API fails
      if (filter === 'all') {
        const fallbackNotifications = [
          {
            id: '1',
            type: 'birthday',
            title: 'Birthday Today',
            message: 'Loading real data...',
            personName: 'Loading...',
            personRole: '',
            date: 'Today',
            icon: 'Cake',
            actionText: 'Send wishes'
          }
        ]
        setCatchUpNotifications(fallbackNotifications)
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  const markNotificationAsRead = async (notificationId) => {
    try {
      // Client-side tracking
      const readNotifications = JSON.parse(localStorage.getItem('read_catchup_notifications') || '[]')
      localStorage.setItem('read_catchup_notifications', 
        JSON.stringify([...readNotifications, notificationId])
      )
      
      // Update local state
      setCatchUpNotifications(prev => 
        prev.filter(n => n.id !== notificationId)
      )
    } catch (err) {
      console.error('Error marking notification as read:', err)
    }
  }

  const sendWishes = async (profileId, message) => {
    try {
      // Save to messages table
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: profileId,
          content: message,
          type: 'birthday_wish',
          created_at: new Date().toISOString()
        })
      
      if (error) throw error
      
      // Also add to notifications table if you have one
      const { error: notifError } = await supabase
        .from('notifications')
        .insert({
          user_id: profileId,
          type: 'birthday_wish',
          title: 'Birthday Wishes',
          message: `${user.user_metadata?.full_name || 'Someone'} sent you birthday wishes!`,
          data: { sender_id: user.id },
          created_at: new Date().toISOString()
        })
      
      if (notifError) {
        console.warn('Failed to create notification:', notifError)
      }
      
      return data
    } catch (err) {
      console.error('Error sending wishes:', err)
      throw err
    }
  }

  const congratulateAnniversary = async (profileId, message) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: profileId,
          content: message,
          type: 'anniversary_congrats',
          created_at: new Date().toISOString()
        })
      
      if (error) throw error
      return data
    } catch (err) {
      console.error('Error sending congratulations:', err)
      throw err
    }
  }

  useEffect(() => {
    if (user) {
      fetchCatchUpNotifications('all')
    }
  }, [user, fetchCatchUpNotifications])

  return {
    catchUpNotifications,
    loading,
    error,
    stats,
    fetchCatchUpNotifications,
    markNotificationAsRead,
    sendWishes,
    congratulateAnniversary
  }
}