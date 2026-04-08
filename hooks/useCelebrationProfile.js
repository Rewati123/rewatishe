"use client"

import { useState, useEffect } from 'react'
import useAuthStore from '@/stores/authStore'

/**
 * Hook to fetch user profile data for celebrations
 * Provides job title, company, location, and other relevant info
 */
export function useCelebrationProfile() {
  const { user, isAuthenticated } = useAuthStore()
  const [profileData, setProfileData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Default fallback data for when user is not authenticated
  const defaultProfileData = {
    fullName: '',
    occupation: '',
    location: '',
    headline: '',
    avatarUrl: '',
    currentPosition: '',
    currentCompany: '',
    currentLocation: '',
    totalExperience: 0,
    workAnniversaryDates: [],
    education: '',
    bio: '',
    businessName: '',
    website: '',
    profileCompletion: 0
  }

  const fetchProfileData = async () => {
    if (!isAuthenticated || !user) {
      // Don't set this as an error since it's expected when not logged in
      setError(null)
      setProfileData(null)
      return
    }
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/celebration/profile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required. Please log in again.')
        } else if (response.status === 500) {
          throw new Error('Server error. Please try again later.')
        } else {
          throw new Error(`HTTP ${response.status}: Failed to fetch profile data`)
        }
      }

      const result = await response.json()

      if (result.success) {
        setProfileData(result.data)
      } else {
        throw new Error(result.error || 'Failed to load profile data')
      }
    } catch (err) {
      console.error('Error fetching celebration profile:', err)
      setError(`Profile fetch failed: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchProfileData()
    }
  }, [isAuthenticated, user])

  // Helper functions to get specific data
  const getCurrentJob = () => {
    if (!profileData) return null
    
    return {
      title: profileData.currentPosition,
      company: profileData.currentCompany,
      location: profileData.currentLocation
    }
  }

  const getWorkAnniversary = () => {
    if (!profileData?.workAnniversaryDates?.length) return null
    
    const current = profileData.workAnniversaryDates[0]
    if (!current?.startDate) return null

    const startDate = new Date(current.startDate)
    const now = new Date()
    const years = now.getFullYear() - startDate.getFullYear()
    
    // Check if anniversary has passed this year
    const anniversaryThisYear = new Date(now.getFullYear(), startDate.getMonth(), startDate.getDate())
    const hasPassedThisYear = now >= anniversaryThisYear
    
    return {
      years: hasPassedThisYear ? years : years - 1,
      company: current.company,
      position: current.position,
      startDate: current.startDate,
      nextAnniversary: anniversaryThisYear > now ? anniversaryThisYear : 
        new Date(now.getFullYear() + 1, startDate.getMonth(), startDate.getDate())
    }
  }

  const getEducationSuggestion = () => {
    if (!profileData) return null
    
    return {
      degree: profileData.education || 'degree',
      institution: 'your institution',
      field: profileData.occupation || 'your field'
    }
  }

  const getPromotionSuggestion = () => {
    if (!profileData) return null
    
    return {
      newRole: profileData.currentPosition || 'new position',
      company: profileData.currentCompany || 'your company',
      previousRole: 'previous position'
    }
  }

  const getLocationBasedSuggestion = () => {
    if (!profileData?.location) return 'your location'
    return profileData.location
  }

  const getProfileCompletion = () => {
    return profileData?.profileCompletion || 0
  }

  // Template pre-fill helpers
  const getTemplateData = (templateId) => {
    if (!profileData) return {}

    switch (templateId) {
      case 'new-job':
        return {
          position: profileData.currentPosition || '',
          company: profileData.currentCompany || '',
          location: profileData.currentLocation || profileData.location || ''
        }

      case 'work-anniversary':
        const anniversary = getWorkAnniversary()
        return {
          years: anniversary?.years || 1,
          company: anniversary?.company || profileData.currentCompany || '',
          position: anniversary?.position || profileData.currentPosition || ''
        }

      case 'education':
        return {
          degree: profileData.education || '',
          institution: '',
          field: profileData.occupation || ''
        }

      case 'promotion':
        return {
          newRole: profileData.currentPosition || '',
          company: profileData.currentCompany || '',
          previousRole: ''
        }

      case 'project-launch':
        return {
          projectName: '',
          company: profileData.currentCompany || '',
          role: profileData.currentPosition || ''
        }

      case 'team-appreciation':
        return {
          company: profileData.currentCompany || '',
          team: '',
          achievement: ''
        }

      default:
        return {}
    }
  }

  return {
    profileData,
    loading,
    error,
    refetch: fetchProfileData,
    
    // Helper functions
    getCurrentJob,
    getWorkAnniversary,
    getEducationSuggestion,
    getPromotionSuggestion,
    getLocationBasedSuggestion,
    getProfileCompletion,
    getTemplateData,
    
    // Quick access to common data
    fullName: profileData?.fullName || '',
    currentPosition: profileData?.currentPosition || '',
    currentCompany: profileData?.currentCompany || '',
    location: profileData?.location || '',
    avatarUrl: profileData?.avatarUrl || ''
  }
}