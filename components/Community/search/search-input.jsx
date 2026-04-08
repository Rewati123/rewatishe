"use client"

import { useState, useRef, useEffect } from "react"
import { Search, X, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * SearchInput Component - Enhanced search input with suggestions
 */
export function SearchInput({
  value = "",
  onChange,
  onSubmit,
  onClear,
  onFocus,
  onBlur,
  placeholder = "Search...",
  size = "md",
  loading = false,
  className = "",
  autoFocus = false,
}) {
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef(null)

  const sizeClasses = {
    sm: "h-9 text-sm",
    md: "h-10 text-base",
    lg: "h-12 text-lg",
  }

  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  }

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
    }
  }, [autoFocus])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSubmit && value.trim()) {
      onSubmit(value.trim())
    }
  }

  const handleChange = (e) => {
    const newValue = e.target.value
    if (onChange) {
      onChange(newValue)
    }
  }

  const handleClear = () => {
    if (onClear) {
      onClear()
    }
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  const handleFocus = (e) => {
    setIsFocused(true)
    if (onFocus) {
      onFocus(e)
    }
  }

  const handleBlur = (e) => {
    setIsFocused(false)
    if (onBlur) {
      onBlur(e)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("relative", className)}>
      <div
        className={cn(
          "relative flex items-center border border-gray-300 rounded-lg bg-white transition-all duration-200",
          sizeClasses[size],
          isFocused && "ring-2 ring-blue-500 border-blue-500",
          "hover:border-gray-400",
        )}
      >
        {/* Search Icon */}
        <div className="absolute left-3 flex items-center pointer-events-none">
          {loading ? (
            <Loader2 className={cn("animate-spin text-gray-400", iconSizes[size])} />
          ) : (
            <Search className={cn("text-gray-400", iconSizes[size])} />
          )}
        </div>

        {/* Input Field */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={cn(
            "w-full pl-10 pr-10 py-0 border-0 bg-transparent focus:outline-none focus:ring-0",
            "placeholder-gray-500 text-gray-900",
          )}
          autoComplete="off"
          spellCheck="false"
        />

        {/* Clear Button */}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 flex items-center justify-center hover:bg-gray-100 rounded-full p-1 transition-colors duration-200"
          >
            <X className={cn("text-gray-400 hover:text-gray-600", iconSizes[size])} />
          </button>
        )}
      </div>
    </form>
  )
}
