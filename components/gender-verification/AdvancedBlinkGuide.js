"use client"

import { useState, useEffect } from "react"
import { Eye, EyeOff, CheckCircle, AlertTriangle, User } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * AnimatedBlinkIndicator - Visual indicator with eye animation for blink challenges
 * 
 * @param {Object} props
 * @param {string} props.state - Current state: 'idle', 'ready', 'blinking', 'success'
 * @param {number} props.progress - Progress percentage (0-100)
 * @param {boolean} props.visible - Whether to show the indicator
 */
const AnimatedBlinkIndicator = ({ state, progress, visible }) => {
  if (!visible) return null

  const getEyeState = () => {
    switch (state) {
      case 'ready':
        return 'open'
      case 'blinking':
        return 'closed'
      case 'success':
        return 'wink'
      default:
        return 'open'
    }
  }

  const eyeState = getEyeState()

  return (
    <div className="flex flex-col items-center space-y-2">
      {/* Eye Animation */}
      <div className="flex space-x-4">
        {/* Left Eye */}
        <div
          className={cn(
            'w-8 h-8 rounded-full border-4 border-white transition-all duration-200',
            eyeState === 'closed' && 'h-2 border-t-4 border-b-0',
            eyeState === 'wink' && 'h-2 border-t-4 border-b-0',
            state === 'ready' && 'animate-pulse bg-white/20'
          )}
        />
        {/* Right Eye */}
        <div
          className={cn(
            'w-8 h-8 rounded-full border-4 border-white transition-all duration-200',
            eyeState === 'closed' && 'h-2 border-t-4 border-b-0',
            eyeState === 'wink' ? 'bg-white/20' : '',
            state === 'ready' && 'animate-pulse bg-white/20'
          )}
        />
      </div>
      
      {/* Progress Bar */}
      {progress > 0 && (
        <div className="w-16 h-1 bg-white/30 rounded-full overflow-hidden">
          <div
            className="h-full bg-white transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  )
}

/**
 * AdvancedBlinkGuide - Enhanced modular component with animations for blink detection
 */
const AdvancedBlinkGuide = ({
  isActive,
  faceDetected,
  detectionActive,
  currentChallenge,
  gestureData,
  position = 'bottom'
}) => {
  const [guideState, setGuideState] = useState('hidden')
  const [message, setMessage] = useState('')
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false)
  const [previousDetectionCount, setPreviousDetectionCount] = useState(0)
  const [fadeIn, setFadeIn] = useState(false)

  // Main state management effect
  useEffect(() => {
    if (!isActive || !currentChallenge || currentChallenge.id !== 'blink') {
      setGuideState('hidden')
      setFadeIn(false)
      return
    }

    setFadeIn(true)

    if (!faceDetected) {
      setGuideState('warning')
      setMessage('Position your face naturally in the camera view')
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
      setMessage('Perfect! Challenge completed!')
      return
    }

    if (gestureData.isActive) {
      setGuideState('detecting')
      setMessage('Hold steady...')
    } else {
      setGuideState('ready')
      setMessage('Blink your eyes now!')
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

  // Handle success animation
  useEffect(() => {
    if (gestureData.detectionCount > previousDetectionCount) {
      setShowSuccessAnimation(true)
      
      const timer = setTimeout(() => {
        setShowSuccessAnimation(false)
      }, 2000)

      setPreviousDetectionCount(gestureData.detectionCount)
      return () => clearTimeout(timer)
    }
  }, [gestureData.detectionCount, previousDetectionCount])

  // Don't render if hidden
  if (guideState === 'hidden') {
    return null
  }

  const getStateStyles = () => {
    const baseStyles = 'backdrop-blur-md shadow-2xl'
    
    switch (guideState) {
      case 'warning':
        return `${baseStyles} bg-amber-500/95 text-white border border-amber-400`
      case 'preparing':
        return `${baseStyles} bg-blue-500/95 text-white border border-blue-400`
      case 'ready':
        return `${baseStyles} bg-emerald-500/95 text-white border border-emerald-400`
      case 'detecting':
        return `${baseStyles} bg-orange-500/95 text-white border border-orange-400`
      case 'completed':
        return `${baseStyles} bg-green-500/95 text-white border border-green-400`
      default:
        return `${baseStyles} bg-gray-500/95 text-white border border-gray-400`
    }
  }

  const getPositionStyles = () => {
    if (position === 'top') {
      return 'top-6 left-1/2 transform -translate-x-1/2'
    }
    return 'bottom-6 left-1/2 transform -translate-x-1/2'
  }

  const getAnimationState = () => {
    if (showSuccessAnimation) return 'success'
    if (gestureData.isActive) return 'blinking'
    if (guideState === 'ready') return 'ready'
    return 'idle'
  }

  const progress = gestureData.requiredDetections > 0 
    ? (gestureData.detectionCount / gestureData.requiredDetections) * 100 
    : 0

  return (
    <div
      className={cn(
        'absolute z-20 px-8 py-4 rounded-2xl font-bold text-lg transition-all duration-500 ease-out',
        getStateStyles(),
        getPositionStyles(),
        fadeIn ? 'opacity-100 scale-100' : 'opacity-0 scale-95',
        showSuccessAnimation && 'scale-110 animate-bounce',
        guideState === 'ready' && 'animate-pulse'
      )}
    >
      <div className="flex flex-col items-center space-y-3">
        {/* Eye Animation - only show for blink challenges */}
        {currentChallenge?.id === 'blink' && guideState !== 'warning' && (
          <AnimatedBlinkIndicator
            state={getAnimationState()}
            progress={progress}
            visible={true}
          />
        )}
        
        {/* Message */}
        <div className="text-center">
          <div className="font-bold text-lg">
            {showSuccessAnimation && <CheckCircle className="w-4 h-4 mr-1 inline" />}
            {showSuccessAnimation ? 'Perfect!' : message}
          </div>
          
          {/* Progress text */}
          {currentChallenge && gestureData.requiredDetections > 1 && 
           guideState !== 'warning' && guideState !== 'completed' && (
            <div className="text-sm opacity-90 mt-1">
              {gestureData.detectionCount} of {gestureData.requiredDetections} blinks
            </div>
          )}
        </div>

        {/* Status indicator dots */}
        {currentChallenge && gestureData.requiredDetections > 1 && guideState !== 'warning' && (
          <div className="flex space-x-2">
            {Array.from({ length: gestureData.requiredDetections }).map((_, index) => (
              <div
                key={index}
                className={cn(
                  'w-3 h-3 rounded-full transition-all duration-300',
                  index < gestureData.detectionCount
                    ? 'bg-white scale-110'
                    : 'bg-white/30 scale-100'
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdvancedBlinkGuide
