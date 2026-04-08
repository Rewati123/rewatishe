"use client"

import { useState, useEffect } from "react"
import { Eye, AlertCircle, Check } from "lucide-react"

export default function ChallengeInterface({
  currentChallenge,
  challengeProgress,
  challengeTimeLeft,
  completedChallenges,
  failedAttempts,
  faceDetected,
  error,
  onStartChallenge
}) {  const [progressPercentage, setProgressPercentage] = useState(0)
    // Auto-start first challenge when face is detected and no challenge is active
  useEffect(() => {
    // Only auto-start if:
    // 1. Face is detected
    // 2. No current challenge running
    // 3. Haven't completed ANY challenges yet (< 1) - CHANGED: only need 1 successful challenge
    // 4. No error present
    // 5. Haven't exceeded maximum attempts
    if (faceDetected && 
        !currentChallenge && 
        completedChallenges.length < 1 && 
        !error &&
        failedAttempts < 3) {
      
      console.log('Auto-starting next challenge...', {
        completed: completedChallenges.length,
        attempts: failedAttempts
      })
      
      const timer = setTimeout(() => {
        handleStartNewChallenge()
      }, 1000) // Give user a moment to position themselves
      
      return () => clearTimeout(timer)
    }
  }, [faceDetected, currentChallenge, completedChallenges.length, error, failedAttempts, onStartChallenge])
  // Update progress
  useEffect(() => {
    if (currentChallenge) {
      if (currentChallenge.type === 'sequence') {
        // challengeProgress is already a percentage (0-100) from LivenessDetection
        const percentage = Math.min(challengeProgress, 100)
        setProgressPercentage(percentage)

        // Progress calculation: challengeProgress is already a percentage from LivenessDetection
      } else if (currentChallenge.type === 'hold') {
        // For hold challenges, challengeProgress is already a percentage (0-100)
        setProgressPercentage(Math.min(challengeProgress, 100))
      }
    } else {
      // Reset progress when no challenge
      setProgressPercentage(0)
    }
  }, [challengeProgress, currentChallenge])
  // Only blink challenge available
  const challenges = [
    {
      id: 'blink',
      title: 'Blink Your Eyes',
      description: 'Blink slowly 3 times',
      icon: Eye,
      duration: 10000,
      requiredCount: 3,
      type: 'sequence'
    }
  ]

  const getRandomChallenge = () => {
    const availableChallenges = challenges.filter(c => !completedChallenges.includes(c.id))
    if (availableChallenges.length === 0) return null
    const randomIndex = Math.floor(Math.random() * availableChallenges.length)
    return availableChallenges[randomIndex]
  }

  const handleStartNewChallenge = () => {
    const nextChallenge = getRandomChallenge()
    if (nextChallenge) {
      console.log('Starting new challenge:', nextChallenge.id)
      onStartChallenge(nextChallenge)
    }
  }  
  if (!currentChallenge) {
    // Check if any challenge is completed - CHANGED: only need 1 successful challenge
    if (completedChallenges.length >= 1) {
      return (
        <div className="space-y-4">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-green-600 mb-2">
              ✅ Verification Successful!
            </h3>
            <p className="text-gray-600 mb-4">
              Your identity has been verified successfully
            </p>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm text-green-700">
                ✅ Liveness check passed
              </p>
              <p className="text-xs text-green-600 mt-1">
                Ready for next step...
              </p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div className="text-center py-4">          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Liveness Detection
          </h3>
          <p className="text-gray-600 mb-4">
            {faceDetected ? 'Starting challenge...' : 'Position your face in the camera view'}
          </p>
          
          {/* Progress indicator - CHANGED: show 1 challenge needed */}
          <div className="mb-4">
            <div className="flex justify-center items-center space-x-2 mb-2">
              <span className="text-sm text-gray-600">Progress:</span>
              <span className="text-sm font-medium text-blue-600">
                {completedChallenges.length}/1 challenge completed
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${completedChallenges.length * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Completed challenges list */}
          {completedChallenges.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-2">Completed:</p>
              <div className="flex flex-wrap justify-center gap-1">
                {completedChallenges.map(challengeId => {
                  const challenge = challenges.find(c => c.id === challengeId)
                  return (
                    <span 
                      key={challengeId}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800"
                    >
                      <Check className="w-3 h-3 mr-1" />
                      {challenge?.title || challengeId}
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          {/* Attempts counter */}
          {failedAttempts > 0 && (
            <div className="mb-4">
              <p className="text-xs text-amber-600">
                ⚠️ Attempts used: {failedAttempts}/3
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  const ChallengeIcon = currentChallenge.icon

  return (
    <div className="space-y-4">
      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}      {/* Challenge Header */}
      <div className="text-center space-y-4">
        <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${
          progressPercentage >= 100 ? 'bg-green-100' : 'bg-blue-100'
        }`}>
          {progressPercentage >= 100 ? (
            <Check className="w-8 h-8 text-green-600" />
          ) : (
            <ChallengeIcon className="w-8 h-8 text-blue-600" />
          )}
        </div>
        <div>
          <h3 className={`text-lg font-medium mb-1 ${
            progressPercentage >= 100 ? 'text-green-600' : 'text-gray-900'
          }`}>
            {progressPercentage >= 100 ? '✅ Challenge Completed!' : currentChallenge.title}
          </h3>
          <p className="text-gray-600 text-sm">
            {progressPercentage >= 100 
              ? `Great! You successfully completed the ${currentChallenge.title.toLowerCase()} challenge.`
              : currentChallenge.description
            }
          </p>
        </div>
      </div>      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Progress</span>
          <span>{challengeTimeLeft}s remaining</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-300 ${
              progressPercentage >= 100 ? 'bg-green-600' : 'bg-blue-600'
            }`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        {progressPercentage < 100 && (
          <div className="text-center text-sm text-gray-600">
            <span>
              {Math.round(progressPercentage)}% Complete
            </span>
          </div>
        )}
      </div>

      {/* Face Detection Status - Only show during active challenge */}
      {progressPercentage < 100 && (
        <div className={`flex items-center space-x-2 p-3 rounded-lg ${
          faceDetected
            ? 'bg-green-50 border border-green-200'
            : 'bg-yellow-50 border border-yellow-200'
        }`}>
          <div className={`w-3 h-3 rounded-full ${
            faceDetected ? 'bg-green-500' : 'bg-yellow-500'
          }`} />
          <span className={`text-sm font-medium ${
            faceDetected ? 'text-green-700' : 'text-yellow-700'
          }`}>
            {faceDetected ? 'Face Detected - Stay Natural' : 'Position Your Face - Move Closer and Look Natural'}
          </span>
        </div>
      )}

      {/* Challenge Progress Indicators - Only show during active challenge and not completed */}
      {currentChallenge.type === 'sequence' && progressPercentage < 100 && (
        <div className="space-y-2">
          <div className="text-center text-sm text-gray-600">
            Blinks: {Math.round((challengeProgress / 100) * currentChallenge.requiredCount)}/{currentChallenge.requiredCount}
          </div>
          <div className="flex items-center justify-center space-x-2">
            {Array.from({ length: currentChallenge.requiredCount }).map((_, index) => (
              <div
                key={index}
                className={`w-4 h-4 rounded-full ${
                  index < Math.round((challengeProgress / 100) * currentChallenge.requiredCount)
                    ? 'bg-blue-600'
                    : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Show completion indicators when challenge is 100% done */}
      {currentChallenge.type === 'sequence' && progressPercentage >= 100 && (
        <div className="space-y-2">
          <div className="text-center text-sm text-green-700 font-medium">
            ✅ All blinks completed: {currentChallenge.requiredCount}/{currentChallenge.requiredCount}
          </div>
          <div className="flex items-center justify-center space-x-2">
            {Array.from({ length: currentChallenge.requiredCount }).map((_, index) => (
              <div
                key={index}
                className="w-4 h-4 rounded-full bg-green-600"
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Challenges */}
      {completedChallenges.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">
            Completed ({completedChallenges.length}/3)
          </h4>
          <div className="flex flex-wrap gap-2">
            {completedChallenges.map(challengeId => {
              const challenge = challenges.find(c => c.id === challengeId)
              if (!challenge) return null
              const Icon = challenge.icon
              return (
                <div
                  key={challengeId}
                  className="flex items-center space-x-2 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs"
                >
                  <Icon className="w-3 h-3" />
                  <span>{challenge.title}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Failed Attempts Warning */}
      {failedAttempts > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-yellow-600" />
            <p className="text-yellow-700 text-sm">
              {failedAttempts} failed attempt{failedAttempts > 1 ? 's' : ''}
              {failedAttempts >= 2 ? ' - One more failure will require restart' : ''}
            </p>
          </div>
        </div>
      )}      {/* Next Challenge Button or Success State - CHANGED: No button needed after completion */}
      {completedChallenges.length < 1 && (
        <>
          {/* Show success state when challenge is completed (100% progress) */}
          {progressPercentage >= 100 ? (
            <div className="w-full bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-green-700 font-medium">Verification Complete!</span>
              </div>
              <p className="text-sm text-green-600">
                Processing your verification...
              </p>
            </div>
          ) : (
            /* Show challenge button when no challenge is running or challenge not completed */
            <button
              onClick={handleStartNewChallenge}
              disabled={!faceDetected}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {faceDetected ? 'Start Challenge' : 'Position Your Face'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
