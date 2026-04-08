/**
 * CollapsibleCard Component
 * A reusable card component with expand/collapse functionality
 */

import { ChevronDown, ChevronUp } from 'lucide-react'

export default function CollapsibleCard({
  id,
  title,
  description,
  icon: Icon,
  tip,
  isExpanded,
  onToggle,
  isCompleted = false,
  children,
  className = ''
}) {
  return (
    <div className={`bg-white rounded-2xl shadow-lg overflow-hidden ${className}`}>
      {/* Card Header */}
      <div 
        className="p-6 cursor-pointer border-b border-gray-100"
        onClick={() => onToggle(id)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isCompleted ? 'bg-green-100' : 'bg-pink-100'
            }`}>
              <Icon className={`w-6 h-6 ${
                isCompleted ? 'text-green-600' : 'text-pink-600'
              }`} />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
              <p className="text-gray-600">{description}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {tip && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">
                <span>{tip}</span>
              </div>
            )}
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </div>
        </div>
      </div>
      
      {/* Card Content */}
      {isExpanded && (
        <div className="p-6">
          {children}
        </div>
      )}
    </div>
  )
}
