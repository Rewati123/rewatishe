'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import AISupportChat from './AISupportChat'
import { useAuth } from '@/hooks/useAuth'

export default function SupportWidget() {
  const pathname = usePathname()
  const { user, profile } = useAuth()

  // Determine user type based on current route and user profile
  const getUserType = () => {
    if (pathname?.startsWith('/admin')) return 'admin'
    if (pathname?.startsWith('/vendor')) return 'vendor'
    return 'customer'
  }

  // Get context based on current page
  const getContext = () => {
    const context = { currentPage: pathname }
    
    if (user) {
      context.userId = user.id
      context.userProfile = profile
    }
    
    // Add page-specific context
    if (pathname?.includes('/orders')) {
      context.section = 'orders'
    } else if (pathname?.includes('/products')) {
      context.section = 'products'
    } else if (pathname?.includes('/shop')) {
      context.section = 'shop'
    } else if (pathname?.includes('/community')) {
      context.section = 'community'
    }
    
    return context
  }

  // Don't show on certain pages
  const shouldHideWidget = () => {
    const hiddenPaths = ['/auth', '/login', '/register']
    return hiddenPaths.some(path => pathname?.startsWith(path))
  }

  if (shouldHideWidget()) {
    return null
  }

  return (
    <AISupportChat 
      userType={getUserType()} 
      context={getContext()}
    />
  )
}