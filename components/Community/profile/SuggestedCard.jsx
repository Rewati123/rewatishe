"use client"

import { useState } from "react"
import { FileText, X } from "lucide-react"
import useProfileStore from "@/stores/profilesStore"
import useAuthStore from "@/stores/authStore"
import { Textarea } from "@/components/ui/textarea"

export default function SuggestedCard({ profile }) {
  const [isOpen, setIsOpen] = useState(false)
  const [summary, setSummary] = useState(profile?.bio || "")
  const { updateProfileBio } = useProfileStore()
  const { user } = useAuthStore()

  const handleSave = async () => {
    if (!user) return
    try {
      await updateProfileBio(user.id, summary) // 👈 store action call
      setIsOpen(false)
    } catch (err) {
      console.error("Failed to update bio:", err)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <h2 className="text-lg font-semibold mb-3">Suggested for you</h2>

      {/* Card */}
      <div className="border rounded-lg p-4 flex items-start space-x-3">
        <div className="bg-blue-50 p-2 rounded-md">
          <FileText className="w-6 h-6 text-blue-600" />
        </div>

        <div className="flex-1">
          <p className="font-medium">
            Write a summary to highlight your personality or work experience
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Members who include a summary receive up to{" "}
            <span className="font-semibold">3.9 times</span> as many profile views.
          </p>

          <button
            onClick={() => setIsOpen(true)}
            className="mt-3 px-4 py-1.5 border border-black rounded-full text-sm font-medium hover:bg-gray-50"
          >
            Add a summary
          </button>
        </div>
      </div>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white w-[600px] rounded-xl shadow-lg overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Add summary</h2>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4">
              <p className="text-sm text-gray-600 mb-3">
                You can write about your years of experience, industry, or skills. 
                People also talk about their achievements or previous job experiences.
              </p>

              <Textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={2600}
                className="w-full border rounded-lg p-3 h-48 text-sm focus:outline-none focus:ring focus:ring-blue-200"
                placeholder="Write your summary here..."
                rows={10}
              />

              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Get AI suggestions with Premium</span>
                <span>{summary.length}/2600</span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end p-4 border-t">
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-full hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
