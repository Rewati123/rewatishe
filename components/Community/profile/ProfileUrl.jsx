'use client'

import { useState, useEffect } from 'react'
import { buildUrl } from '@/lib/utils/url-utils'

export default function ProfileUrl({ profile }) {
  const [profileUrl, setProfileUrl] = useState('')

  useEffect(() => {
    if (profile) {
      // Using full_name directly instead of username
      const fullNamePath = (profile?.full_name || "user")
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\-]/g, '')
      
      setProfileUrl(buildUrl(`/profile/${fullNamePath}`))
    }
  }, [profile])

  return (
    <span className="text-sm text-blue-600 break-all">
      {profileUrl}
    </span>
  )
}