"use client"

import { useEffect, useState } from 'react'
import { mentionToDisplayText } from '@/lib/utils/mention-utils'

/**
 * Enhanced textarea that shows display names to users but stores enhanced mention format
 */
export default function MentionTextarea({ value, onChange, ...props }) {
  const [displayValue, setDisplayValue] = useState('')

  useEffect(() => {
    // Convert enhanced format to display format for user viewing
    setDisplayValue(mentionToDisplayText(value || ''))
  }, [value])

  const handleChange = (e) => {
    const newDisplayValue = e.target.value
    setDisplayValue(newDisplayValue)
    
    // For now, pass the display value as-is
    // The mention insertion logic will handle the enhanced format
    onChange(newDisplayValue)
  }

  return (
    <textarea
      {...props}
      value={displayValue}
      onChange={handleChange}
    />
  )
}