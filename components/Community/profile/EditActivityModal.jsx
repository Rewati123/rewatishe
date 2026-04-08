"use client"

import { useState } from "react"
import { X } from "lucide-react"

export default function EditActivityModal({ isOpen, onClose }) {
  const [selected, setSelected] = useState("Posts") // 👈 default "Posts"

  if (!isOpen) return null

  const activityTypes = [
    "Posts",
    "Comments",
    "Videos",
    "Images",
    "Articles",
    "Newsletter",
    "Events",
    "Documents",
  ]

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-[600px] max-h-[80vh] p-6 shadow-lg relative overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">
            What content do you want to show first?
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Your recent activity will only display content from the past 360 days.
        </p>

        {/* Options */}
        <div className="flex flex-col gap-2 mb-6">
          {activityTypes.map((type) => (
            <label
              key={type}
              className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
            >
              <input
                type="radio"
                name="activityType"
                value={type}
                checked={selected === type} // 👈 default selected
                onChange={(e) => setSelected(e.target.value)}
                className="h-4 w-4"
              />
              <span>{type}</span>
              <span className="text-xs text-gray-400">
                (None posted in the past year)
              </span>
            </label>
          ))}
        </div>

        {/* Footer */}
        <div className="flex justify-end">
          <button
            onClick={() => {
              console.log("Selected Activity:", selected) // 👈 backend call yahan kar sakte ho
              onClose()
            }}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
