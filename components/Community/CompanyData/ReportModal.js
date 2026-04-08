"use client";
import React, { useState } from "react";
import ReportOption from "./ReportOption";

const reportCategories = [
  "Spam",
  "Misinformation",
  "Hateful speech",
  "Harassment",
  "Threats or violence",
  "Illegal goods and services",
  "Fraud or scam",
  "Fake account",
  "Graphic content",
  "Self-harm",
  "Sexual content",
  "Dangerous or extremist organizations",
  "Impersonation",
  "Child exploitation",
  "Infringement",
];

const ReportModal = ({ isOpen, onClose, onSubmit }) => {
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selected) return alert("⚠️ Please select a reason first!");
    setLoading(true);
    await onSubmit(selected);
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-lg w-[90%] max-w-lg p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 text-xl"
        >
          ✖
        </button>

        <h2 className="text-xl font-semibold mb-4 text-gray-800">Report</h2>
        <p className="text-sm text-gray-600 mb-4">
          Select the policy that applies:
        </p>

        <div className="flex flex-wrap gap-2 mb-6">
          {reportCategories.map((item) => (
            <ReportOption
              key={item}
              label={item}
              selected={selected}
              onSelect={setSelected}
            />
          ))}
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded-full text-gray-700 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selected || loading}
            className={`px-5 py-2 rounded-full font-semibold ${
              selected
                ? "bg-pink-600 text-white hover:bg-pink-700"
                : "bg-gray-300 text-gray-600 cursor-not-allowed"
            }`}
          >
            {loading ? "Submitting..." : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportModal;
