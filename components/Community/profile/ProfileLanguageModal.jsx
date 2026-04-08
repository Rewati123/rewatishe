"use client"

import { X } from "lucide-react"
import { useState } from "react"

export default function ProfileLanguageModal({ open, onClose }) {
  const [step, setStep] = useState(1) // step 1 -> settings, step 2 -> create new profile
  const [language, setLanguage] = useState("")
  const [makePrimary, setMakePrimary] = useState(false)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-black"
        >
          <X className="w-5 h-5" />
        </button>

        {step === 1 && (
          <>
            {/* Header */}
            <h2 className="text-lg font-semibold mb-4">Profile language settings</h2>

            {/* Info Section */}
            <div className="bg-gray-50 border rounded-lg p-4 mb-4 flex space-x-4">
              <div className="flex-1 text-sm text-gray-700">
                🌍 Add more than one language on your profile to make finding you easier.
              </div>
              <div className="flex-1 text-sm text-gray-700">
                👓 We will match viewers’ language to your available language profile.
                If there’s no match, your default profile will be shown.
              </div>
            </div>

            {/* Languages */}
            <div>
              <h3 className="text-sm font-medium mb-2">Languages</h3>
              <div className="flex items-center space-x-2 mb-4">
                <span className="px-3 py-1 bg-gray-100 rounded-full text-sm">English</span>
                <button
                  onClick={() => setStep(2)}
                  className="px-3 py-1 border border-blue-600 text-blue-600 rounded-full text-sm hover:bg-blue-50"
                >
                  + Add language
                </button>
              </div>
            </div>

            {/* Note */}
            <p className="text-xs text-gray-600">
              ⚡ You can only have 1 profile per language. When you switch your primary language
              profile, empty sections will be filled using your previous primary language.
              <a href="#" className="text-blue-600 hover:underline ml-1">
                Learn more about creating profiles in another language.
              </a>
            </p>
          </>
        )}

        {step === 2 && (
          <>
            {/* Header */}
            <h2 className="text-lg font-semibold mb-4">Language of new profile</h2>

            {/* Language Select */}
            <div className="flex items-center space-x-4 mb-4">
              <select
                className="border rounded-lg px-3 py-2 w-1/2"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="">Choose…</option>
                <option value="Hindi">Hindi</option>
                <option value="French">French</option>
                <option value="Spanish">Spanish</option>
              </select>

              {/* Toggle for Primary */}
              <label className="flex items-center space-x-2 text-sm">
                <span>Make primary language</span>
                <input
                  type="checkbox"
                  checked={makePrimary}
                  onChange={() => setMakePrimary(!makePrimary)}
                  className="h-4 w-4"
                />
              </label>
            </div>

          {/* Show only if language selected */}
{language && (
  <div className="border-t pt-4">
    <p className="text-sm font-medium mb-3">
      Start your {language} profile with your name and headline
    </p>

    <div className="grid grid-cols-2 gap-4 mb-3">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          First Name
        </label>
        <input
          type="text"
          placeholder="First Name"
          defaultValue="Rewati"
          className="border rounded-lg px-3 py-2 text-sm w-full"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Last Name
        </label>
        <input
          type="text"
          placeholder="Last Name"
          defaultValue="Raman"
          className="border rounded-lg px-3 py-2 text-sm w-full"
        />
      </div>
    </div>

    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">
        Headline
      </label>
      <input
        type="text"
 
        className="border rounded-lg px-3 py-4 text-sm w-full mb-4 h-32"
      />
    </div>

    <button className="bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-blue-700">
      Create Profile
    </button>
  </div>
)}

          </>
        )}
      </div>
    </div>
  )
}
