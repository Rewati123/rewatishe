"use client"

import { X, ChevronDown } from "lucide-react"
import { useState } from "react"
import { supabase } from "@/lib/supabase"

export default function JobPreferencesEditModal({ show, onClose, profile, onSaveSuccess }) {
  const [loading, setLoading] = useState(false)
  const [jobTitles, setJobTitles] = useState(
    profile?.job_preferences?.job_titles || ["Software Engineer", "React Developer"]
  )
  const [locationTypes, setLocationTypes] = useState(
    profile?.job_preferences?.location_types || ["On-site", "Hybrid", "Remote"]
  )
  const [locationsOnsite, setLocationsOnsite] = useState(
    profile?.job_preferences?.locations_onsite || [
      "Noida, Uttar Pradesh, India",
      "Gurugram, Haryana, India",
      "Delhi, India"
    ]
  )
  const [locationsRemote, setLocationsRemote] = useState(
    profile?.job_preferences?.locations_remote || ["Noida, Uttar Pradesh, India"]
  )
  const [noticePeriod, setNoticePeriod] = useState(profile?.job_preferences?.notice_period || "15 days or less")
  const [expectedSalary, setExpectedSalary] = useState(profile?.job_preferences?.expected_salary || "")
  const [startDate, setStartDate] = useState(profile?.job_preferences?.start_date || "Immediately, I am actively applying")
  const [employmentTypes, setEmploymentTypes] = useState(
    profile?.job_preferences?.employment_types || ["Full-time"]
  )
  const [visibility, setVisibility] = useState(profile?.job_preferences?.visibility || "Recruiters only")

  // For dynamic input fields
  const [isAddingTitle, setIsAddingTitle] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  
  const [isAddingOnsiteLocation, setIsAddingOnsiteLocation] = useState(false)
  const [newOnsiteLocation, setNewOnsiteLocation] = useState("")
  
  const [isAddingRemoteLocation, setIsAddingRemoteLocation] = useState(false)
  const [newRemoteLocation, setNewRemoteLocation] = useState("")

  // Dropdown states
  const [showNoticeDropdown, setShowNoticeDropdown] = useState(false)
  const [showSalaryDropdown, setShowSalaryDropdown] = useState(false)
  const [showStartDateDropdown, setShowStartDateDropdown] = useState(false)

  // Options
  const noticeOptions = [
    "Immediately",
    "15 days or less",
    "1 month",
    "2 months",
    "3 months",
    "More than 3 months"
  ]

  const salaryOptions = [
    "Less than ₹5L",
    "₹5L - ₹10L",
    "₹10L - ₹20L",
    "₹20L - ₹30L",
    "₹30L - ₹50L",
    "₹50L+"
  ]

  const startDateOptions = [
    "Immediately, I am actively applying",
    "Flexible, I am casually looking",
    "In 1 month",
    "In 2-3 months",
    "More than 3 months from now"
  ]

  const employmentOptions = [
    "Full-time",
    "Part-time",
    "Contract",
    "Internship",
    "Temporary"
  ]

  const visibilityOptions = [
    "Recruiters only",
    "Everyone on LinkedIn",
    "Visible only to you"
  ]

  if (!show) return null

  const toggleLocationType = (type) => {
    if (locationTypes.includes(type)) {
      setLocationTypes(locationTypes.filter((t) => t !== type))
    } else {
      setLocationTypes([...locationTypes, type])
    }
  }

  const toggleEmploymentType = (type) => {
    if (employmentTypes.includes(type)) {
      setEmploymentTypes(employmentTypes.filter((t) => t !== type))
    } else {
      setEmploymentTypes([...employmentTypes, type])
    }
  }

  const handleAddTitle = () => {
    if (newTitle.trim() !== "") {
      setJobTitles([...jobTitles, newTitle.trim()])
      setNewTitle("")
      setIsAddingTitle(false)
    }
  }

  const handleAddOnsiteLocation = () => {
    if (newOnsiteLocation.trim() !== "") {
      setLocationsOnsite([...locationsOnsite, newOnsiteLocation.trim()])
      setNewOnsiteLocation("")
      setIsAddingOnsiteLocation(false)
    }
  }

  const handleAddRemoteLocation = () => {
    if (newRemoteLocation.trim() !== "") {
      setLocationsRemote([...locationsRemote, newRemoteLocation.trim()])
      setNewRemoteLocation("")
      setIsAddingRemoteLocation(false)
    }
  }

  const handleSave = async () => {
    if (!profile?.id) {
      alert("User not found")
      return
    }

    setLoading(true)
    try {
      // Prepare job preferences data with all required fields
      const jobPreferencesData = {
        job_titles: jobTitles,
        location_types: locationTypes,
        locations_onsite: locationsOnsite,
        locations_remote: locationsRemote,
        notice_period: noticePeriod,
        expected_salary: expectedSalary,
        start_date: startDate,
        employment_types: employmentTypes,
        visibility: visibility,
        updated_at: new Date().toISOString()
      }

      console.log("Saving job preferences:", jobPreferencesData)
      console.log("User ID:", profile.id)

      // Save to database
      const { data, error } = await supabase
        .from('profiles')
        .update({
          job_preferences: jobPreferencesData,
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id)
        .select('job_preferences') // Return the updated data

      console.log("Supabase response:", { data, error })

      if (error) {
        console.error("Supabase error details:", error)
        throw error
      }

      // Call success callback if provided
      if (onSaveSuccess) {
        onSaveSuccess(jobPreferencesData)
      }

      // Show success message
      alert("Job preferences saved successfully!")
      onClose()
      
    } catch (error) {
      console.error('Error saving job preferences:', error)
      
      // More detailed error message
      if (error.message.includes('permission')) {
        alert("Permission denied. Please check if you're logged in and have proper permissions.")
      } else if (error.message.includes('network')) {
        alert("Network error. Please check your internet connection.")
      } else {
        alert(`Failed to save job preferences: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDeletePreferences = async () => {
    if (!confirm("Are you sure you want to delete all job preferences? This action cannot be undone.")) {
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          job_preferences: null, // Set to null instead of empty object
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id)
        .select('job_preferences')

      console.log("Delete response:", { data, error })

      if (error) throw error

      // Reset local state
      setJobTitles(["Software Engineer"])
      setLocationTypes(["On-site"])
      setLocationsOnsite(["Delhi, India"])
      setLocationsRemote([])
      setNoticePeriod("15 days or less")
      setExpectedSalary("")
      setStartDate("Immediately, I am actively applying")
      setEmploymentTypes(["Full-time"])
      setVisibility("Recruiters only")

      if (onSaveSuccess) {
        onSaveSuccess(null)
      }

      alert("Job preferences deleted successfully!")
      onClose()
      
    } catch (error) {
      console.error('Error deleting job preferences:', error)
      alert("Failed to delete job preferences. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-6 relative overflow-y-auto max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Edit job preferences</h2>
            <p className="text-sm text-gray-500 mt-1">* Indicates required</p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Job Titles */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Job titles <span className="text-red-500">*</span></h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {jobTitles.map((title, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm flex items-center gap-1 border border-blue-100"
                >
                  {title}
                  <button 
                    onClick={() => setJobTitles(jobTitles.filter((_, i) => i !== idx))}
                    disabled={loading}
                    className="hover:bg-blue-200 rounded-full p-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            
            {isAddingTitle ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddTitle()}
                  className="border px-3 py-1.5 rounded-md text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add job title (e.g., Frontend Developer)"
                  autoFocus
                  disabled={loading}
                  onBlur={() => {
                    if (newTitle.trim() === "") setIsAddingTitle(false)
                  }}
                />
                <button
                  onClick={handleAddTitle}
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                className="text-blue-600 hover:text-blue-700 px-3 py-1.5 border border-blue-600 rounded-full text-sm hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                onClick={() => setIsAddingTitle(true)}
                disabled={loading}
              >
                + Add title
              </button>
            )}
          </div>

          {/* Location Types */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Location types <span className="text-red-500">*</span></h3>
            <div className="flex gap-2">
              {["On-site", "Hybrid", "Remote"].map((type) => (
                <button
                  key={type}
                  disabled={loading}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    locationTypes.includes(type)
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  onClick={() => toggleLocationType(type)}
                >
                  {type} {locationTypes.includes(type) && "✓"}
                </button>
              ))}
            </div>
          </div>

          {/* On-site Locations */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Locations (on-site) <span className="text-red-500">*</span></h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {locationsOnsite.map((loc, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm flex items-center gap-1 border border-blue-100"
                >
                  {loc}
                  <button
                    onClick={() =>
                      setLocationsOnsite(locationsOnsite.filter((_, i) => i !== idx))
                    }
                    disabled={loading}
                    className="hover:bg-blue-200 rounded-full p-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            
            {isAddingOnsiteLocation ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newOnsiteLocation}
                  onChange={(e) => setNewOnsiteLocation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddOnsiteLocation()}
                  className="border px-3 py-1.5 rounded-md text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add location (e.g., Bangalore, Karnataka)"
                  autoFocus
                  disabled={loading}
                  onBlur={() => {
                    if (newOnsiteLocation.trim() === "") setIsAddingOnsiteLocation(false)
                  }}
                />
                <button
                  onClick={handleAddOnsiteLocation}
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                className="text-blue-600 hover:text-blue-700 px-3 py-1.5 border border-blue-600 rounded-full text-sm hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                onClick={() => setIsAddingOnsiteLocation(true)}
                disabled={loading}
              >
                + Add location
              </button>
            )}
          </div>

          {/* Remote Locations */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Locations (remote) <span className="text-red-500">*</span></h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {locationsRemote.map((loc, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm flex items-center gap-1 border border-blue-100"
                >
                  {loc}
                  <button
                    onClick={() =>
                      setLocationsRemote(locationsRemote.filter((_, i) => i !== idx))
                    }
                    disabled={loading}
                    className="hover:bg-blue-200 rounded-full p-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            
            {isAddingRemoteLocation ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newRemoteLocation}
                  onChange={(e) => setNewRemoteLocation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddRemoteLocation()}
                  className="border px-3 py-1.5 rounded-md text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add remote location preference"
                  autoFocus
                  disabled={loading}
                  onBlur={() => {
                    if (newRemoteLocation.trim() === "") setIsAddingRemoteLocation(false)
                  }}
                />
                <button
                  onClick={handleAddRemoteLocation}
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                className="text-blue-600 hover:text-blue-700 px-3 py-1.5 border border-blue-600 rounded-full text-sm hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                onClick={() => setIsAddingRemoteLocation(true)}
                disabled={loading}
              >
                + Add location
              </button>
            )}
          </div>

          {/* Notice Period */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Notice period</h3>
            <div className="relative">
              <button
                onClick={() => setShowNoticeDropdown(!showNoticeDropdown)}
                disabled={loading}
                className="w-full border px-3 py-2 rounded-md text-left flex justify-between items-center hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <span>{noticePeriod}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showNoticeDropdown ? 'rotate-180' : ''}`} />
              </button>
              {showNoticeDropdown && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {noticeOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setNoticePeriod(option)
                        setShowNoticeDropdown(false)
                      }}
                      disabled={loading}
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 first:rounded-t-md last:rounded-b-md disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:bg-gray-100"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Only visible to recruiters</p>
          </div>

          {/* Expected Salary */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Expected annual salary</h3>
            <div className="relative">
              <button
                onClick={() => setShowSalaryDropdown(!showSalaryDropdown)}
                disabled={loading}
                className="w-full border px-3 py-2 rounded-md text-left flex justify-between items-center hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <span>{expectedSalary || "Select"}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showSalaryDropdown ? 'rotate-180' : ''}`} />
              </button>
              {showSalaryDropdown && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {salaryOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setExpectedSalary(option)
                        setShowSalaryDropdown(false)
                      }}
                      disabled={loading}
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 first:rounded-t-md last:rounded-b-md disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:bg-gray-100"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Only visible to recruiters</p>
          </div>

          {/* Start Date */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Start date</h3>
            <div className="relative">
              <button
                onClick={() => setShowStartDateDropdown(!showStartDateDropdown)}
                disabled={loading}
                className="w-full border px-3 py-2 rounded-md text-left flex justify-between items-center hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <span>{startDate}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showStartDateDropdown ? 'rotate-180' : ''}`} />
              </button>
              {showStartDateDropdown && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {startDateOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setStartDate(option)
                        setShowStartDateDropdown(false)
                      }}
                      disabled={loading}
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 first:rounded-t-md last:rounded-b-md disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:bg-gray-100"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Employment Types */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Employment types</h3>
            <div className="flex flex-wrap gap-2">
              {employmentOptions.map((type) => (
                <button
                  key={type}
                  onClick={() => toggleEmploymentType(type)}
                  disabled={loading}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    employmentTypes.includes(type)
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {type} {employmentTypes.includes(type) && "✓"}
                </button>
              ))}
            </div>
          </div>

          {/* Visibility */}
          <div>
            <h3 className="font-medium text-gray-800 mb-2">Visibility (who can view you're open to work) <span className="text-red-500">*</span></h3>
            <div className="space-y-3">
              {visibilityOptions.map((option) => (
                <label key={option} className={`flex items-center gap-3 p-3 border rounded-md hover:bg-gray-50 cursor-pointer ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <input
                    type="radio"
                    name="visibility"
                    value={option}
                    checked={visibility === option}
                    onChange={(e) => setVisibility(e.target.value)}
                    disabled={loading}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium">{option}</div>
                    <div className="text-sm text-gray-500 mt-1">
                      {option === "Recruiters only" && "Shown only to recruiters using the platform. We try not to include recruiters at your current company."}
                      {option === "Everyone on LinkedIn" && "Shows your status to all platform members, including people at your current company."}
                      {option === "Visible only to you" && "Your preferences are not shared and are only used to help tailor your job recommendations."}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <a href="#" className="text-blue-600 text-sm hover:underline mt-2 inline-block">Learn more about your privacy</a>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center mt-8 pt-6 border-t">
          <button 
            className="text-red-600 hover:text-red-800 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            onClick={handleDeletePreferences}
            disabled={loading}
          >
            Delete all preferences
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors min-w-[100px]"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}