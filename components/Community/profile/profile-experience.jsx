"use client"

import { Plus, Edit3, Trash2, Building2, X } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { formatDateRange, calculateDuration, getEmploymentTypeLabel } from "@/lib/utils/community/profile-utils"
import { supabase } from "@/lib/supabase"
import { toast } from 'react-toastify'

export function ProfileExperience({ experiences = [], isOwner = false, userId }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [localExperiences, setLocalExperiences] = useState(experiences)
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExperience, setEditingExperience] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [formData, setFormData] = useState({
    title: "",
    company: "",
    employment_type: "full-time",
    location: "",
    is_current: false,
    start_month: new Date().getMonth() + 1,
    start_year: new Date().getFullYear(),
    end_month: "",
    end_year: "",
    description: "",
    skills_used: []
  })

  // Employment type options
  const employmentTypes = [
    { value: "full-time", label: "Full-time" },
    { value: "part-time", label: "Part-time" },
    { value: "self-employed", label: "Self-employed" },
    { value: "freelance", label: "Freelance" },
    { value: "internship", label: "Internship" },
    { value: "trainee", label: "Trainee" },
    { value: "contract", label: "Contract" }
  ]

  // Months
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  // Years (last 50 years to next 5 years)
  const years = Array.from({ length: 56 }, (_, i) => new Date().getFullYear() - 50 + i)

  // Fetch experiences when userId changes
  useEffect(() => {
    if (userId) {
      fetchExperiences()
    }
  }, [userId])

  const fetchExperiences = async () => {
    try {
      const { data, error } = await supabase
        .from('experiences')
        .select('*')
        .eq('user_id', userId)
        .order('start_date', { ascending: false, nullsFirst: false })

      if (error) throw error
      
      setLocalExperiences(data || [])
    } catch (error) {
      console.error('Fetch experiences error:', error)
      toast.error('Failed to load experiences')
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSkillsChange = (e) => {
    const skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean)
    setFormData(prev => ({
      ...prev,
      skills_used: skills
    }))
  }

  const resetForm = () => {
    setFormData({
      title: "",
      company: "",
      employment_type: "full-time",
      location: "",
      is_current: false,
      start_month: new Date().getMonth() + 1,
      start_year: new Date().getFullYear(),
      end_month: "",
      end_year: "",
      description: "",
      skills_used: []
    })
    setEditingExperience(null)
  }

  const openAddModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (experience) => {
    setEditingExperience(experience)
    
    // Parse dates
    const startDate = experience.start_date ? new Date(experience.start_date) : null
    const endDate = experience.end_date ? new Date(experience.end_date) : null
    
    setFormData({
      title: experience.title || "",
      company: experience.company_name || "",
      employment_type: experience.employment_type || "full-time",
      location: experience.location || "",
      is_current: experience.is_current || false,
      start_month: startDate ? startDate.getMonth() + 1 : experience.start_month || new Date().getMonth() + 1,
      start_year: startDate ? startDate.getFullYear() : experience.start_year || new Date().getFullYear(),
      end_month: endDate ? endDate.getMonth() + 1 : experience.end_month || "",
      end_year: endDate ? endDate.getFullYear() : experience.end_year || "",
      description: experience.description || "",
      skills_used: experience.skills ? experience.skills.split(',').map(s => s.trim()) : []
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (!formData.company.trim()) {
      toast.error('Company is required')
      return
    }
    
    setIsSubmitting(true)

    try {
      const experienceData = {
        user_id: userId,
        title: formData.title.trim(),
        company_name: formData.company.trim(),
        employment_type: formData.employment_type,
        location: formData.location.trim() || null,
        is_current: formData.is_current || false,
        start_date: formData.start_year && formData.start_month 
          ? new Date(formData.start_year, formData.start_month - 1, 1).toISOString()
          : null,
        end_date: !formData.is_current && formData.end_year && formData.end_month
          ? new Date(formData.end_year, formData.end_month - 1, 1).toISOString()
          : null,
        description: formData.description.trim() || null,
        skills: formData.skills_used.length > 0 
          ? formData.skills_used.join(', ') 
          : null,
      }

      let result
      
      if (editingExperience) {
        // Update
        result = await supabase
          .from('experiences')
          .update({ ...experienceData, updated_at: new Date().toISOString() })
          .eq('id', editingExperience.id)
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Experience updated successfully!')
      } else {
        // Add
        result = await supabase
          .from('experiences')
          .insert([experienceData])
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Experience added successfully!')
      }

      await fetchExperiences()
      router.refresh()
      setIsModalOpen(false)
      resetForm()
      
    } catch (error) {
      console.error('Submit experience error:', error)
      toast.error(editingExperience ? 'Failed to update experience' : 'Failed to add experience')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (experienceId) => {
    if (!window.confirm("Are you sure you want to delete this experience?")) return
    
    setIsDeleting(true)
    try {
      const { error } = await supabase
        .from('experiences')
        .delete()
        .eq('id', experienceId)

      if (error) throw error

      toast.success('Experience deleted successfully!')
      await fetchExperiences()
      router.refresh()
      
    } catch (error) {
      console.error('Delete experience error:', error)
      toast.error('Failed to delete experience')
    } finally {
      setIsDeleting(false)
    }
  }

  // Map database fields for display
  const mapExperienceForDisplay = (exp) => ({
    ...exp,
    company: exp.company_name,
    skills_used: exp.skills ? exp.skills.split(',').map(s => s.trim()).filter(Boolean) : [],
    start_month: exp.start_date ? new Date(exp.start_date).getMonth() + 1 : null,
    start_year: exp.start_date ? new Date(exp.start_date).getFullYear() : null,
    end_month: exp.end_date ? new Date(exp.end_date).getMonth() + 1 : null,
    end_year: exp.end_date ? new Date(exp.end_date).getFullYear() : null,
  })

  const validExperiences = (localExperiences || [])
    .filter(exp => exp !== null && exp !== undefined)
    .map(mapExperienceForDisplay)

  return (
    <>
      {/* Main Experience Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Experience</h2>
          {isOwner && (
            <button
              onClick={openAddModal}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Add experience"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>

        {validExperiences.length > 0 ? (
          <div className="space-y-6">
            {validExperiences.map((experience, index) => (
              <div key={experience.id} className={`${index > 0 ? "border-t border-gray-100 pt-6" : ""}`}>
                <div className="flex gap-4">
                  {/* Company Logo */}
                  <div className="flex-shrink-0">
                    {experience.company_logo_url ? (
                      <img
                        src={experience.company_logo_url}
                        alt={experience.company}
                        className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        <Building2 className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Experience Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">{experience.title}</h3>
                        <p className="text-gray-700 font-medium">{experience.company}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-gray-500">
                          <span>
                            {formatDateRange(
                              experience.start_month,
                              experience.start_year,
                              experience.end_month,
                              experience.end_year,
                              experience.is_current,
                            )}
                          </span>
                          <span>•</span>
                          <span>
                            {calculateDuration(
                              experience.start_month,
                              experience.start_year,
                              experience.end_month,
                              experience.end_year,
                              experience.is_current,
                            )}
                          </span>
                          {experience.employment_type && (
                            <>
                              <span>•</span>
                              <span>{getEmploymentTypeLabel(experience.employment_type)}</span>
                            </>
                          )}
                        </div>
                        {experience.location && (
                          <p className="text-sm text-gray-500 mt-1">{experience.location}</p>
                        )}
                      </div>

                      {isOwner && (
                        <div className="flex items-center gap-1 ml-4">
                          <button
                            onClick={() => openEditModal(experience)}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Edit experience"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(experience.id)}
                            disabled={isDeleting}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="Delete experience"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {experience.description && (
                      <div className="mt-3">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{experience.description}</p>
                      </div>
                    )}

                    {experience.skills_used && experience.skills_used.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-900 mb-2">Skills:</p>
                        <div className="flex flex-wrap gap-2">
                          {experience.skills_used.map((skill, skillIndex) => (
                            <span 
                              key={skillIndex} 
                              className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          isOwner && (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Show your professional experience</p>
              <button
                onClick={openAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add experience
              </button>
            </div>
          )
        )}
      </div>

      {/* Add/Edit Experience Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div className="fixed inset-0 transition-opacity" onClick={() => setIsModalOpen(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <form onSubmit={handleSubmit}>
                {/* Modal header */}
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {editingExperience ? 'Edit Experience' : 'Add Experience'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false)
                        resetForm()
                      }}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Form fields */}
                  <div className="space-y-4">
                    {/* Title */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Job Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Frontend Developer"
                      />
                    </div>

                    {/* Company */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="company"
                        value={formData.company}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Google"
                      />
                    </div>

                    {/* Employment Type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Employment Type
                      </label>
                      <select
                        name="employment_type"
                        value={formData.employment_type}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        {employmentTypes.map(type => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Location */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. San Francisco, CA"
                      />
                    </div>

                    {/* Date Range */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Start Date */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Start Date <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            name="start_month"
                            value={formData.start_month}
                            onChange={handleInputChange}
                            required
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Month</option>
                            {months.map((month, index) => (
                              <option key={month} value={index + 1}>{month}</option>
                            ))}
                          </select>
                          <select
                            name="start_year"
                            value={formData.start_year}
                            onChange={handleInputChange}
                            required
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Year</option>
                            {years.map(year => (
                              <option key={year} value={year}>{year}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* End Date */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          End Date
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            name="end_month"
                            value={formData.end_month}
                            onChange={handleInputChange}
                            disabled={formData.is_current}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                          >
                            <option value="">Month</option>
                            {months.map((month, index) => (
                              <option key={month} value={index + 1}>{month}</option>
                            ))}
                          </select>
                          <select
                            name="end_year"
                            value={formData.end_year}
                            onChange={handleInputChange}
                            disabled={formData.is_current}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                          >
                            <option value="">Year</option>
                            {years.map(year => (
                              <option key={year} value={year}>{year}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Current Position */}
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        name="is_current"
                        id="is_current"
                        checked={formData.is_current}
                        onChange={handleInputChange}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="is_current" className="ml-2 block text-sm text-gray-700">
                        I am currently working here
                      </label>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows="4"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Describe your role, responsibilities, achievements..."
                      />
                    </div>

                    {/* Skills */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Skills (comma separated)
                      </label>
                      <input
                        type="text"
                        name="skills"
                        value={formData.skills_used.join(', ')}
                        onChange={handleSkillsChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. React, Node.js, TypeScript, Python"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Separate skills with commas
                      </p>
                    </div>
                  </div>
                </div>

                {/* Modal footer */}
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex justify-center rounded-lg border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="animate-spin mr-2">⏳</span>
                        {editingExperience ? 'Updating...' : 'Adding...'}
                      </>
                    ) : (
                      editingExperience ? 'Update Experience' : 'Add Experience'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false)
                      resetForm()
                    }}
                    className="mt-3 w-full inline-flex justify-center rounded-lg border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}