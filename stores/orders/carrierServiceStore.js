/**
 * Carrier Service Store
 * Zustand store for carrier and shipping service management
 */

import { create } from 'zustand'
import { carrierService } from '@/lib/services/shared/orders/carrier-service.js'

const useCarrierServiceStore = create((set, get) => ({
  // State
  isLoadingCarriers: false,
  isCreatingCarrier: false,
  isUpdatingCarrier: false,
  isDeletingCarrier: false,
  error: null,

  // Carrier data
  carriers: [],
  currentCarrier: null,

  // Filters
  carrierFilters: {
    carrier_code: null,
    is_active: true,
    service_type: null,
    coverage_area: null
  },

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  setCarrierFilters: (filters) => {
    set({ 
      carrierFilters: { 
        ...get().carrierFilters, 
        ...filters 
      } 
    })
  },

  setCurrentCarrier: (carrier) => {
    set({ currentCarrier: carrier })
  },

  // Fetch all carriers
  fetchCarriers: async (options = {}) => {
    const { carrierFilters } = get()
    const queryOptions = { ...carrierFilters, ...options }

    set({ isLoadingCarriers: true, error: null })

    try {
      const result = await carrierService.getCarriers(queryOptions)

      if (result.success) {
        set({ 
          carriers: result.data,
          isLoadingCarriers: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingCarriers: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.fetchCarriers - Error:', error)
      set({ 
        error: 'Failed to fetch carriers',
        isLoadingCarriers: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch carrier by ID
  fetchCarrierById: async (carrierId) => {
    set({ isLoadingCarriers: true, error: null })

    try {
      const result = await carrierService.getCarrierById(carrierId)

      if (result.success) {
        set({ 
          currentCarrier: result.data,
          isLoadingCarriers: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingCarriers: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.fetchCarrierById - Error:', error)
      set({ 
        error: 'Failed to fetch carrier',
        isLoadingCarriers: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Create carrier service
  createCarrier: async (carrierData) => {
    set({ isCreatingCarrier: true, error: null })

    try {
      const result = await carrierService.createCarrier(carrierData)

      if (result.success) {
        const { carriers } = get()
        set({ 
          carriers: [result.data, ...carriers],
          isCreatingCarrier: false 
        })
      } else {
        set({ 
          error: result.error,
          isCreatingCarrier: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.createCarrier - Error:', error)
      set({ 
        error: 'Failed to create carrier',
        isCreatingCarrier: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Update carrier service
  updateCarrier: async (carrierId, updateData) => {
    set({ isUpdatingCarrier: true, error: null })

    try {
      const result = await carrierService.updateCarrier(carrierId, updateData)

      if (result.success) {
        const { carriers, currentCarrier } = get()
        
        // Update in list
        const updatedCarriers = carriers.map(carrier =>
          carrier.id === carrierId 
            ? { ...carrier, ...result.data }
            : carrier
        )

        // Update current if viewing details
        const updatedCurrent = currentCarrier?.id === carrierId
          ? { ...currentCarrier, ...result.data }
          : currentCarrier

        set({ 
          carriers: updatedCarriers,
          currentCarrier: updatedCurrent,
          isUpdatingCarrier: false 
        })
      } else {
        set({ 
          error: result.error,
          isUpdatingCarrier: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.updateCarrier - Error:', error)
      set({ 
        error: 'Failed to update carrier',
        isUpdatingCarrier: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Delete carrier service
  deleteCarrier: async (carrierId) => {
    set({ isDeletingCarrier: true, error: null })

    try {
      const result = await carrierService.deleteCarrier(carrierId)

      if (result.success) {
        const { carriers } = get()
        const updatedCarriers = carriers.filter(carrier => carrier.id !== carrierId)
        
        set({ 
          carriers: updatedCarriers,
          currentCarrier: null,
          isDeletingCarrier: false 
        })
      } else {
        set({ 
          error: result.error,
          isDeletingCarrier: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.deleteCarrier - Error:', error)
      set({ 
        error: 'Failed to delete carrier',
        isDeletingCarrier: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Get shipping rate
  getShippingRate: async (rateData) => {
    set({ error: null })

    try {
      const result = await carrierService.getShippingRate(rateData)
      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.getShippingRate - Error:', error)
      set({ error: 'Failed to get shipping rate' })
      return { success: false, error: error.message }
    }
  },

  // Track shipment
  trackShipment: async (trackingNumber, carrierCode) => {
    set({ error: null })

    try {
      const result = await carrierService.trackShipment(trackingNumber, carrierCode)
      return result

    } catch (error) {
      console.error('❌ CarrierServiceStore.trackShipment - Error:', error)
      set({ error: 'Failed to track shipment' })
      return { success: false, error: error.message }
    }
  },

  // Reset carrier data
  resetCarriers: () => {
    set({
      carriers: [],
      currentCarrier: null,
      error: null
    })
  },

  // Get computed values
  getActiveCarriers: () => {
    const { carriers } = get()
    return carriers.filter(carrier => carrier.is_active)
  },

  getCarriersByCode: (carrierCode) => {
    const { carriers } = get()
    return carriers.filter(carrier => carrier.carrier_code === carrierCode)
  },

  getExpressServices: () => {
    const { carriers } = get()
    return carriers.filter(carrier => 
      carrier.is_express && carrier.is_active
    )
  },

  getInternationalServices: () => {
    const { carriers } = get()
    return carriers.filter(carrier => 
      carrier.supports_international && carrier.is_active
    )
  },

  getCODServices: () => {
    const { carriers } = get()
    return carriers.filter(carrier => 
      carrier.supports_cod && carrier.is_active
    )
  },

  getServicesByCoverage: (area) => {
    const { carriers } = get()
    return carriers.filter(carrier => 
      carrier.domestic_coverage === area || 
      carrier.international_coverage === area
    )
  },

  getCarrierOptions: () => {
    const { carriers } = get()
    return carriers
      .filter(carrier => carrier.is_active)
      .map(carrier => ({
        value: carrier.id,
        label: `${carrier.carrier_name} - ${carrier.service_name}`,
        carrier_code: carrier.carrier_code,
        service_code: carrier.service_code,
        is_express: carrier.is_express,
        min_delivery_days: carrier.min_delivery_days,
        max_delivery_days: carrier.max_delivery_days
      }))
  }
}))

export default useCarrierServiceStore
