/**
 * Fulfillment Store
 * Zustand store for order fulfillment management
 */

import { create } from 'zustand'
import { fulfillmentService } from '@/lib/services/shared/orders/fulfillment-service.js'

const useFulfillmentStore = create((set, get) => ({
  // State
  isCreatingFulfillment: false,
  isLoadingFulfillments: false,
  isUpdatingFulfillment: false,
  isCreatingEvent: false,
  isLoadingEvents: false,
  error: null,

  // Fulfillment data
  fulfillments: [],
  currentFulfillment: null,
  fulfillmentEvents: [],

  // Pagination
  fulfillmentsPagination: {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
  },

  // Filters
  fulfillmentFilters: {
    status: null,
    priority_level: null,
    carrier_code: null,
    fulfillment_center_id: null,
    date_range: null
  },

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  setFulfillmentFilters: (filters) => {
    set({ 
      fulfillmentFilters: { 
        ...get().fulfillmentFilters, 
        ...filters 
      } 
    })
  },

  setCurrentFulfillment: (fulfillment) => {
    set({ currentFulfillment: fulfillment })
  },

  // Create fulfillment
  createFulfillment: async (fulfillmentData) => {
    set({ isCreatingFulfillment: true, error: null })

    try {
      const result = await fulfillmentService.createFulfillment(fulfillmentData)

      if (result.success) {
        const { fulfillments } = get()
        set({ 
          fulfillments: [result.data, ...fulfillments],
          isCreatingFulfillment: false 
        })
      } else {
        set({ 
          error: result.error,
          isCreatingFulfillment: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.createFulfillment - Error:', error)
      set({ 
        error: 'Failed to create fulfillment',
        isCreatingFulfillment: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch fulfillments
  fetchFulfillments: async (options = {}) => {
    const { fulfillmentFilters, fulfillmentsPagination } = get()
    const queryOptions = { 
      ...fulfillmentFilters, 
      ...fulfillmentsPagination,
      ...options 
    }

    set({ isLoadingFulfillments: true, error: null })

    try {
      const result = await fulfillmentService.getFulfillments(queryOptions)

      if (result.success) {
        set({ 
          fulfillments: result.data.fulfillments,
          fulfillmentsPagination: result.data.pagination,
          isLoadingFulfillments: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingFulfillments: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.fetchFulfillments - Error:', error)
      set({ 
        error: 'Failed to fetch fulfillments',
        isLoadingFulfillments: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch fulfillment by ID
  fetchFulfillmentById: async (fulfillmentId) => {
    set({ isLoadingFulfillments: true, error: null })

    try {
      const result = await fulfillmentService.getFulfillmentById(fulfillmentId)

      if (result.success) {
        set({ 
          currentFulfillment: result.data,
          isLoadingFulfillments: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingFulfillments: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.fetchFulfillmentById - Error:', error)
      set({ 
        error: 'Failed to fetch fulfillment',
        isLoadingFulfillments: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Update fulfillment status
  updateFulfillmentStatus: async (fulfillmentId, status, metadata = {}) => {
    set({ isUpdatingFulfillment: true, error: null })

    try {
      const result = await fulfillmentService.updateFulfillmentStatus(fulfillmentId, status, metadata)

      if (result.success) {
        const { fulfillments, currentFulfillment } = get()
        
        // Update in list
        const updatedFulfillments = fulfillments.map(fulfillment =>
          fulfillment.id === fulfillmentId 
            ? { ...fulfillment, fulfillment_status: status, ...result.data }
            : fulfillment
        )

        // Update current if viewing details
        const updatedCurrent = currentFulfillment?.id === fulfillmentId
          ? { ...currentFulfillment, fulfillment_status: status, ...result.data }
          : currentFulfillment

        set({ 
          fulfillments: updatedFulfillments,
          currentFulfillment: updatedCurrent,
          isUpdatingFulfillment: false 
        })
      } else {
        set({ 
          error: result.error,
          isUpdatingFulfillment: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.updateFulfillmentStatus - Error:', error)
      set({ 
        error: 'Failed to update fulfillment status',
        isUpdatingFulfillment: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Update fulfillment details
  updateFulfillment: async (fulfillmentId, updateData) => {
    set({ isUpdatingFulfillment: true, error: null })

    try {
      const result = await fulfillmentService.updateFulfillment(fulfillmentId, updateData)

      if (result.success) {
        const { fulfillments, currentFulfillment } = get()
        
        // Update in list
        const updatedFulfillments = fulfillments.map(fulfillment =>
          fulfillment.id === fulfillmentId 
            ? { ...fulfillment, ...result.data }
            : fulfillment
        )

        // Update current if viewing details
        const updatedCurrent = currentFulfillment?.id === fulfillmentId
          ? { ...currentFulfillment, ...result.data }
          : currentFulfillment

        set({ 
          fulfillments: updatedFulfillments,
          currentFulfillment: updatedCurrent,
          isUpdatingFulfillment: false 
        })
      } else {
        set({ 
          error: result.error,
          isUpdatingFulfillment: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.updateFulfillment - Error:', error)
      set({ 
        error: 'Failed to update fulfillment',
        isUpdatingFulfillment: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Create fulfillment event
  createFulfillmentEvent: async (fulfillmentId, eventData) => {
    set({ isCreatingEvent: true, error: null })

    try {
      const result = await fulfillmentService.createFulfillmentEvent(fulfillmentId, eventData)

      if (result.success) {
        const { fulfillmentEvents } = get()
        set({ 
          fulfillmentEvents: [result.data, ...fulfillmentEvents],
          isCreatingEvent: false 
        })
      } else {
        set({ 
          error: result.error,
          isCreatingEvent: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.createFulfillmentEvent - Error:', error)
      set({ 
        error: 'Failed to create fulfillment event',
        isCreatingEvent: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch fulfillment events
  fetchFulfillmentEvents: async (fulfillmentId) => {
    set({ isLoadingEvents: true, error: null })

    try {
      const result = await fulfillmentService.getFulfillmentEvents(fulfillmentId)

      if (result.success) {
        set({ 
          fulfillmentEvents: result.data,
          isLoadingEvents: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingEvents: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ FulfillmentStore.fetchFulfillmentEvents - Error:', error)
      set({ 
        error: 'Failed to fetch fulfillment events',
        isLoadingEvents: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Reset fulfillment data
  resetFulfillments: () => {
    set({
      fulfillments: [],
      currentFulfillment: null,
      fulfillmentEvents: [],
      error: null
    })
  },

  // Get computed values
  getFulfillmentsByStatus: (status) => {
    const { fulfillments } = get()
    return fulfillments.filter(fulfillment => fulfillment.fulfillment_status === status)
  },

  getFulfillmentsByPriority: (priority) => {
    const { fulfillments } = get()
    return fulfillments.filter(fulfillment => fulfillment.priority_level === priority)
  },

  getPendingFulfillments: () => {
    const { fulfillments } = get()
    return fulfillments.filter(fulfillment => 
      ['pending', 'processing'].includes(fulfillment.fulfillment_status)
    )
  },

  getOverdueFulfillments: () => {
    const { fulfillments } = get()
    const now = new Date()
    return fulfillments.filter(fulfillment => 
      fulfillment.estimated_ship_date && 
      new Date(fulfillment.estimated_ship_date) < now &&
      !['shipped', 'delivered', 'cancelled'].includes(fulfillment.fulfillment_status)
    )
  }
}))

export default useFulfillmentStore
