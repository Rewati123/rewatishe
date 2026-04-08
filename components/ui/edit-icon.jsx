/**
 * Global Edit Icon Component
 * Standardized edit icon that opens appropriate edit modals
 */
"use client"

import { Pencil, Edit3 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function EditIcon({ 
  onClick, 
  variant = "ghost", 
  size = "sm", 
  className = "",
  iconType = "pencil",
  tooltip = "Edit"
}) {
  const IconComponent = iconType === "pencil" ? Pencil : Edit3

  return (
    <Button
      variant={variant}
      size={size}
      onClick={onClick}
      className={`p-2 h-8 w-8 ${className}`}
      title={tooltip}
    >
      <IconComponent className="h-4 w-4" />
    </Button>
  )
}

/**
 * Edit Icon for Profile sections
 */
export function ProfileEditIcon({ onEdit, section, data }) {
  const handleClick = () => {
    console.log('ProfileEditIcon clicked:', section, data)
    if (onEdit) {
      onEdit(section, data)
    }
  }

  return (
    <EditIcon
      onClick={handleClick}
      className="text-gray-400 hover:text-gray-600"
      tooltip={`Edit ${section}`}
    />
  )
}