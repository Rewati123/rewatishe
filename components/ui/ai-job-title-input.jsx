"use client"

import { useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { 
  Briefcase, 
  User,
} from 'lucide-react'
import { useCelebrationProfile } from '@/hooks/useCelebrationProfile'



export default function AIJobTitleInput({ 
  value, 
  onChange, 
  placeholder = "Enter job title...",
  className = "",
  label = "Job Title"
}) {
  const { profileData, currentPosition } = useCelebrationProfile()
  const inputRef = useRef(null)

  const handleInputChange = (e) => {
    const newValue = e.target.value
    onChange(newValue)
  }

  const handleQuickFill = () => {
    if (currentPosition) {
      onChange(currentPosition)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-medium text-gray-700">
          {label}
        </label>
        {currentPosition && value !== currentPosition && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleQuickFill}
            className="text-xs text-blue-600 hover:text-blue-800 p-1 h-auto"
          >
            <User className="w-3 h-3 mr-1" />
            Use current: {currentPosition}
          </Button>
        )}
      </div>

      <div className="relative">
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 z-10">
          <Briefcase className="w-4 h-4 text-gray-400" />
        </div>
        
        <Input
          ref={inputRef}
          value={value}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="pl-10 pr-10"
        />
      </div>
    </div>
  )
}
