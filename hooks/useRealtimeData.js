"use client"

import { useState, useEffect, useCallback } from 'react'
import { useRealtimeContext } from '@/components/providers/comprehensive-realtime-provider'

export const useRealtimeData = (tableName, query = {}, dependencies = []) => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { service, isConnected, addEventListener, removeEventListener } = useRealtimeContext()

  const fetchData = useCallback(async () => {
    if (!service || !isConnected) return
    
    try {
      setLoading(true)
      const result = await service.getRealtimeData(tableName, query)
      setData(result.data || [])
      setError(null)
    } catch (err) {
      setError(err)
      setData([])
    } finally {
      setLoading(false)
    }
  }, [service, isConnected, tableName, JSON.stringify(query)])

  useEffect(() => {
    fetchData()
  }, [fetchData, ...dependencies])

  useEffect(() => {
    if (!isConnected) return

    const unsubscribe = addEventListener(tableName, (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload
      
      setData(prevData => {
        if (eventType === 'INSERT') {
          return [newRecord, ...prevData]
        } else if (eventType === 'UPDATE') {
          return prevData.map(item => 
            item.id === newRecord.id ? { ...item, ...newRecord } : item
          )
        } else if (eventType === 'DELETE') {
          return prevData.filter(item => item.id !== oldRecord.id)
        }
        return prevData
      })
    })

    return unsubscribe
  }, [tableName, isConnected, addEventListener, removeEventListener])

  return { data, loading, error, refetch: fetchData }
}

export const useRealtimeRecord = (tableName, id, dependencies = []) => {
  const { data, loading, error } = useRealtimeData(
    tableName, 
    { filter: { id }, limit: 1 }, 
    [id, ...dependencies]
  )
  
  return { 
    record: data[0] || null, 
    loading, 
    error 
  }
}

export const useRealtimePosts = () => {
  const { data, loading, error, refetch } = useRealtimeData('posts')
  const { service } = useRealtimeContext()

  const hidePost = async (postId, reasons) => {
    if (!service) throw new Error('Service not available')
    return await service.hidePost(postId, reasons)
  }

  return { data, loading, error, refetch, hidePost }
}

export const useRealtimeMutations = () => {
  const { service } = useRealtimeContext()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createPost = async (postData) => {
    setIsSubmitting(true)
    try {
      const result = await service.createPost(postData)
      return result
    } finally {
      setIsSubmitting(false)
    }
  }

  const createPostWithPoll = async (postData, pollData) => {
    setIsSubmitting(true)
    try {
      const result = await service.createPostWithPoll(postData, pollData)
      return result
    } finally {
      setIsSubmitting(false)
    }
  }

  const togglePostReaction = async (postId, reactionType) => {
    if (!service) throw new Error('Service not available')
    return await service.togglePostReaction(postId, reactionType)
  }

  return { createPost, createPostWithPoll, togglePostReaction, isSubmitting }
}

export default useRealtimeData