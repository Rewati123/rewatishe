/**
 * Listing Publish Manager Component
 * 
 * Comprehensive component that handles the listing publishing workflow
 * Provides real-time progress tracking and detailed feedback to users
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useListingPublishStore, usePublicationProgress, usePublicationActions, usePublicationSummary } from '@/stores/listingPublishStore'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { CheckCircle2, XCircle, AlertCircle, Loader2, RefreshCw, ExternalLink } from 'lucide-react'

const STEP_LABELS = {
  validation: 'Validating Data',
  main_listing: 'Creating Listing',
  images: 'Uploading Images',
  variations: 'Adding Variations',
  attributes: 'Setting Attributes',
  materials: 'Adding Materials',
  tags: 'Processing Tags',
  shop_sections: 'Organizing Sections',
  indexing: 'Updating Search'
}

const STEP_DESCRIPTIONS = {
  validation: 'Checking required fields and permissions',
  main_listing: 'Creating the main listing record',
  images: 'Processing and uploading product images',
  variations: 'Creating size, color, and other variations',
  attributes: 'Adding product specifications and details',
  materials: 'Recording material composition information',
  tags: 'Processing and cleaning product tags',
  shop_sections: 'Adding to relevant shop sections',
  indexing: 'Updating search indexes for discoverability'
}

export default function ListingPublishManager({ 
  listingData, 
  onPublishComplete, 
  onPublishError,
  className = '' 
}) {
  const router = useRouter()
  const [showDetails, setShowDetails] = useState(false)
  const [redirectCountdown, setRedirectCountdown] = useState(null)
  
  // Store hooks
  const progress = usePublicationProgress()
  const actions = usePublicationActions()
  const summary = usePublicationSummary()
  
  // Local state for UI
  const [hasStarted, setHasStarted] = useState(false)

  // Handle redirect countdown
  useEffect(() => {
    if (progress.isComplete && !progress.hasError && redirectCountdown === null) {
      // Start countdown from 5 seconds
      setRedirectCountdown(5)
    }
  }, [progress.isComplete, progress.hasError, redirectCountdown])

  // Countdown timer effect
  useEffect(() => {
    if (redirectCountdown !== null && redirectCountdown > 0) {
      const timer = setTimeout(() => {
        setRedirectCountdown(redirectCountdown - 1)
      }, 1000)
      
      return () => clearTimeout(timer)
    } else if (redirectCountdown === 0) {
      // Redirect to vendor dashboard
      router.push('/vendor/dashboard')
    }
  }, [redirectCountdown, router])

  // Handle publish button click
  const handlePublish = async () => {
    setHasStarted(true)
    
    try {      const result = await actions.publishListing(listingData, {
        publishImmediately: true,
        rollbackOnFailure: true
      })
      
      if (result.success) {
        onPublishComplete?.(result)
      } else {
        onPublishError?.(result.error_details)
      }
      
    } catch (error) {
      onPublishError?.(error)
    }
  }

  // Handle retry
  const handleRetry = async () => {
    try {
      await actions.retryPublication(listingData)
    } catch (error) {
      onPublishError?.(error)
    }
  }

  // Reset state when component unmounts or listing changes
  useEffect(() => {
    return () => {
      if (hasStarted && (progress.isComplete || progress.hasError)) {
        // Optional: Auto-reset after a delay
        setTimeout(() => {
          actions.resetPublishState()
        }, 30000) // Reset after 30 seconds
      }
    }
  }, [hasStarted, progress.isComplete, progress.hasError])

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Publish Button or Progress */}
      {!hasStarted ? (
        <Card>
          <CardHeader>
            <CardTitle>Ready to Publish</CardTitle>
            <CardDescription>
              Your listing is ready to be published. This will make it visible to customers on your shop.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handlePublish}
              size="lg"
              className="w-full"
              disabled={!listingData}
            >
              Publish Listing
            </Button>
          </CardContent>
        </Card>
      ) : (
        <PublishProgressCard 
          progress={progress}
          onShowDetails={() => setShowDetails(!showDetails)}
          onRetry={handleRetry}
        />
      )}

      {/* Detailed Progress Steps */}
      {hasStarted && showDetails && (
        <PublishDetailsCard progress={progress} />
      )}      {/* Publication Summary */}
      {summary && (
        <PublishSummaryCard 
          summary={summary} 
          redirectCountdown={redirectCountdown}
          onCancelRedirect={() => setRedirectCountdown(null)}
        />
      )}
    </div>
  )
}

/**
 * Progress Card Component
 */
function PublishProgressCard({ progress, onShowDetails, onRetry }) {
  const getStatusIcon = () => {
    if (progress.isPublishing) {
      return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
    } else if (progress.isComplete) {
      return <CheckCircle2 className="h-5 w-5 text-green-500" />
    } else if (progress.hasError) {
      return <XCircle className="h-5 w-5 text-red-500" />
    }
    return <AlertCircle className="h-5 w-5 text-yellow-500" />
  }

  const getStatusText = () => {
    if (progress.isPublishing) {
      return `Publishing... ${progress.currentStep ? STEP_LABELS[progress.currentStep] : ''}`
    } else if (progress.isComplete) {
      return 'Published Successfully!'
    } else if (progress.hasError) {
      return 'Publication Failed'
    }
    return 'Ready to Publish'
  }

  const getStatusColor = () => {
    if (progress.isPublishing) return 'border-blue-200 bg-blue-50'
    if (progress.isComplete) return 'border-green-200 bg-green-50'
    if (progress.hasError) return 'border-red-200 bg-red-50'
    return 'border-gray-200'
  }

  return (
    <Card className={getStatusColor()}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div>
              <CardTitle className="text-lg">{getStatusText()}</CardTitle>
              {progress.description && (
                <CardDescription>{progress.description}</CardDescription>
              )}
            </div>
          </div>          <Badge variant={progress.isComplete ? 'default' : progress.hasError ? 'destructive' : 'secondary'}>
            {progress.completedSteps.length}/{progress.totalSteps} steps
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span>{progress.progressPercentage}%</span>
          </div>
          <Progress 
            value={progress.progressPercentage} 
            className="h-2"
          />
        </div>

        {/* Error Message */}
        {progress.hasError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Publication Error</AlertTitle>
            <AlertDescription>
              {progress.errorMessage}
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={onShowDetails}
          >
            {progress.isPublishing ? 'View Progress' : 'View Details'}
          </Button>
          
          {progress.hasError && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={onRetry}
              className="text-blue-600"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Retry
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Detailed Progress Steps Component
 */
function PublishDetailsCard({ progress }) {
  const stepResults = useListingPublishStore(state => state.getStepResults())
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Publication Steps</CardTitle>
        <CardDescription>
          Detailed progress of each publication step
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Object.keys(STEP_LABELS).map((stepKey, index) => {
            const isCompleted = progress.completedSteps.includes(stepKey)
            const isFailed = progress.failedSteps?.includes(stepKey)
            const isCurrent = progress.currentStep === stepKey
            const stepResult = stepResults[stepKey]
            
            return (
              <PublishStepItem
                key={stepKey}
                step={stepKey}
                label={STEP_LABELS[stepKey]}
                description={STEP_DESCRIPTIONS[stepKey]}
                isCompleted={isCompleted}
                isFailed={isFailed}
                isCurrent={isCurrent}
                result={stepResult}
                stepNumber={index + 1}
              />
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Individual Step Item Component
 */
function PublishStepItem({ 
  step, 
  label, 
  description, 
  isCompleted, 
  isFailed, 
  isCurrent, 
  result,
  stepNumber 
}) {
  const getStepIcon = () => {
    if (isCurrent) {
      return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
    } else if (isCompleted) {
      return <CheckCircle2 className="h-4 w-4 text-green-500" />
    } else if (isFailed) {
      return <XCircle className="h-4 w-4 text-red-500" />
    }
    return (
      <div className="h-4 w-4 rounded-full border-2 border-gray-300 text-xs flex items-center justify-center">
        {stepNumber}
      </div>
    )
  }

  const getStepStatus = () => {
    if (isCurrent) return 'In Progress...'
    if (isCompleted) return 'Completed'
    if (isFailed) return 'Failed'
    return 'Pending'
  }

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${
      isCurrent ? 'border-blue-200 bg-blue-50' :
      isCompleted ? 'border-green-200 bg-green-50' :
      isFailed ? 'border-red-200 bg-red-50' :
      'border-gray-200'
    }`}>
      {getStepIcon()}
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-sm">{label}</h4>
          <Badge 
            variant={
              isCompleted ? 'default' : 
              isFailed ? 'destructive' : 
              isCurrent ? 'secondary' : 
              'outline'
            }
            className="text-xs"
          >
            {getStepStatus()}
          </Badge>
        </div>
        
        <p className="text-sm text-gray-600 mt-1">{description}</p>
        
        {/* Step Result Details */}
        {result && (
          <div className="mt-2 text-xs">
            {result.message && (
              <p className="text-gray-700">{result.message}</p>
            )}
            
            {/* Show specific metrics based on step */}
            {step === 'images' && result.images_processed && (
              <p className="text-green-600">✓ {result.images_processed} images uploaded</p>
            )}
            
            {step === 'variations' && result.variations_created && (
              <p className="text-green-600">✓ {result.variations_created} variations created</p>
            )}
            
            {step === 'attributes' && result.attributes_created && (
              <p className="text-green-600">✓ {result.attributes_created} attributes added</p>
            )}
            
            {step === 'materials' && result.materials_created && (
              <p className="text-green-600">✓ {result.materials_created} materials listed</p>
            )}
            
            {step === 'tags' && result.tags_created && (
              <p className="text-green-600">✓ {result.tags_created} tags processed</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Publication Summary Component
 */
function PublishSummaryCard({ summary, redirectCountdown, onCancelRedirect }) {
  if (!summary.success) return null

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-500" />
          <CardTitle className="text-green-800">Publication Complete</CardTitle>
        </div>
        <CardDescription className="text-green-700">
          Your listing has been successfully published and is now live.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Listing ID:</span>
            <p className="font-mono text-xs mt-1">{summary.listingId}</p>
          </div>
          
          <div>
            <span className="text-gray-600">Steps Completed:</span>
            <p className="font-semibold">{summary.stepsCompleted}</p>
          </div>
          
          {summary.summary.images > 0 && (
            <div>
              <span className="text-gray-600">Images:</span>
              <p className="font-semibold">{summary.summary.images}</p>
            </div>
          )}
          
          {summary.summary.variations > 0 && (
            <div>
              <span className="text-gray-600">Variations:</span>
              <p className="font-semibold">{summary.summary.variations}</p>
            </div>
          )}
          
          {summary.summary.attributes > 0 && (
            <div>
              <span className="text-gray-600">Attributes:</span>
              <p className="font-semibold">{summary.summary.attributes}</p>
            </div>
          )}
          
          {summary.summary.tags > 0 && (
            <div>
              <span className="text-gray-600">Tags:</span>
              <p className="font-semibold">{summary.summary.tags}</p>
            </div>
          )}
        </div>

        {/* Redirect Countdown */}
        {redirectCountdown !== null && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800 font-medium">
                  Redirecting to Vendor Dashboard in {redirectCountdown} seconds...
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={onCancelRedirect}
                className="text-blue-600 border-blue-300 hover:bg-blue-100"
              >
                Cancel
              </Button>
            </div>
            <div className="mt-2">
              <Progress 
                value={(5 - redirectCountdown) * 20} 
                className="h-2"
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
