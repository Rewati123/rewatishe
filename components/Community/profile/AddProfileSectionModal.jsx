"use client"
import { useRef, useState } from "react"
import { X } from "lucide-react"
import useAuthStore from "@/stores/authStore"
import useProfileStore from "@/stores/profilesStore"
import VolunteerModal from "@/components/Community/profile/VolunteerModal"
import { Input } from "@/components/ui/input"

export default function AddProfileSectionModal({ isOpen, onClose }) {
  const { user } = useAuthStore()
  const {
    openEditModal,
    addSkill,
    uploadAvatar,
  } = useProfileStore()

  const fileInputRef = useRef(null)
  const [addingSkill, setAddingSkill] = useState(false)
  const [skillName, setSkillName] = useState("")
  const [showVolunteer, setShowVolunteer] = useState(false)
  const [uploading, setUploading] = useState(false)

  if (!isOpen) return null

  const handleAddAbout = () => { openEditModal("about") ; onClose?.() }
  const handleAddEducation = () => { openEditModal("education") ; onClose?.() }
  const handleAddPosition = () => { openEditModal("experience") ; onClose?.() }

  const handlePickPhoto = () => { fileInputRef.current?.click() }
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !user?.id) return
    setUploading(true)
    try {
      await uploadAvatar(user.id, file)
      onClose?.()
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleAddSkill = async () => {
    const name = (skillName || "").trim()
    if (!name || !user?.id) return
    await addSkill(user.id, { skill_name: name, proficiency_level: "beginner", years_of_experience: 0 })
    setSkillName("")
    setAddingSkill(false)
    onClose?.()
  }

  const handleVolunteer = () => {
    setShowVolunteer(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <div className="bg-white w-full max-w-lg rounded-lg shadow-lg overflow-y-auto max-h-[90vh] animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-4 py-3 border-b">
          <h2 className="text-lg font-semibold">Add to profile</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-6">
          <div>
            <div className="flex justify-between items-center cursor-pointer">
              <h3 className="text-base font-medium">Core</h3>
              <span className="text-gray-500">▼</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Start with the basics. Filling out these sections will help you be discovered
              by recruiters and people you may know
            </p>
            <div className="mt-3 space-y-3">
              <button onClick={handleAddAbout} className="w-full text-left text-blue-600 hover:underline">Add about</button>
              <button onClick={handleAddEducation} className="w-full text-left text-blue-600 hover:underline">Add education</button>
              <button onClick={handleAddPosition} className="w-full text-left text-blue-600 hover:underline">Add position</button>
              <button className="w-full text-left text-gray-400 cursor-not-allowed" title="Coming soon">Add services</button>
              <button className="w-full text-left text-gray-400 cursor-not-allowed" title="Coming soon">Add career break</button>
              {!addingSkill ? (
                <button onClick={() => setAddingSkill(true)} className="w-full text-left text-blue-600 hover:underline">Add skills</button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    placeholder="e.g., React"
                    className="flex-1"
                  />
                  <button onClick={handleAddSkill} className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm">Add</button>
                  <button onClick={() => setAddingSkill(false)} className="px-3 py-2 border rounded-md text-sm">Cancel</button>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center cursor-pointer">
              <h3 className="text-base font-medium">Recommended</h3>
              <span className="text-gray-500">▼</span>
            </div>
            <div className="mt-3 space-y-3">
              <button disabled={uploading} onClick={handlePickPhoto} className="w-full text-left text-blue-600 hover:underline disabled:opacity-60">{uploading ? 'Uploading…' : 'Add profile photo'}</button>
              <button className="w-full text-left text-gray-400 cursor-not-allowed" title="Coming soon">Add featured</button>
              <button className="w-full text-left text-gray-400 cursor-not-allowed" title="Coming soon">Add licenses & certifications</button>
              <button onClick={handleVolunteer} className="w-full text-left text-blue-600 hover:underline">Add volunteer experience</button>
            </div>
          </div>
        </div>
      </div>

      <VolunteerModal show={showVolunteer} onClose={() => setShowVolunteer(false)} />

      <style jsx>{`
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scaleIn { animation: scaleIn 0.2s ease-out; }
      `}</style>
    </div>
  )
}
