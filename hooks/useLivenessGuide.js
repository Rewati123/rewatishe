"use client"

import { useState, useCallback } from "react"
import BlinkChallengeGuide from "@/components/gender-verification/BlinkChallengeGuide"
import AdvancedBlinkGuide from "@/components/gender-verification/AdvancedBlinkGuide"

/**
 * Hook for managing different types of liveness detection guides
 * 
 * @param {string} guideType - Type of guide to use ('basic', 'advanced')
 * @returns {Object} Guide component and utilities
 */
export const useLivenessGuide = (guideType = 'basic') => {
  const [currentGuideType, setCurrentGuideType] = useState(guideType)

  const getGuideComponent = useCallback(() => {
    switch (currentGuideType) {
      case 'advanced':
        return AdvancedBlinkGuide
      case 'basic':
      default:
        return BlinkChallengeGuide
    }
  }, [currentGuideType])

  const switchGuide = useCallback((newType) => {
    setCurrentGuideType(newType)
  }, [])

  return {
    GuideComponent: getGuideComponent(),
    currentGuideType,
    switchGuide,
    availableGuides: ['basic', 'advanced']
  }
}
