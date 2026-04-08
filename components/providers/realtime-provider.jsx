"use client"

/**
 * @deprecated Realtime Provider - Adapter to ComprehensiveRealtimeProvider
 * This file is kept for backward compatibility.
 * All new code should use ComprehensiveRealtimeProvider directly from @/components/providers/comprehensive-realtime-provider
 * 
 * This adapter provides the old useRealtime hook interface while using the comprehensive implementation.
 */

export { ComprehensiveRealtimeProvider as RealtimeProvider } from './comprehensive-realtime-provider'
export { useRealtimeContext as useRealtime } from './comprehensive-realtime-provider'

export default function RealtimeProviderLegacy({ children }) {
  const { ComprehensiveRealtimeProvider } = require('./comprehensive-realtime-provider')
  return <ComprehensiveRealtimeProvider>{children}</ComprehensiveRealtimeProvider>
}
