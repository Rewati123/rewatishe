"use client"

import { AuthButton } from "@/components/ui/auth-button"

/**
 * Save/Cancel buttons component
 * @param {Object} props - Component props
 * @param {Function} props.onSave - Save handler
 * @param {Function} props.onCancel - Cancel handler
 * @param {boolean} props.isLoading - Loading state
 * @param {string} props.saveText - Save button text
 * @param {string} props.cancelText - Cancel button text
 * @param {boolean} props.disabled - Disabled state
 */
export function SaveCancelButtons({
  onSave,
  onCancel,
  isLoading = false,
  saveText = "Save",
  cancelText = "Cancel",
  disabled = false,
}) {
  return (
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        disabled={isLoading}
        className="px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50 transition-colors"
      >
        {cancelText}
      </button>
      <AuthButton type="submit" onClick={onSave} loading={isLoading} disabled={disabled}>
        {saveText}
      </AuthButton>
    </div>
  )
}
