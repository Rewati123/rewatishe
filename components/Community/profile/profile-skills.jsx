"use client"

import { Plus, X, Award, Edit3 } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { toast } from 'react-toastify'
import { getProficiencyLevelLabel, formatNumber } from "@/lib/utils/community/profile-utils"

/**
 * Profile skills section component
 * @param {Object} props - Component props
 * @param {Array} props.skills - Skills data
 * @param {boolean} props.isOwner - Whether current user owns this profile
 * @param {string} props.userId - User ID for operations
 */
export function ProfileSkills({ skills = [], isOwner = false, userId }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [localSkills, setLocalSkills] = useState(skills)
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [formData, setFormData] = useState({
    skill_name: "",
    proficiency_level: "intermediate",
    years_of_experience: 1
  })

  // Proficiency levels
  const proficiencyLevels = [
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" }
  ]

  // Fetch skills when userId changes
  useEffect(() => {
    if (userId) {
      fetchSkills()
    }
  }, [userId])

  const fetchSkills = async () => {
    try {
      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error
      
      setLocalSkills(data || [])
    } catch (error) {
      console.error('Fetch skills error:', error)
      toast.error('Failed to load skills')
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'years_of_experience' ? parseInt(value) || 0 : value
    }))
  }

  const resetForm = () => {
    setFormData({
      skill_name: "",
      proficiency_level: "intermediate",
      years_of_experience: 1
    })
    setEditingSkill(null)
  }

  const openAddModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (skill) => {
    setEditingSkill(skill)
    
    setFormData({
      skill_name: skill.skill_name || "",
      proficiency_level: skill.proficiency_level || "intermediate",
      years_of_experience: skill.years_of_experience || 1
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.skill_name.trim()) {
      toast.error('Skill name is required')
      return
    }

    // Check for duplicates when adding new skill
    if (!editingSkill) {
      const isDuplicate = localSkills.some(skill => 
        skill.skill_name?.toLowerCase() === formData.skill_name.toLowerCase()
      )
      
      if (isDuplicate) {
        toast.error('This skill already exists')
        return
      }
    }
    
    setIsSubmitting(true)

    try {
      const skillData = {
        user_id: userId,
        skill_name: formData.skill_name.trim(),
        proficiency_level: formData.proficiency_level,
        years_of_experience: formData.years_of_experience || 0,
        endorsements_count: editingSkill ? editingSkill.endorsements_count : 0
      }

      let result
      
      if (editingSkill) {
        // Update
        result = await supabase
          .from('skills')
          .update(skillData)
          .eq('id', editingSkill.id)
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Skill updated successfully!')
      } else {
        // Add
        result = await supabase
          .from('skills')
          .insert([skillData])
          .select()
          .single()
        
        if (result.error) throw result.error
        toast.success('Skill added successfully!')
      }

      await fetchSkills()
      router.refresh()
      setIsModalOpen(false)
      resetForm()
      
    } catch (error) {
      console.error('Submit skill error:', error)
      toast.error(editingSkill ? 'Failed to update skill' : 'Failed to add skill')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (skillId) => {
    if (!window.confirm("Are you sure you want to remove this skill?")) return
    
    setIsDeleting(true)
    try {
      const { error } = await supabase
        .from('skills')
        .delete()
        .eq('id', skillId)

      if (error) throw error

      toast.success('Skill deleted successfully!')
      await fetchSkills()
      router.refresh()
      
    } catch (error) {
      console.error('Delete skill error:', error)
      toast.error('Failed to delete skill')
    } finally {
      setIsDeleting(false)
    }
  }

  const validSkills = (localSkills || [])
    .filter(skill => skill !== null && skill !== undefined)

  return (
    <>
      {/* Main Skills Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Skills</h2>
          {isOwner && (
            <button
              onClick={openAddModal}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Add skill"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Skills List */}
        {validSkills.length > 0 ? (
          <div className="space-y-3">
            {validSkills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0">
                    <Award className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {skill.skill_name || 'Untitled Skill'}
                    </h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      {skill.proficiency_level && (
                        <span>{getProficiencyLevelLabel(skill.proficiency_level)}</span>
                      )}
                      {skill.years_of_experience > 0 && (
                        <>
                          <span>•</span>
                          <span>
                            {skill.years_of_experience} year{skill.years_of_experience !== 1 ? "s" : ""}
                          </span>
                        </>
                      )}
                      {skill.endorsements_count > 0 && (
                        <>
                          <span>•</span>
                          <span>{formatNumber(skill.endorsements_count)} endorsements</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isOwner && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(skill)}
                      className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                      title="Edit skill"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(skill.id)}
                      disabled={isDeleting}
                      className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      title="Delete skill"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          !isModalOpen && (
            <div className="text-center py-8">
              <Award className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">
                {isOwner ? 'Showcase your skills and expertise' : 'No skills added yet'}
              </p>
              {isOwner && (
                <button
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Add skills
                </button>
              )}
            </div>
          )
        )}
      </div>

      {/* Add/Edit Skill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div className="fixed inset-0 transition-opacity" onClick={() => setIsModalOpen(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSubmit}>
                {/* Modal header */}
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {editingSkill ? 'Edit Skill' : 'Add Skill'}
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
                    {/* Skill Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Skill Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="skill_name"
                        value={formData.skill_name}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., JavaScript, Project Management"
                      />
                    </div>

                    {/* Proficiency Level */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Proficiency Level
                      </label>
                      <select
                        name="proficiency_level"
                        value={formData.proficiency_level}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        {proficiencyLevels.map(level => (
                          <option key={level.value} value={level.value}>
                            {level.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Years of Experience */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        name="years_of_experience"
                        value={formData.years_of_experience}
                        onChange={handleInputChange}
                        min="0"
                        max="50"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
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
                        {editingSkill ? 'Updating...' : 'Adding...'}
                      </>
                    ) : (
                      editingSkill ? 'Update Skill' : 'Add Skill'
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