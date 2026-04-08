"use client"

import { useState, useEffect } from "react"
import { CheckCircle, Eye, AlertTriangle, User } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * BlinkChallengeGuide - Modular component for displaying visual cues during blink detection
 * 
 * @param {Object} props
 * @param {boolean} props.isActive - Whether the challenge is active
 * @param {boolean} props.faceDetected - Whether a face is detected
 * @param {boolean} props.detectionActive - Whether detection is running
 * @param {Object} props.currentChallenge - Current challenge object
 * @param {Object} props.gestureData - Current gesture detection data
 * @param {boolean} props.gestureData.isActive - Whether a gesture is being tracked
 * @param {number} props.gestureData.detectionCount - Number of successful detections
 * @param {number} props.gestureData.requiredDetections - Required number of detections
 * @param {string} props.position - Position of the guide ('top' or 'bottom')
 */
const BlinkChallengeGuide = ({
  isActive,
  faceDetected,
  detectionActive,
  currentChallenge,
  gestureData,
  position = 'bottom'
}) => {
  const [guideState, setGuideState] = useState('hidden')
  const [message, setMessage] = useState('')
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [previousDetectionCount, setPreviousDetectionCount] = useState(0)

  // Main state management effect
  useEffect(() => {
    if (!isActive || !currentChallenge || currentChallenge.id !== 'blink') {
      setGuideState('hidden')
      setMessage('')
      return
    }

    if (!faceDetected) {
      setGuideState('warning')
      setMessage('Please position your face in the camera and stay natural')
      return
    }

    if (!detectionActive) {
      setGuideState('preparing')
      setMessage('Get ready to blink...')
      return
    }

    // Challenge is active and ready
    if (gestureData.detectionCount >= gestureData.requiredDetections) {
      setGuideState('completed')
      setMessage('Challenge completed!')
      return
    }

    if (gestureData.isActive) {
      setGuideState('detecting')
      setMessage('Hold...')
    } else {
      setGuideState('ready')
      setMessage('Blink now!')
    }
  }, [
    isActive,
    faceDetected,
    detectionActive,
    currentChallenge,
    gestureData.isActive,
    gestureData.detectionCount,
    gestureData.requiredDetections
  ])

  // Handle success animation when detection count increases
  useEffect(() => {
    if (gestureData.detectionCount > previousDetectionCount) {
      setShowSuccessMessage(true)
      setMessage('Blink detected! Stay natural.')
      
      // Hide success message after 1.5 seconds
      const timer = setTimeout(() => {
        setShowSuccessMessage(false)
      }, 1500)

      setPreviousDetectionCount(gestureData.detectionCount)
      return () => clearTimeout(timer)
    }
  }, [gestureData.detectionCount, previousDetectionCount])

  // Don't render if hidden
  if (guideState === 'hidden') {
    return null
  }

  const getStateStyles = () => {
    switch (guideState) {
      case 'warning':
        return 'bg-yellow-500/90 text-white border-yellow-600'
      case 'preparing':
        return 'bg-blue-500/90 text-white border-blue-600'
      case 'ready':
        return 'bg-green-500/90 text-white border-green-600 animate-pulse'
      case 'detecting':
        return 'bg-orange-500/90 text-white border-orange-600'
      case 'completed':
        return 'bg-emerald-500/90 text-white border-emerald-600'
      default:
        return 'bg-gray-500/90 text-white border-gray-600'
    }
  }

  const getPositionStyles = () => {
    if (position === 'top') {
      return 'top-4 left-1/2 transform -translate-x-1/2'
    }
    return 'bottom-4 left-1/2 transform -translate-x-1/2'
  }

  return (
    <div
      className={cn(
        'absolute z-10 px-6 py-3 rounded-lg border-2 font-semibold text-sm shadow-lg transition-all duration-300',
        getStateStyles(),
        getPositionStyles(),
        showSuccessMessage && 'scale-110',
        'backdrop-blur-sm'
      )}
    >
      <div className="flex items-center justify-center space-x-2">
        {guideState === 'preparing' && (
          <Eye className="w-4 h-4 text-white animate-bounce" />
        )}
        {guideState === 'ready' && (
          <Eye className="w-4 h-4 text-white animate-ping" />
        )}
        {guideState === 'detecting' && (
          <Eye className="w-4 h-4 text-white animate-spin" />
        )}
        {guideState === 'warning' && (
          <AlertTriangle className="w-4 h-4 text-white" />
        )}
        {showSuccessMessage && (
          <CheckCircle className="w-4 h-4 text-white" />
        )}
        <span>{message}</span>
      </div>
      
      {/* Progress indicator */}
      {currentChallenge && gestureData.requiredDetections > 1 && guideState !== 'warning' && (
        <div className="mt-2 text-xs text-center opacity-90">
          {gestureData.detectionCount} / {gestureData.requiredDetections} blinks
        </div>
      )}
    </div>
  )
}

export default BlinkChallengeGuide
