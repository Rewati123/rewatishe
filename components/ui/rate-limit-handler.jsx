"use client"

import { useState, useEffect, useCallback } from "react"
import { AlertCircle, Clock, RefreshCw, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

const RATE_LIMIT_RETRY_DELAY = 60000 // 1 minute default
const MAX_RETRIES = 3

export default function RateLimitHandler({ 
  error, 
  onRetry, 
  retryDelay = RATE_LIMIT_RETRY_DELAY,
  showProgress = true,
  title = "Rate limit exceeded",
  message = "Too many requests. Please try again later."
}) {
  const [countdown, setCountdown] = useState(Math.floor(retryDelay / 1000))
  const [retryCount, setRetryCount] = useState(0)
  const [isRetrying, setIsRetrying] = useState(false)
  const [canRetry, setCanRetry] = useState(false)

  useEffect(() => {
    if (!error || error.code !== "RATE_LIMIT_EXCEEDED") return

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setCanRetry(true)
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [error, retryDelay])

  const handleRetry = useCallback(async () => {
    if (retryCount >= MAX_RETRIES) return

    setIsRetrying(true)
    setRetryCount(prev => prev + 1)
    
    try {
      await onRetry?.()
    } catch (err) {
      console.error('Retry failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack
      })
    } finally {
      setIsRetrying(false)
      if (retryCount + 1 < MAX_RETRIES) {
        setCanRetry(false)
        setCountdown(Math.floor(retryDelay / 1000))
      }
    }
  }, [onRetry, retryCount, retryDelay])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const progressPercentage = showProgress 
    ? ((Math.floor(retryDelay / 1000) - countdown) / Math.floor(retryDelay / 1000)) * 100 
    : 0

  if (!error || error.code !== "RATE_LIMIT_EXCEEDED") return null

  return (
    <Card className="border-orange-200 bg-orange-50/50">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <Zap className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-orange-900">{title}</h3>
              <Badge variant="outline" className="border-orange-300 text-orange-700">
                {retryCount}/{MAX_RETRIES} attempts
              </Badge>
            </div>
            
            <p className="text-orange-800 mb-4">{message}</p>

            {countdown > 0 && (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-sm text-orange-700">
                  <Clock className="w-4 h-4" />
                  <span>Next retry available in: <strong>{formatTime(countdown)}</strong></span>
                </div>
                
                {showProgress && (
                  <div className="space-y-1">
                    <Progress value={progressPercentage} className="h-2" />
                    <p className="text-xs text-orange-600">
                      {Math.round(progressPercentage)}% complete
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex items-center space-x-3">
              <Button
                onClick={handleRetry}
                disabled={!canRetry || isRetrying || retryCount >= MAX_RETRIES}
                variant="outline"
                size="sm"
                className="border-orange-300 text-orange-700 hover:bg-orange-100"
              >
                {isRetrying ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Retrying...
                  </>
                ) : canRetry ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry Now
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 mr-2" />
                    Please Wait
                  </>
                )}
              </Button>

              {retryCount >= MAX_RETRIES && (
                <div className="flex items-center space-x-2 text-sm text-red-600">
                  <AlertCircle className="w-4 h-4" />
                  <span>Maximum retries reached. Please try again later.</span>
                </div>
              )}
            </div>

            {/* Professional Tips */}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-start space-x-2">
                <div className="w-4 h-4 bg-blue-600 rounded-full mt-0.5 flex-shrink-0"></div>
                <div>
                  <p className="text-sm font-medium text-blue-900">Pro Tip</p>
                  <p className="text-xs text-blue-700 mt-1">
                    To avoid rate limits, try spacing out your requests or consider upgrading your plan for higher limits.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Hook for handling rate limits in components
export function useRateLimitHandler() {
  const [rateLimitError, setRateLimitError] = useState(null)
  const [isRateLimited, setIsRateLimited] = useState(false)

  const handleApiError = useCallback((error) => {
    if (error?.code === "RATE_LIMIT_EXCEEDED") {
      setRateLimitError(error)
      setIsRateLimited(true)
    }
  }, [])

  const clearRateLimit = useCallback(() => {
    setRateLimitError(null)
    setIsRateLimited(false)
  }, [])

  const retryRequest = useCallback(async (requestFn) => {
    try {
      setIsRateLimited(false)
      const result = await requestFn()
      clearRateLimit()
      return result
    } catch (error) {
      handleApiError(error)
      throw error
    }
  }, [handleApiError, clearRateLimit])

  return {
    rateLimitError,
    isRateLimited,
    handleApiError,
    clearRateLimit,
    retryRequest
  }
}
