"use client";

import { X } from "lucide-react";

export default function TagBadge({
  label,
  onRemove,
  variant = "default",
}) {
  const base =
    "flex items-center gap-2 px-3 py-1.5 rounded text-sm";

  const variants = {
    default: "bg-gray-200 text-gray-800",
    secondary: "bg-gray-100 text-gray-900",
    destructive: "bg-red-100 text-red-700",
  };

  return (
    <span className={`${base} ${variants[variant]}`}>
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="hover:text-red-600"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}
