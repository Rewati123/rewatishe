/**
 * Listing Publish Store
 * 
 * Zustand store for managing the listing publication workflow state
 * Works with listing-publish-orchestrator.js to provide reactive state management
 * for the complex multi-table publishing process
 */

import { create } from 'zustand'
import { listingPublishOrchestrator } from '@/lib/services/shared/listing-publish-orchestrator'

export const useListingPublishStore = create((set, get) => ({
  // Publication State
  isPublishing: false,  publishProgress: {
    currentStep: null,
    completedSteps: [],
    failedSteps: [],
    totalSteps: 9,
    progressPercentage: 0
  },
  
  // Publication Results
  publishResult: null,
  publishError: null,
  
  // Step-by-step tracking
  stepResults: {},
    // Configuration
  publishConfig: {
    publishImmediately: true,
    rollbackOnFailure: true
  },

  // Actions

  /**
   * Start the listing publication process
   * @param {Object} listingData - Complete listing data
   * @param {Object} options - Publishing options
   */
  publishListing: async (listingData, options = {}) => {
    const state = get()    // Reset state
    set({
      isPublishing: true,
      publishProgress: {
        currentStep: null,
        completedSteps: [],
        failedSteps: [],
        totalSteps: 8,
        progressPercentage: 0
      },
      publishResult: null,
      publishError: null,
      stepResults: {}
    })

    try {
      // Merge configuration
      const publishOptions = {
        ...state.publishConfig,
        ...options,
        
        // Progress callbacks
        onStepProgress: (step, description) => {
          set(state => ({
            publishProgress: {
              ...state.publishProgress,
              currentStep: step,
              description
            }
          }))
        },
        
        onStepComplete: (step, result) => {
          set(state => {
            const completedSteps = [...state.publishProgress.completedSteps, step]
            const progressPercentage = Math.round((completedSteps.length / state.publishProgress.totalSteps) * 100)
            
            return {
              publishProgress: {
                ...state.publishProgress,
                completedSteps,
                progressPercentage,
                currentStep: null
              },
              stepResults: {
                ...state.stepResults,
                [step]: result
              }
            }
          })
        },
        
        onError: (step, error) => {
          set(state => ({
            publishProgress: {
              ...state.publishProgress,
              failedSteps: [...state.publishProgress.failedSteps, step],
              currentStep: null
            },
            publishError: {
              step,
              error: typeof error === 'string' ? error : error.message,
              timestamp: new Date().toISOString()
            }
          }))
        }
      }

      // Execute publication
      const result = await listingPublishOrchestrator.publishListing(listingData, publishOptions)
      
      set({
        isPublishing: false,
        publishResult: result,
        publishProgress: state => ({
          ...state.publishProgress,
          progressPercentage: result.success ? 100 : state.publishProgress.progressPercentage,
          currentStep: null
        })
      })

      return result

    } catch (error) {
      set({
        isPublishing: false,
        publishError: {
          step: 'unknown',
          error: error.message,
          timestamp: new Date().toISOString()
        }
      })
      
      throw error
    }
  },

  /**
   * Check publishing progress for a specific listing
   * @param {String} listingId - Listing ID to check
   */
  checkPublishingProgress: async (listingId) => {
    try {
      const progress = await listingPublishOrchestrator.getPublishingProgress(listingId)
      
      set(state => ({
        stepResults: {
          ...state.stepResults,
          progress_check: progress
        }
      }))

      return progress

    } catch (error) {
      console.error('Error checking publishing progress:', error)
      return {
        success: false,
        error: error.message
      }
    }
  },

  /**
   * Update publish configuration
   * @param {Object} config - Configuration updates
   */
  updatePublishConfig: (config) => {
    set(state => ({
      publishConfig: {
        ...state.publishConfig,
        ...config
      }
    }))
  },
  /**
   * Reset publication state
   */
  resetPublishState: () => {
    set({
      isPublishing: false,
      publishProgress: {
        currentStep: null,
        completedSteps: [],
        failedSteps: [],
        totalSteps: 9,
        progressPercentage: 0
      },
      publishResult: null,
      publishError: null,
      stepResults: {}
    })
  },

  /**
   * Get current publication status
   */
  getPublicationStatus: () => {
    const state = get()
    
    return {
      isActive: state.isPublishing,
      progress: state.publishProgress,
      hasError: !!state.publishError,
      isComplete: state.publishResult?.success || false,
      canRetry: !state.isPublishing && !!state.publishError
    }
  },

  /**
   * Retry failed publication steps
   * @param {Object} listingData - Listing data
   * @param {Array} stepsToRetry - Specific steps to retry (optional)
   */
  retryPublication: async (listingData, stepsToRetry = []) => {
    const state = get()
    
    if (state.isPublishing) {
      throw new Error('Publication already in progress')
    }

    // If specific steps to retry are provided, modify the listing data accordingly
    if (stepsToRetry.length > 0) {
      // Implementation would depend on your specific retry logic
      console.log('Retrying specific steps:', stepsToRetry)
    }

    // Reset error state and retry
    set({
      publishError: null
    })

    return get().publishListing(listingData)
  },

  // Selectors for components
  /**
   * Get progress information for UI components
   */  getProgressInfo: () => {
    const state = get()
    const { publishProgress, isPublishing, publishError, publishResult } = state

    return {
      isPublishing: isPublishing || false,
      currentStep: publishProgress?.currentStep || null,
      description: publishProgress?.description || '',
      progressPercentage: publishProgress?.progressPercentage || 0,
      completedSteps: Array.isArray(publishProgress?.completedSteps) ? publishProgress.completedSteps : [],
      totalSteps: publishProgress?.totalSteps || 10,
      hasError: !!publishError,
      isComplete: !!publishResult?.success,
      errorMessage: publishError?.error || null,
      result: publishResult,
      failedSteps: Array.isArray(publishProgress?.failedSteps) ? publishProgress.failedSteps : []
    }
  },

  /**
   * Get detailed step results for debugging
   */
  getStepResults: () => {
    return get().stepResults
  },

  /**
   * Get publication summary
   */
  getPublicationSummary: () => {
    const state = get()
    const { publishResult, stepResults } = state

    if (!publishResult) {
      return null
    }

    return {
      success: publishResult.success,
      listingId: publishResult.listing_id,
      stepsCompleted: publishResult.steps_completed?.length || 0,
      stepsFailed: publishResult.steps_failed?.length || 0,
      rollbackPerformed: publishResult.rollback_performed,
      summary: {
        images: stepResults.images?.images_processed || 0,
        variations: stepResults.variations?.variations_created || 0,
        attributes: stepResults.attributes?.attributes_created || 0,
        materials: stepResults.materials?.materials_created || 0,
        tags: stepResults.tags?.tags_created || 0,
        sections: stepResults.shop_sections?.sections_added || 0
      }
    }
  }
}))

// Utility functions for components

/**
 * Hook for getting publication progress
 */
export const usePublicationProgress = () => {
  const getProgressInfo = useListingPublishStore(state => state.getProgressInfo)
  return getProgressInfo()
}

/**
 * Hook for getting publication actions
 */
export const usePublicationActions = () => {
  const store = useListingPublishStore()
  
  return {
    publishListing: store.publishListing,
    retryPublication: store.retryPublication,
    resetPublishState: store.resetPublishState,
    updatePublishConfig: store.updatePublishConfig,
    checkPublishingProgress: store.checkPublishingProgress
  }
}

/**
 * Hook for getting publication summary
 */
export const usePublicationSummary = () => {
  const getPublicationSummary = useListingPublishStore(state => state.getPublicationSummary)
  return getPublicationSummary()
}
