"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

/**
 * LivenessGuideSettings - Component for configuring liveness detection guide settings
 * 
 * @param {Object} props
 * @param {string} props.currentGuideType - Currently selected guide type
 * @param {Function} props.onGuideTypeChange - Callback when guide type changes
 * @param {boolean} props.showPreview - Whether to show preview of different guides
 */
const LivenessGuideSettings = ({
  currentGuideType = 'basic',
  onGuideTypeChange,
  showPreview = false
}) => {
  const [selectedType, setSelectedType] = useState(currentGuideType)

  const guideTypes = [
    {
      id: 'basic',
      name: 'Basic Guide',
      description: 'Basic text-based instructions with color-coded states',
      features: ['Clear status messages', 'Progress indicators', 'Responsive design']
    },
    {
      id: 'advanced',
      name: 'Advanced Guide',
      description: 'Enhanced visual experience with eye animations and transitions',
      features: ['Eye blink animations', 'Smooth transitions', 'Visual progress indicators', 'Enhanced feedback']
    }
  ]

  const handleTypeChange = (newType) => {
    setSelectedType(newType)
    onGuideTypeChange?.(newType)
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Liveness Detection Guide</h3>
        <p className="text-sm text-gray-600 mb-4">
          Choose how users are guided through the liveness detection process
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {guideTypes.map((guide) => (
          <Card 
            key={guide.id}
            className={`cursor-pointer transition-all duration-200 ${
              selectedType === guide.id 
                ? 'ring-2 ring-blue-500 bg-blue-50' 
                : 'hover:bg-gray-50'
            }`}
            onClick={() => handleTypeChange(guide.id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{guide.name}</CardTitle>
                {selectedType === guide.id && (
                  <Badge variant="default" className="bg-blue-500">
                    Active
                  </Badge>
                )}
              </div>
              <CardDescription className="text-sm">
                {guide.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Features:</h4>
                <ul className="text-xs text-gray-600 space-y-1">
                  {guide.features.map((feature, index) => (
                    <li key={index} className="flex items-center">
                      <span className="w-1 h-1 bg-gray-400 rounded-full mr-2" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {showPreview && (
        <div className="mt-6 p-4 bg-gray-100 rounded-lg">
          <h4 className="text-sm font-medium mb-2">Preview</h4>
          <p className="text-xs text-gray-600">
            Preview functionality can be implemented to show sample guide states
          </p>
        </div>
      )}
    </div>
  )
}

export default LivenessGuideSettings
