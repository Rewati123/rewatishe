import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import AddressService from "@/lib/services/shared/address-service";
import {
  sortAddressesByPriority,
  findDefaultAddressByType,
  groupAddressesByType,
} from "@/lib/utils/address-utils";

// Initial state
const initialState = {
  addresses: [],
  loading: false,
  error: null,
  selectedAddressId: null,
  lastFetch: null,
  stats: null,
};

// Address store with Zustand
export const useAddressStore = create(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // Actions
        actions: {
          /**
           * Fetch all user addresses
           * @param {string} targetUserId - Optional target user ID
           * @param {boolean} forceRefresh - Force refresh from server
           */
          fetchAddresses: async (targetUserId = null, forceRefresh = false) => {
            const state = get();

            // Skip if recently fetched and not forcing refresh
            if (
              !forceRefresh &&
              state.lastFetch &&
              Date.now() - state.lastFetch < 30000
            ) {
              return { success: true, data: state.addresses };
            }

            set({ loading: true, error: null });

            try {
              const response = await AddressService.getUserAddresses(
                targetUserId
              );

              if (response.data && !response.error) {
                const sortedAddresses = sortAddressesByPriority(response.data);

                set({
                  addresses: sortedAddresses,
                  loading: false,
                  lastFetch: Date.now(),
                  error: null,
                });

                return { success: true, data: response.data };
              } else {
                set({ loading: false, error: response.error });
                return { success: false, error: response.error };
              }
            } catch (error) {
              set({ loading: false, error: error.message });
              return { success: false, error: error.message };
            }
          },

          /**
           * Create a new address
           * @param {Object} addressData - Address data to create
           */
          createAddress: async (addressData) => {
            set({ loading: true, error: null });

            try {
              const response = await AddressService.createAddress(addressData);

              if (response.success && response.data) {
                const state = get();
                const updatedAddresses = [...state.addresses, response.data];
                const sortedAddresses =
                  sortAddressesByPriority(updatedAddresses);

                set({
                  addresses: sortedAddresses,
                  loading: false,
                  selectedAddressId: response.data.id,
                  error: null,
                });

                // Refresh stats
                try {
                  await get().actions.fetchStats();
                } catch (statsError) {
                  // Silently handle stats refresh error
                }
              } else {
                set({ loading: false, error: response.error });
              }

              return response;
            } catch (error) {
              set({ loading: false, error: error.message });
              return { success: false, error: error.message };
            }
          },

          /**
           * Update an existing address
           * @param {string} addressId - Address ID to update
           * @param {Object} updateData - Data to update
           */
          updateAddress: async (addressId, updateData) => {
            set({ loading: true, error: null });

            try {
              const response = await AddressService.updateAddress(
                addressId,
                updateData
              );

              if (response.success) {
                const state = get();
                const updatedAddresses = state.addresses.map((addr) =>
                  addr.id === addressId ? response.data : addr
                );
                const sortedAddresses =
                  sortAddressesByPriority(updatedAddresses);

                set({
                  addresses: sortedAddresses,
                  loading: false,
                });
              } else {
                set({ loading: false, error: response.error });
              }

              return response;
            } catch (error) {
              set({ loading: false, error: error.message });
              return { success: false, error: error.message };
            }
          },

          /**
           * Delete an address
           * @param {string} addressId - Address ID to delete
           */
          deleteAddress: async (addressId) => {
            set({ loading: true, error: null });

            try {
              const response = await AddressService.deleteAddress(addressId);

              if (response.success) {
                const state = get();
                const filteredAddresses = state.addresses.filter(
                  (addr) => addr.id !== addressId
                );

                set({
                  addresses: filteredAddresses,
                  loading: false,
                  selectedAddressId:
                    state.selectedAddressId === addressId
                      ? null
                      : state.selectedAddressId,
                });

                // Refresh stats
                await get().actions.fetchStats();
              } else {
                set({ loading: false, error: response.error });
              }

              return response;
            } catch (error) {
              set({ loading: false, error: error.message });
              return { success: false, error: error.message };
            }
          },

          /**
           * Set an address as default
           * @param {string} addressId - Address ID to set as default
           */
          setDefaultAddress: async (addressId) => {
            set({ loading: true, error: null });

            try {
              const response = await AddressService.setDefaultAddress(
                addressId
              );

              if (response.success) {
                // Refresh addresses to get updated default status
                await get().actions.fetchAddresses(null, true);
              } else {
                set({ loading: false, error: response.error });
              }

              return response;
            } catch (error) {
              set({ loading: false, error: error.message });
              return { success: false, error: error.message };
            }
          },

          /**
           * Fetch address statistics
           */
          fetchStats: async () => {
            try {
              const response = await AddressService.getAddressStats();

              if (response.success) {
                set({ stats: response.data });
              }

              return response;
            } catch (error) {
              return { success: false, error: error.message };
            }
          },

          /**
           * Select an address
           * @param {string} addressId - Address ID to select
           */
          selectAddress: (addressId) => {
            set({ selectedAddressId: addressId });
          },

          /**
           * Clear selected address
           */
          clearSelection: () => {
            set({ selectedAddressId: null });
          },

          /**
           * Clear all errors
           */
          clearError: () => {
            set({ error: null });
          },

          /**
           * Reset store to initial state
           */
          reset: () => {
            set(initialState);
          },

          /**
           * Search addresses locally
           * @param {string} searchTerm - Search term
           * @returns {Array} Filtered addresses
           */
          searchAddresses: (searchTerm) => {
            const state = get();

            if (!searchTerm || searchTerm.trim().length < 2) {
              return state.addresses;
            }

            const term = searchTerm.toLowerCase().trim();

            return state.addresses.filter(
              (address) =>
                address.city?.toLowerCase().includes(term) ||
                address.state?.toLowerCase().includes(term) ||
                address.address_line_1?.toLowerCase().includes(term) ||
                address.address_label?.toLowerCase().includes(term)
            );
          },
        },

        // Computed selectors
        selectors: {
          /**
           * Get addresses by type
           * @param {string} addressType - Address type to filter
           */
          getAddressesByType: (addressType) => {
            const state = get();
            return state.addresses.filter(
              (addr) => addr.address_type === addressType
            );
          },

          /**
           * Get default address for type
           * @param {string} addressType - Address type
           */
          getDefaultAddress: (addressType) => {
            const state = get();
            return findDefaultAddressByType(state.addresses, addressType);
          },

          /**
           * Get selected address
           */
          getSelectedAddress: () => {
            const state = get();
            return (
              state.addresses.find(
                (addr) => addr.id === state.selectedAddressId
              ) || null
            );
          },

          /**
           * Get grouped addresses by type
           */
          getGroupedAddresses: () => {
            const state = get();
            return groupAddressesByType(state.addresses);
          },

          /**
           * Check if addresses are loading
           */
          isLoading: () => {
            return get().loading;
          },

          /**
           * Get current error
           */
          getError: () => {
            return get().error;
          },

          /**
           * Get address count
           */
          getAddressCount: () => {
            return get().addresses.length;
          },

          /**
           * Check if store has addresses
           */
          hasAddresses: () => {
            return get().addresses.length > 0;
          },
        },
      }),
      {
        name: "address-store",
        partialize: (state) => ({
          addresses: state.addresses,
          selectedAddressId: state.selectedAddressId,
          lastFetch: state.lastFetch,
          stats: state.stats,
        }),
      }
    ),
    { name: "AddressStore" }
  )
);

// Export hook selectors for easier usage
export const useAddresses = () => useAddressStore((state) => state.addresses);
export const useAddressLoading = () =>
  useAddressStore((state) => state.loading);
export const useAddressError = () => useAddressStore((state) => state.error);
export const useSelectedAddress = () =>
  useAddressStore((state) => state.selectors.getSelectedAddress());
export const useAddressActions = () =>
  useAddressStore((state) => state.actions);
export const useAddressSelectors = () =>
  useAddressStore((state) => state.selectors);

// Export default hook
export default useAddressStore;
