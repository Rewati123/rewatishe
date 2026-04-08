"use client"

import { useState, useMemo } from "react"
import { supabase } from "@/lib/supabase"
import { generateSlugFromName } from "@/lib/utils/community/slug"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"

export default function PublicProfileUrlModal({ open, onClose, profile }) {
  const router = useRouter()
  const { toast } = useToast()
  const [fullName, setFullName] = useState(profile?.full_name || "")
  const [saving, setSaving] = useState(false)

  const baseUrl = useMemo(() => {
    if (typeof window === "undefined") return ""
    const origin = window.location.origin
    return `${origin}/profile/`
  }, [])

  const valid = useMemo(() => {
    if (!fullName) return false
    if (fullName.length < 3 || fullName.length > 50) return false
    
    // Validate that the name can generate a valid slug
    const slug = generateSlugFromName(fullName)
    return slug.length >= 3 && /^[a-z0-9\-]+$/.test(slug)
  }, [fullName])

  // Generate preview slug - moved before conditional return
  const previewSlug = useMemo(() => {
    return fullName ? generateSlugFromName(fullName) : generateSlugFromName(profile?.full_name || "")
  }, [fullName, profile?.full_name])

  // Current URL using only full_name (no ID)
  const currentSlug = useMemo(() => {
    return generateSlugFromName(profile?.full_name || "")
  }, [profile?.full_name])

  const currentUrl = useMemo(() => {
    return currentSlug ? `${baseUrl}${currentSlug}` : ""
  }, [currentSlug, baseUrl])

  // Early return must come AFTER all hooks
  if (!open) return null

  async function onSave() {
    try {
      setSaving(true)

      const newFullName = fullName.trim()

      if (!newFullName || newFullName.length < 3) {
        toast({ 
          title: "Invalid name", 
          description: "Please enter a valid full name (minimum 3 characters).", 
          variant: "destructive" 
        })
        setSaving(false)
        return
      }

      // Generate slug from the new full name
      const newSlug = generateSlugFromName(newFullName)
      
      if (!newSlug || newSlug.length < 3) {
        toast({ 
          title: "Invalid name format", 
          description: "Please enter a name that can generate a valid URL.", 
          variant: "destructive" 
        })
        setSaving(false)
        return
      }

      // Check if this slug already exists for another user
      const { data: allProfiles, error: fetchError } = await supabase
        .from("profiles")
        .select("id, full_name")

      if (fetchError) {
        toast({ 
          title: "Error checking availability", 
          description: "Could not verify if this name is available.", 
          variant: "destructive" 
        })
        setSaving(false)
        return
      }

      if (allProfiles) {
        const slugTakenByOtherUser = allProfiles.some(p => {
          if (p.id === profile.id) return false // Skip current user
          
          const otherSlug = generateSlugFromName(p.full_name || "")
          return otherSlug === newSlug
        })
        
        if (slugTakenByOtherUser) {
          toast({ 
            title: "Name already taken", 
            description: "This name creates a URL that's already in use. Please use a different name.", 
            variant: "destructive" 
          })
          setSaving(false)
          return
        }
      }

      // Update the full_name in the database
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ 
          full_name: newFullName
        })
        .eq("id", profile.id)

      if (updateError) {
        toast({ 
          title: "Update failed", 
          description: updateError.message || "Could not update profile name", 
          variant: "destructive" 
        })
        setSaving(false)
        return
      }

      toast({ 
        title: "Updated", 
        description: "Profile name and URL updated successfully." 
      })

      // Navigate to the new URL
      router.push(`/profile/${newSlug}`)
      onClose?.()
    } catch (e) {
      toast({ 
        title: "Error", 
        description: e.message || "Unexpected error", 
        variant: "destructive" 
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Edit profile name & URL</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✖</button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700">Current public URL</p>
            {currentUrl ? (
              <a href={currentUrl} target="_blank" rel="noreferrer" className="text-sm text-blue-600 break-all hover:underline">
                {currentUrl}
              </a>
            ) : (
              <p className="text-sm text-gray-500 break-all">No profile URL available</p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              URL is generated from your full name only (no ID)
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3 py-2 border rounded-md outline-none text-sm"
              maxLength={50}
            />
            <p className="mt-1 text-xs text-gray-500">
              This will change both your display name and your profile URL. Use 3–50 characters.
            </p>
            {!valid && fullName && (
              <p className="mt-1 text-xs text-red-600">
                {fullName.length < 3 || fullName.length > 50 
                  ? "Full name must be between 3 and 50 characters." 
                  : "Name contains invalid characters or cannot generate a valid URL."}
              </p>
            )}
          </div>

          <div className="bg-gray-50 p-3 rounded-md">
            <p className="text-sm font-medium text-gray-700 mb-1">New URL Preview</p>
            <p className="text-sm text-gray-600 break-all">
              {baseUrl}
              <span className={`font-semibold ${previewSlug ? "text-gray-800" : "text-gray-400"}`}>
                {previewSlug || "your-name"}
              </span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Your profile will be accessible at: /profile/{previewSlug || "your-name"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Note: Profile URLs no longer include user ID
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 text-sm rounded-md border">Cancel</button>
          <button
            disabled={saving || !valid || !fullName}
            onClick={onSave}
            className={`px-3 py-1.5 text-sm rounded-md ${saving || !valid || !fullName ? "bg-gray-300 cursor-not-allowed" : "bg-pink-600 hover:bg-pink-700 text-white"}`}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  )
}