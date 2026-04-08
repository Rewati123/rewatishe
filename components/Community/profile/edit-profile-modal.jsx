"use client"

import { useState, useEffect } from "react"
import { X } from "lucide-react"
import  useAuthStore  from "@/stores/authStore"
import { InputField } from "@/components/ui/input-field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import PhoneNumberInput from "@/components/ui/PhoneNumberInput"
import ErrorMessage from "@/components/ui/error-message"
import { SaveCancelButtons } from "./save-cancel-buttons"
import { toast } from "@/hooks/use-toast"
import {
  validateProfile,
  validateExperience,
  validateEducation,
  validateSkill,
  PROFILE_CONFIG,
} from "@/lib/utils/community/profile-utils"
import { MONTHS, generateYears, getCurrentYear, getCurrentMonth } from "@/lib/utils/community/date-utils"
import useProfileStore from "@/stores/profilesStore"

/**
 * Edit profile modal component
 */
export function EditProfileModal() {
  const { profile } = useAuthStore()

  const{updateExperience,addExperience,showEditModal, isLoading,addEducation,updateProfile,updateEducation, loadProfile,
    editModalType,
    editModalData,
    closeEditModal,}= useProfileStore()
  const [formData, setFormData] = useState({})
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState("")

  useEffect(() => {
    if (editModalData) {
      setFormData(editModalData)
    } else {
      // Initialize with default values based on modal type
      switch (editModalType) {
        case "profile":
          setFormData({
            full_name: "",
            headline: "",
            location: "",
            phone: "",
            website: "",
          })
          break
        case "about":
          setFormData({ bio: profile?.bio || "" })
          break
        case "experience":
          setFormData({
            title: "",
            company: "",
            employment_type: "full-time",
            location: "",
            is_current: false,
            start_month: getCurrentMonth(),
            start_year: getCurrentYear(),
            end_month: null,
            end_year: null,
            description: "",
          })
          break
        case "education":
          setFormData({
            school: "",
            degree: "",
            field_of_study: "",
            start_year: getCurrentYear() - 4,
            end_year: getCurrentYear(),
            grade: "",
            activities: "",
            description: "",
          })
          break
        default:
          setFormData({})
      }
    }
    setErrors({})
    setGeneralError("")
  }, [editModalType, editModalData])

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setGeneralError("")
    console.log("Submitting form for:", editModalType, formData);
    let validation
    switch (editModalType) {
      case "profile":
        validation = validateProfile(formData)
        break
      case "experience":
        validation = validateExperience(formData)
        break
      case "education":
        validation = validateEducation(formData)
        break
      case "skill":
        validation = validateSkill(formData)
        break
      default:
        validation = { isValid: true, errors: {} }
    }

    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    let response
    try {
      switch (editModalType) {
        case "profile":
        case "about":
          response = await updateProfile(profile?.id, formData)
          break
        case "experience":
          if (editModalData?.id) {
            console.log("Updating experience with ID:", editModalData.id, formData)
            response = await updateExperience(editModalData.id, formData)
          } else {
            console.log("Adding new experience for user:", profile?.id, formData)
            response = await addExperience(profile?.id, formData)
          }
          break
        case "education":
          if (editModalData?.id) {
            response = await updateEducation(editModalData.id, formData)
          } else {
            response = await addEducation(profile?.id, formData)
          }
          break
      }

      if (response?.success) {
        try { await loadProfile(profile?.id) } catch {}
        toast({ title: 'Saved', description: 'Your changes have been saved.' })
        closeEditModal()
      } else {
        setGeneralError(response?.error || "Something went wrong. Please try again.")
      }
    } catch (error) {
      setGeneralError("Something went wrong. Please try again.")
    }
  }

  if (!showEditModal) return null

  const renderFormFields = () => {
    switch (editModalType) {
      case "profile":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full name *</label>
              <Input
                value={formData.full_name || ""}
                onChange={(e) => handleInputChange("full_name", e.target.value)}
                placeholder="Enter your full name"
              />
              {errors.full_name && <p className="text-sm text-red-600 mt-1">{errors.full_name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Headline</label>
              <Input
                value={formData.headline || ""}
                onChange={(e) => handleInputChange("headline", e.target.value)}
                placeholder="e.g., Software Engineer at Company"
              />
              {errors.headline ? (
                <p className="text-sm text-red-600 mt-1">{errors.headline}</p>
              ) : (
                <p className="text-sm text-gray-500 mt-1">Describe yourself in a few words</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
              <Input
                value={formData.location || ""}
                onChange={(e) => handleInputChange("location", e.target.value)}
                placeholder="e.g., San Francisco, CA"
              />
              {errors.location && <p className="text-sm text-red-600 mt-1">{errors.location}</p>}
            </div>
            <div>
              <PhoneNumberInput
                label="Phone"
                value={formData.phone || ""}
                onChange={(val) => handleInputChange("phone", val)}
                error={errors.phone}
                defaultCountry="us"
                placeholder="+1 555 123 4567"
              />
            </div>
            <InputField
              label="Website"
              type="url"
              value={formData.website || ""}
              onChange={(e) => handleInputChange("website", e.target.value)}
              error={errors.website}
              placeholder="https://yourwebsite.com"
            />
          </div>
        )

      case "about":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">About</label>
              <Textarea
                value={formData.bio || ""}
                onChange={(e) => handleInputChange("bio", e.target.value)}
                placeholder="Tell people about yourself..."
                rows={6}
                maxLength={2600}
              />
              <p className="text-sm text-gray-500 mt-1">{(formData.bio || "").length}/2600 characters</p>
            </div>
          </div>
        )

      case "experience":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Job title *</label>
              <Input
                value={formData.title || ""}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="e.g., Software Engineer"
              />
              {errors.title && <p className="text-sm text-red-600 mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Company *</label>
              <Input
                value={formData.company || ""}
                onChange={(e) => handleInputChange("company", e.target.value)}
                placeholder="e.g., Google"
              />
              {errors.company && <p className="text-sm text-red-600 mt-1">{errors.company}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Employment type</label>
                <select
                  value={formData.employment_type || "full-time"}
                  onChange={(e) => handleInputChange("employment_type", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {PROFILE_CONFIG.EMPLOYMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <Input
                  value={formData.location || ""}
                  onChange={(e) => handleInputChange("location", e.target.value)}
                  placeholder="e.g., San Francisco, CA"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="is_current"
                checked={formData.is_current || false}
                onChange={(e) => handleInputChange("is_current", e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="is_current" className="text-sm font-medium text-gray-700">
                I am currently working in this role
              </label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start date</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={formData.start_month || ""}
                    onChange={(e) => handleInputChange("start_month", Number.parseInt(e.target.value))}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Month</option>
                    {MONTHS.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={formData.start_year || ""}
                    onChange={(e) => handleInputChange("start_year", Number.parseInt(e.target.value))}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Year</option>
                    {generateYears().map((year) => (
                      <option key={year.value} value={year.value}>
                        {year.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {!formData.is_current && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End date</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={formData.end_month || ""}
                      onChange={(e) => handleInputChange("end_month", Number.parseInt(e.target.value))}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Month</option>
                      {MONTHS.map((month) => (
                        <option key={month.value} value={month.value}>
                          {month.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={formData.end_year || ""}
                      onChange={(e) => handleInputChange("end_year", Number.parseInt(e.target.value))}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Year</option>
                      {generateYears().map((year) => (
                        <option key={year.value} value={year.value}>
                          {year.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <Textarea
                value={formData.description || ""}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe your role and achievements..."
                rows={4}
                maxLength={2000}
              />
              <p className="text-sm text-gray-500 mt-1">{(formData.description || "").length}/2000 characters</p>
            </div>
          </div>
        )

      case "education":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">School *</label>
              <Input
                value={formData.school || ""}
                onChange={(e) => handleInputChange("school", e.target.value)}
                placeholder="e.g., Stanford University"
              />
              {errors.school && <p className="text-sm text-red-600 mt-1">{errors.school}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Degree</label>
              <Input
                value={formData.degree || ""}
                onChange={(e) => handleInputChange("degree", e.target.value)}
                placeholder="e.g., Bachelor of Science"
              />
              {errors.degree && <p className="text-sm text-red-600 mt-1">{errors.degree}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Field of study</label>
              <Input
                value={formData.field_of_study || ""}
                onChange={(e) => handleInputChange("field_of_study", e.target.value)}
                placeholder="e.g., Computer Science"
              />
              {errors.field_of_study && <p className="text-sm text-red-600 mt-1">{errors.field_of_study}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start year</label>
                <select
                  value={formData.start_year || ""}
                  onChange={(e) => handleInputChange("start_year", Number.parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select year</option>
                  {generateYears().map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">End year</label>
                <select
                  value={formData.end_year || ""}
                  onChange={(e) => handleInputChange("end_year", Number.parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select year</option>
                  {generateYears().map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Grade</label>
              <Input
                value={formData.grade || ""}
                onChange={(e) => handleInputChange("grade", e.target.value)}
                placeholder="e.g., 3.8 GPA, First Class Honours"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Activities and societies</label>
              <Input
                value={formData.activities || ""}
                onChange={(e) => handleInputChange("activities", e.target.value)}
                placeholder="e.g., Student Government, Chess Club"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <Textarea
                value={formData.description || ""}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe your education experience..."
                rows={3}
                maxLength={1000}
              />
              <p className="text-sm text-gray-500 mt-1">{(formData.description || "").length}/1000 characters</p>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  const getModalTitle = () => {
    switch (editModalType) {
      case "profile":
        return "Edit profile"
      case "about":
        return "Edit about"
      case "experience":
        return editModalData?.id ? "Edit experience" : "Add experience"
      case "education":
        return editModalData?.id ? "Edit education" : "Add education"
      default:
        return "Edit"
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">{getModalTitle()}</h2>
          <button
            onClick={closeEditModal}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex flex-col max-h-[calc(90vh-140px)]">
          <div className="flex-1 overflow-y-auto p-6">
            {generalError && <ErrorMessage message={generalError} className="mb-4" />}
            {renderFormFields()}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 p-6">
            <SaveCancelButtons
              onSave={handleSubmit}
              onCancel={closeEditModal}
              isLoading={isLoading}
              saveText={editModalData?.id ? "Save changes" : "Add"}
            />
          </div>
        </form>
      </div>
    </div>
  )
}
