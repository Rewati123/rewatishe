"use client"

import { useEffect } from 'react'
import { useRealtimeContext } from '@/components/providers/comprehensive-realtime-provider'

const RealtimeDataProvider = ({ children }) => {
  const { isConnected, service } = useRealtimeContext()

  useEffect(() => {
    if (!isConnected || !service) return

    // Auto-refresh data every 30 seconds as fallback
    const interval = setInterval(() => {
      window.dispatchEvent(new CustomEvent('realtime-refresh'))
    }, 30000)

    return () => clearInterval(interval)
  }, [isConnected, service])

  return children
}

export default RealtimeDataProvider