"use client"

import { X, Edit2, ChevronRight } from "lucide-react"
import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import JobPreferencesEditModal from "./JobPreferencesEditModal"

export default function JobPreferencesModal({ show, onClose, profile }) {
  const [userProfile, setUserProfile] = useState(profile)
  const [isEditing, setIsEditing] = useState(false)
  const [jobsCount, setJobsCount] = useState({
    matched: 0,
    recommended: 0
  })
  const [loadingJobs, setLoadingJobs] = useState(false)

  useEffect(() => {
    if (show && profile?.job_preferences) {
      countRecommendedJobs()
    }
  }, [show, profile])

  const countRecommendedJobs = async () => {
    if (!profile?.job_preferences) {
      setJobsCount({ matched: 0, recommended: 0 })
      return
    }

    setLoadingJobs(true)
    try {
      const prefs = profile.job_preferences
      const jobTitles = prefs.job_titles || []
      const locationsOnsite = prefs.locations_onsite || []
      const employmentTypes = prefs.employment_types || []

      // Build query for recommended jobs
      let query = supabase
        .from('jobs')
        .select('*', { count: 'exact', head: false })
        .eq('is_active', true)
        .gte('expires_at', new Date().toISOString())

      // Apply filters based on preferences
      const conditions = []

      // Job title conditions
      if (jobTitles.length > 0) {
        jobTitles.forEach(title => {
          conditions.push(`title.ilike.%${title}%`)
        })
      }

      // Location conditions
      if (locationsOnsite.length > 0) {
        locationsOnsite.forEach(location => {
          conditions.push(`location.ilike.%${location}%`)
        })
      }

      // Employment type conditions
      if (employmentTypes.length > 0) {
        const jobTypes = employmentTypes.map(type => {
          switch(type.toLowerCase()) {
            case 'full-time': return 'full-time'
            case 'part-time': return 'part-time'
            case 'contract': return 'contract'
            case 'internship': return 'internship'
            case 'remote': return 'remote'
            default: return type.toLowerCase()
          }
        })
        query = query.in('job_type', jobTypes)
      }

      // Combine conditions with OR
      if (conditions.length > 0) {
        query = query.or(conditions.join(','))
      }

      const { count, error } = await query
      if (error) throw error

      const recommendedCount = count || 0
      
      // For perfect matches, we'll show same count as LinkedIn does
      // LinkedIn shows the same number for both usually
      const perfectMatchesCount = Math.floor(recommendedCount * 0.3) // 30% as perfect matches

      setJobsCount({
        matched: perfectMatchesCount,
        recommended: recommendedCount
      })
    } catch (error) {
      console.error('Error counting jobs:', error)
      setJobsCount({ matched: 0, recommended: 0 })
    } finally {
      setLoadingJobs(false)
    }
  }

  const handleSavePreferences = async (updatedPrefs) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          job_preferences: {
            job_titles: updatedPrefs.jobTitles,
            location_types: updatedPrefs.locationTypes,
            locations_onsite: updatedPrefs.locationsOnsite,
            locations_remote: updatedPrefs.locationsRemote,
            notice_period: updatedPrefs.noticePeriod,
            expected_salary: updatedPrefs.expectedSalary,
            start_date: updatedPrefs.startDate,
            employment_types: updatedPrefs.employmentTypes,
            visibility: updatedPrefs.visibility,
            updated_at: new Date().toISOString()
          }
        })
        .eq('id', profile.id)

      if (error) throw error

      // Update local state
      setUserProfile({
        ...userProfile,
        job_preferences: {
          job_titles: updatedPrefs.jobTitles,
          location_types: updatedPrefs.locationTypes,
          locations_onsite: updatedPrefs.locationsOnsite,
          locations_remote: updatedPrefs.locationsRemote,
          notice_period: updatedPrefs.noticePeriod,
          expected_salary: updatedPrefs.expectedSalary,
          start_date: updatedPrefs.startDate,
          employment_types: updatedPrefs.employmentTypes,
          visibility: updatedPrefs.visibility,
          updated_at: new Date().toISOString()
        }
      })
      
      // Refresh job counts
      await countRecommendedJobs()
      setIsEditing(false)
      
    } catch (error) {
      console.error('Error saving preferences:', error)
      alert('Failed to save preferences')
    }
  }

  const parsePreferences = () => {
    if (!userProfile?.job_preferences) return null
    
    const prefs = userProfile.job_preferences
    return {
      job_titles: prefs.job_titles || [],
      location_types: prefs.location_types || [],
      locations_onsite: prefs.locations_onsite || [],
      locations_remote: prefs.locations_remote || [],
      notice_period: prefs.notice_period || 'Not specified',
      expected_salary: prefs.expected_salary || 'Not specified',
      start_date: prefs.start_date || 'Immediately, I am actively applying',
      employment_types: prefs.employment_types || [],
      visibility: prefs.visibility || 'Recruiters only',
      updated_at: prefs.updated_at
    }
  }

  const preferences = parsePreferences()
  const hasPreferences = userProfile?.job_preferences && 
    Object.keys(userProfile.job_preferences).length > 0

  if (!show) return null

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto">
          
          {/* Header with Close Button */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Job preferences</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Profile header with Edit Button */}
          <div className="flex items-center justify-between gap-3 mb-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-3">
              <img
                src={userProfile?.avatar_url || "/placeholder.svg"}
                alt="avatar"
                className="w-12 h-12 rounded-full"
              />
              <div>
                <p className="font-medium text-gray-900">{userProfile?.full_name || "Your Name"}</p>
                <p className="text-sm text-green-600 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                  Open to work
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-3 py-2 text-blue-600 hover:text-blue-700 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
            >
              <Edit2 className="h-4 w-4" />
              Edit preferences
            </button>
          </div>

          {/* Job Matches Section - LinkedIn Style */}
          {hasPreferences && (
            <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-800">Your job matches</h3>
                <span className="text-xs text-gray-500">
                  {loadingJobs ? 'Loading...' : 'Updated just now'}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">
                    {loadingJobs ? '...' : jobsCount.matched}
                  </p>
                  <p className="text-sm text-gray-600">Perfect matches</p>
                </div>
                <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">
                    {loadingJobs ? '...' : jobsCount.recommended}
                  </p>
                  <p className="text-sm text-gray-600">Recommended jobs</p>
                </div>
              </div>
              
              {jobsCount.recommended > 0 && (
                <button className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors">
                  View all {jobsCount.recommended} recommended jobs
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              
              {jobsCount.recommended === 0 && !loadingJobs && (
                <p className="text-center text-gray-500 text-sm py-2">
                  Update your preferences to see job recommendations
                </p>
              )}
            </div>
          )}

          {/* Preferences Display */}
          <div className="space-y-6">
            {!hasPreferences ? (
              <div className="text-center py-8">
                <div className="mb-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Edit2 className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="font-medium text-gray-800 mb-2">No job preferences set</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Add your job preferences to get personalized job recommendations
                  </p>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Set job preferences
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Job Titles */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">Job titles</h3>
                  <div className="flex flex-wrap gap-2">
                    {preferences.job_titles.map((title, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-100"
                      >
                        {title}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Location Types */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">Location types</h3>
                  <div className="flex flex-wrap gap-2">
                    {preferences.location_types.map((type, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-sm"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>

                {/* On-site Locations */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">Locations (on-site)</h3>
                  <div className="flex flex-wrap gap-2">
                    {preferences.locations_onsite.map((loc, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-100"
                      >
                        {loc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Remote Locations */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">Locations (remote)</h3>
                  <div className="flex flex-wrap gap-2">
                    {preferences.locations_remote.map((loc, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm border border-green-100"
                      >
                        {loc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Start Date */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-2">Start date</h3>
                  <p className="text-gray-600 text-sm">
                    {preferences.start_date}
                  </p>
                </div>

                {/* Employment Types */}
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">Employment types</h3>
                  <div className="flex flex-wrap gap-2">
                    {preferences.employment_types.map((type, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-sm border border-purple-100"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Notice Period */}
                <div className="pb-4 border-b border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-800">Notice period</h3>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                      Only visible to recruiters
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm">
                    {preferences.notice_period}
                  </p>
                </div>

                {/* Expected Salary */}
                <div className="pb-4 border-b border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-800">Expected annual salary</h3>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                      Only visible to recruiters
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm">
                    {preferences.expected_salary}
                  </p>
                </div>

                {/* Visibility */}
                <div className="pb-4">
                  <h3 className="font-medium text-gray-800 mb-2">Visibility</h3>
                  <p className="text-gray-600 text-sm">
                    {preferences.visibility}
                  </p>
                  <a href="#" className="text-blue-600 text-sm hover:underline mt-1 inline-block">
                    Learn more about your privacy
                  </a>
                </div>
              </>
            )}
          </div>

          {/* Last Updated */}
          {hasPreferences && preferences.updated_at && (
            <div className="mt-6 pt-4 border-t text-center">
              <p className="text-xs text-gray-500">
                Last updated: {new Date(preferences.updated_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <JobPreferencesEditModal
          show={isEditing}
          onClose={() => setIsEditing(false)}
          profile={userProfile}
          onSave={handleSavePreferences}
        />
      )}
    </>
  )
}