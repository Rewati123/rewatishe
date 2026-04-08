"use client";
import React from "react";

const ReportOption = ({ label, selected, onSelect }) => {
  return (
    <button
      onClick={() => onSelect(label)}
      className={`px-4 py-2 rounded-full border text-sm font-medium transition ${
        selected === label
          ? "bg-pink-600 text-white border-pink-600"
          : "bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300"
      }`}
    >
      {label}
    </button>
  );
};

export default ReportOption;
