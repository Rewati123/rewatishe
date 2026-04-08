"use client"

import { Plus, Edit3, Trash2, GraduationCap, X } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { toast } from 'react-toastify'

/**
 * Profile education section component
 * @param {Object} props - Component props
 * @param {Array} props.education - Education data
 * @param {boolean} props.isOwner - Whether current user owns this profile
 * @param {string} props.userId - User ID for operations
 */
export function ProfileEducation({ education = [], isOwner = false, userId }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [localEducation, setLocalEducation] = useState(education)
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEducation, setEditingEducation] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [formData, setFormData] = useState({
    school: "",
    degree: "",
    field_of_study: "",
    start_year: new Date().getFullYear(),
    end_year: "",
    grade: "",
    description: "",
    activities: "",
    location: "",
    skills: []
  })

  // Years (last 50 years to next 5 years)
  const years = Array.from({ length: 56 }, (_, i) => new Date().getFullYear() - 50 + i)

  // Fetch education when userId changes
  useEffect(() => {
    if (userId) {
      fetchEducation()
    }
  }, [userId])

  const fetchEducation = async () => {
    try {
      const { data, error } = await supabase
        .from('education')
        .select('*')
        .eq('user_id', userId)
        .order('start_year', { ascending: false, nullsFirst: false })

      if (error) throw error
      
      setLocalEducation(data || [])
    } catch (error) {
      console.error('Fetch education error:', error)
      toast.error('Failed to load education')
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSkillsChange = (e) => {
    const skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean)
    setFormData(prev => ({
      ...prev,
      skills: skills
    }))
  }

  const resetForm = () => {
    setFormData({
      school: "",
      degree: "",
      field_of_study: "",
      start_year: new Date().getFullYear(),
      end_year: "",
      grade: "",
      description: "",
      activities: "",
      location: "",
      skills: []
    })
    setEditingEducation(null)
  }

  const openAddModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (education) => {
    setEditingEducation(education)
    
    setFormData({
      school: education.school || "",
      degree: education.degree || "",
      field_of_study: education.field_of_study || "",
      start_year: education.start_year || new Date().getFullYear(),
      end_year: education.end_year || "",
      grade: education.grade || "",
      description: education.description || "",
      activities: education.activities || "",
      location: education.location || "",
      skills: education.skills ? education.skills.split(',').map(s => s.trim()) : []
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.school.trim()) {
      toast.error('School name is required')
      return
    }
    
    setIsSubmitting(true)

    try {
      const educationData = {
        user_id: userId,
        school: formData.school.trim(),
        degree: formData.degree.trim() || null,
        field_of_study: formData.field_of_study.trim() || null,
        start_year: formData.start_year || null,
        end_year: formData.end_year || null,
        grade: formData.grade.trim() || null,
        description: formData.description.trim() || null,
        activities: formData.activities.trim() || null,
        location: formData.location.trim() || null,
        skills: formData.skills.length > 0 ? formData.skills.join(', ') : null,
      }

      let result
      
      if (editingEducation) {
        // Update
        result = await supabase
          .from('education')
          .update(educationData)
          .eq('id', editingEducation.id)
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Education updated successfully!')
      } else {
        // Add
        result = await supabase
          .from('education')
          .insert([educationData])
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Education added successfully!')
      }

      await fetchEducation()
      router.refresh()
      setIsModalOpen(false)
      resetForm()
      
    } catch (error) {
      console.error('Submit education error:', error)
      toast.error(editingEducation ? 'Failed to update education' : 'Failed to add education')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (educationId) => {
    if (!window.confirm("Are you sure you want to delete this education?")) return
    
    setIsDeleting(true)
    try {
      const { error } = await supabase
        .from('education')
        .delete()
        .eq('id', educationId)

      if (error) throw error

      toast.success('Education deleted successfully!')
      await fetchEducation()
      router.refresh()
      
    } catch (error) {
      console.error('Delete education error:', error)
      toast.error('Failed to delete education')
    } finally {
      setIsDeleting(false)
    }
  }

  // Parse skills for display
  const parseSkills = (skillsString) => {
    if (!skillsString) return []
    return skillsString.split(',').map(s => s.trim()).filter(Boolean)
  }

  // Map database fields for display
  const mapEducationForDisplay = (edu) => ({
    ...edu,
    skills_used: parseSkills(edu.skills)
  })

  const validEducation = (localEducation || [])
    .filter(edu => edu !== null && edu !== undefined)
    .map(mapEducationForDisplay)

  return (
    <>
      {/* Main Education Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Education</h2>
          {isOwner && (
            <button
              onClick={openAddModal}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Add education"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>

        {validEducation.length > 0 ? (
          <div className="space-y-6">
            {validEducation.map((edu, index) => (
              <div key={edu.id} className={`${index > 0 ? "border-t border-gray-100 pt-6" : ""}`}>
                <div className="flex gap-4">
                  {/* School Logo */}
                  <div className="flex-shrink-0">
                    {edu.school_logo_url ? (
                      <img
                        src={edu.school_logo_url}
                        alt={edu.school}
                        className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        <GraduationCap className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Education Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">{edu.school}</h3>
                        {edu.degree && (
                          <p className="text-gray-700 font-medium">
                            {edu.degree}
                            {edu.field_of_study && `, ${edu.field_of_study}`}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                          <span>
                            {edu.start_year && edu.end_year 
                              ? `${edu.start_year} - ${edu.end_year}`
                              : edu.start_year 
                                ? `${edu.start_year}`
                                : 'Date not specified'
                            }
                          </span>
                          {edu.location && (
                            <>
                              <span>•</span>
                              <span>{edu.location}</span>
                            </>
                          )}
                        </div>
                        {edu.grade && (
                          <p className="text-sm text-gray-500 mt-1">Grade: {edu.grade}</p>
                        )}
                      </div>

                      {isOwner && (
                        <div className="flex items-center gap-1 ml-4">
                          <button
                            onClick={() => openEditModal(edu)}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Edit education"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(edu.id)}
                            disabled={isDeleting}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="Delete education"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {edu.description && (
                      <div className="mt-3">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{edu.description}</p>
                      </div>
                    )}

                    {edu.activities && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-900 mb-1">Activities and societies:</p>
                        <p className="text-sm text-gray-700">{edu.activities}</p>
                      </div>
                    )}

                    {edu.skills_used && edu.skills_used.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-900 mb-2">Skills:</p>
                        <div className="flex flex-wrap gap-2">
                          {edu.skills_used.map((skill, skillIndex) => (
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
              <GraduationCap className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Add your educational background</p>
              <button
                onClick={openAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add education
              </button>
            </div>
          )
        )}
      </div>

      {/* Add/Edit Education Modal */}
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
                      {editingEducation ? 'Edit Education' : 'Add Education'}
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
                    {/* School */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        School/University <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="school"
                        value={formData.school}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Stanford University"
                      />
                    </div>

                    {/* Degree */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Degree
                      </label>
                      <input
                        type="text"
                        name="degree"
                        value={formData.degree}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Bachelor of Science"
                      />
                    </div>

                    {/* Field of Study */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Field of Study
                      </label>
                      <input
                        type="text"
                        name="field_of_study"
                        value={formData.field_of_study}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Computer Science"
                      />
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
                        placeholder="e.g. Stanford, CA"
                      />
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Start Year */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Start Year
                        </label>
                        <select
                          name="start_year"
                          value={formData.start_year}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Year</option>
                          {years.map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>

                      {/* End Year */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          End Year
                        </label>
                        <select
                          name="end_year"
                          value={formData.end_year}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Year</option>
                          {years.map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Grade */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grade
                      </label>
                      <input
                        type="text"
                        name="grade"
                        value={formData.grade}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. 3.8 GPA, First Class, etc."
                      />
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
                        rows="3"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Describe your studies, achievements, etc."
                      />
                    </div>

                    {/* Activities */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Activities and Societies
                      </label>
                      <textarea
                        name="activities"
                        value={formData.activities}
                        onChange={handleInputChange}
                        rows="2"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Student Council, Sports Club, Volunteer Work"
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
                        value={formData.skills.join(', ')}
                        onChange={handleSkillsChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g. Research, Public Speaking, Data Analysis"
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
                        {editingEducation ? 'Updating...' : 'Adding...'}
                      </>
                    ) : (
                      editingEducation ? 'Update Education' : 'Add Education'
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