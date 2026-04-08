'use client'

import { useState, useEffect } from 'react'

const MOBILE_BREAKPOINT = 768
const TABLET_BREAKPOINT = 1024

export function useDeviceDetection() {
  const [deviceInfo, setDeviceInfo] = useState({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    isIOS: false,
    isAndroid: false,
    userAgent: '',
    screenWidth: 0,
    screenHeight: 0
  })

  useEffect(() => {
    const detectDevice = () => {
      const userAgent = navigator.userAgent || ''
      const width = window.innerWidth
      const height = window.innerHeight

      // Screen size detection
      const isMobile = width < MOBILE_BREAKPOINT
      const isTablet = width >= MOBILE_BREAKPOINT && width < TABLET_BREAKPOINT
      const isDesktop = width >= TABLET_BREAKPOINT

      // OS detection
      const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream
      const isAndroid = /Android/.test(userAgent)

      // More specific mobile detection using user agent
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
      
      // iPad detection (modern iPads report as desktop in user agent)
      const isIPad = /iPad/.test(userAgent) || 
                    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

      setDeviceInfo({
        isMobile: isMobile || (isMobileUA && !isIPad),
        isTablet: isTablet || isIPad || 
                  (/Android/.test(userAgent) && !/Mobile/.test(userAgent)),
        isDesktop: isDesktop && !isMobileUA && !isIPad,
        isIOS,
        isAndroid,
        userAgent,
        screenWidth: width,
        screenHeight: height
      })
    }

    // Initial detection
    detectDevice()

    // Listen for resize events
    const handleResize = () => detectDevice()
    window.addEventListener('resize', handleResize)

    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return deviceInfo
}

// Utility functions
export const getDeviceType = () => {
  if (typeof window === 'undefined') return 'desktop'
  
  const width = window.innerWidth
  const userAgent = navigator.userAgent || ''
  
  const isIPad = /iPad/.test(userAgent) || 
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  
  if (width < MOBILE_BREAKPOINT && !isIPad) return 'mobile'
  if (width < TABLET_BREAKPOINT || isIPad || 
      (/Android/.test(userAgent) && !/Mobile/.test(userAgent))) return 'tablet'
  return 'desktop'
}

export const shouldShowAppDownload = () => {
  if (typeof window === 'undefined') return false

  const deviceType = getDeviceType()
  const hasApp = localStorage.getItem('hasNativeApp') === 'true'
  const dismissedBanner = localStorage.getItem('dismissedAppBanner') === 'true'
  const dismissedAt = localStorage.getItem('appBannerDismissedAt')

  // Show again after 7 days
  const showAgainAfter = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
  const shouldShowAgain = dismissedAt &&
    (Date.now() - parseInt(dismissedAt)) > showAgainAfter

  return (deviceType === 'mobile' || deviceType === 'tablet') &&
         !hasApp &&
         (!dismissedBanner || shouldShowAgain)
}

/**
 * Deep link detection - attempts to open the app via URL scheme
 * If the app is installed, it opens. If not, timeout will trigger and show banner.
 */
export const detectAppInstallation = async (isIOS) => {
  if (typeof window === 'undefined') return false

  // URL schemes for the native apps
  const appScheme = isIOS ? 'sheconomy://' : 'intent://sheconomy#Intent;scheme=sheconomy;end'

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      // App not installed - timeout reached
      resolve(false)
    }, 1500) // 1.5 second timeout

    const startTime = Date.now()

    // Attempt to open via deep link
    if (isIOS) {
      // iOS: try to open the app scheme
      window.location.href = appScheme

      // Check if app actually opened (page visibility changes)
      const handleVisibilityChange = () => {
        if (document.hidden) {
          clearTimeout(timeout)
          localStorage.setItem('hasNativeApp', 'true')
          resolve(true)
          document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
      }

      document.addEventListener('visibilitychange', handleVisibilityChange)

      // Cleanup if timeout completes
      setTimeout(() => {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }, 2000)
    } else {
      // Android: use intent URL
      const intentUrl = `intent://sheconomy#Intent;scheme=sheconomy;package=com.sheconomy.ecommerce;end`
      window.location.href = intentUrl

      // Similar visibility check for Android
      const handleVisibilityChange = () => {
        if (document.hidden) {
          clearTimeout(timeout)
          localStorage.setItem('hasNativeApp', 'true')
          resolve(true)
          document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
      }

      document.addEventListener('visibilitychange', handleVisibilityChange)

      setTimeout(() => {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }, 2000)
    }
  })
}
