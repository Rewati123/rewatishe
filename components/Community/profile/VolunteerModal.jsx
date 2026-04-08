import { useState } from "react";
import { X, Check } from "lucide-react";

export default function VolunteerModal({ show, onClose }) {
  const [step, setStep] = useState(1); // step 1 = intro, step 2 = preferences

  // ✅ States for skills and locations
  const [skills, setSkills] = useState(["Leadership"]);
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [newSkill, setNewSkill] = useState("");

  const [locations, setLocations] = useState(["Noida, Uttar Pradesh"]);
  const [isAddingLocation, setIsAddingLocation] = useState(false);
  const [newLocation, setNewLocation] = useState("");

  // ✅ Volunteering Modes (On-site, Hybrid, Remote)
  const [selectedModes, setSelectedModes] = useState([]);

  if (!show) return null;

  const handleAddSkill = () => {
    if (newSkill.trim() !== "") {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
      setIsAddingSkill(false);
    }
  };

  const handleAddLocation = () => {
    if (newLocation.trim() !== "") {
      setLocations([...locations, newLocation.trim()]);
      setNewLocation("");
      setIsAddingLocation(false);
    }
  };

  const toggleMode = (mode) => {
    if (selectedModes.includes(mode)) {
      setSelectedModes(selectedModes.filter((m) => m !== mode));
    } else {
      setSelectedModes([...selectedModes, mode]);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 relative overflow-y-auto max-h-[90vh]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>

        {step === 1 && (
          <>
            {/* Step 1: How it works */}
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              How it works
            </h2>
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <img src="/icons/heart-hands.png" alt="" className="w-10 h-10" />
                <span className="text-sm text-gray-800">
                  Tell us about the causes you care about
                </span>
              </div>
              <div className="flex items-start gap-4">
                <img src="/icons/skills.png" alt="" className="w-10 h-10" />
                <span className="text-sm text-gray-800">
                  Define your skills and volunteering preferences
                </span>
              </div>
              <div className="flex items-start gap-4">
                <img src="/icons/search.png" alt="" className="w-10 h-10" />
                <span className="text-sm text-gray-800">
                  Get found in search results when nonprofits search for volunteers
                </span>
              </div>
              <div className="flex items-start gap-4">
                <img src="/icons/profile-card.png" alt="" className="w-10 h-10" />
                <span className="text-sm text-gray-800">
                  Have your volunteer preferences displayed on your profile
                </span>
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <button
                onClick={() => setStep(2)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-5 py-1.5 rounded-full"
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            {/* Step 2: Volunteer Preferences */}
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Let's set up your volunteer preferences
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Your selections will help match you with relevant volunteer
              opportunities
            </p>
            <p className="text-xs text-gray-500 mb-2">* indicates required</p>

            {/* Checkbox List */}
            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto border p-2 rounded-md">
              {[
                "Animal Welfare",
                "Arts and Culture",
                "Clean Water and Sanitation",
                "Child Welfare",
                "Civil Rights, Social Action, and Civic Engagement",
                "Crime and Legal Related",
                "Community Improvement",
                "Disaster and Humanitarian Relief",
                "Diversity, Equity, and Inclusion",
                "Economic Empowerment",
                "Education",
                "Elderly Care",
                "Employment / Workforce Development",
                "Environmental Sustainability",
                "Food, Agriculture, and Nutrition",
                "Gender Equity",
                "Health - General and Rehabilitative",
                "Housing and Shelter",
                "Human Rights",
                "Hunger and Food Security",
                "International, Foreign Affairs, and National Security",
                "Medical Research",
                "Mental Health and Crisis Intervention",
                "Poverty Alleviation",
                "Public Safety and Disaster Preparedness",
                "Racial Justice",
                "Recreation and Sports",
                "Religion",
                "Refugee and Migrant Support",
                "Science and Technology",
                "Veteran Support",
              ].map((item, idx) => (
                <label key={idx} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4" />
                  {item}
                </label>
              ))}
            </div>

            {/* Skills */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Skills*
              </label>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-green-700 text-white rounded-full text-sm flex items-center gap-1"
                  >
                    {skill}
                    <button
                      onClick={() =>
                        setSkills(skills.filter((_, i) => i !== idx))
                      }
                    >
                      ✕
                    </button>
                  </span>
                ))}

                {isAddingSkill ? (
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddSkill()}
                    className="border px-2 py-1 rounded-md text-sm"
                    autoFocus
                    onBlur={() => {
                      if (newSkill.trim() === "") setIsAddingSkill(false);
                    }}
                  />
                ) : (
                  <button
                    className="border border-blue-500 text-blue-600 px-3 py-1 rounded-full text-sm"
                    onClick={() => setIsAddingSkill(true)}
                  >
                    + Add skill
                  </button>
                )}
              </div>
            </div>

            {/* Volunteering Modes (On-site, Hybrid, Remote) */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Volunteering Type*
              </label>
              <div className="flex gap-2 flex-wrap">
                {["On-site", "Hybrid", "Remote"].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => toggleMode(mode)}
                    className={`flex items-center justify-between px-4 py-2 border rounded-full min-w-[110px] text-sm
                      ${
                        selectedModes.includes(mode)
                          ? "border-blue-500 bg-blue-50 text-blue-600"
                          : "border-gray-300 text-gray-700"
                      }
                    `}
                  >
                    <span>{mode}</span>
                    {selectedModes.includes(mode) && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Custom Locations */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Custom Locations*
              </label>
              <div className="flex flex-wrap gap-2">
                {locations.map((loc, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-green-700 text-white rounded-full text-sm flex items-center gap-1"
                  >
                    {loc}
                    <button
                      onClick={() =>
                        setLocations(locations.filter((_, i) => i !== idx))
                      }
                    >
                      ✕
                    </button>
                  </span>
                ))}

                {isAddingLocation ? (
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddLocation()}
                    className="border px-2 py-1 rounded-md text-sm"
                    autoFocus
                    onBlur={() => {
                      if (newLocation.trim() === "")
                        setIsAddingLocation(false);
                    }}
                  />
                ) : (
                  <button
                    className="border border-blue-500 text-blue-600 px-3 py-1 rounded-full text-sm"
                    onClick={() => setIsAddingLocation(true)}
                  >
                    + Add location
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-blue-600 underline cursor-pointer">
              Learn more about your privacy
            </p>

            {/* Save Button */}
            <div className="flex justify-end mt-6">
              <button
                onClick={onClose}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-5 py-1.5 rounded-full"
              >
                Save
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
