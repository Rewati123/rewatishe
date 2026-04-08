/**
 * Business Marketplace Store - Version 2.0 (Race Condition Fixed)
 * Enterprise-grade Zustand store with proper state synchronization
 */

import { create } from "zustand";
import { subscribeWithSelector, devtools } from "zustand/middleware";
import {
  deliveryProfilesService,
  returnPoliciesService,
  shopSectionsService,
} from "@/lib/services/shared/listing-profile-service";

// Error codes enum
export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NETWORK_ERROR: "NETWORK_ERROR",
  SERVICE_ERROR: "SERVICE_ERROR",
  STORE_ERROR: "STORE_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMIT: "RATE_LIMIT",
};

export const REQUEST_STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
};

// Cache configuration
const CACHE_TTL = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 100;

class RequestCache {
  constructor() {
    this.cache = new Map();
    this.timestamps = new Map();
  }

  get(key) {
    const timestamp = this.timestamps.get(key);
    if (!timestamp || Date.now() - timestamp > CACHE_TTL) {
      this.delete(key);
      return null;
    }
    return this.cache.get(key);
  }

  set(key, value) {
    if (this.cache.size >= MAX_CACHE_SIZE) {
      const firstKey = this.cache.keys().next().value;
      this.delete(firstKey);
    }
    this.cache.set(key, value);
    this.timestamps.set(key, Date.now());
  }

  delete(key) {
    this.cache.delete(key);
    this.timestamps.delete(key);
  }

  clear() {
    this.cache.clear();
    this.timestamps.clear();
  }
}

// 🔧 FIXED: Request deduplicator with proper cleanup
class RequestDeduplicator {
  constructor() {
    this.pendingRequests = new Map();
    this.requestTimestamps = new Map();
  }

  async deduplicate(key, requestFn) {
    // Check if request is already pending
    if (this.pendingRequests.has(key)) {
      const existingRequest = this.pendingRequests.get(key);
      const timestamp = this.requestTimestamps.get(key);

      // If request is older than 30 seconds, consider it stuck and retry
      if (Date.now() - timestamp > 30000) {
        console.warn(`🔧 Request ${key} appears stuck, retrying...`);
        this.pendingRequests.delete(key);
        this.requestTimestamps.delete(key);
      } else {
        console.log(`🔧 Deduplicating request: ${key}`);
        return existingRequest;
      }
    }

    this.requestTimestamps.set(key, Date.now());

    const promise = requestFn().finally(() => {
      this.pendingRequests.delete(key);
      this.requestTimestamps.delete(key);
    });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  // Clear stuck requests
  clearStuckRequests() {
    const now = Date.now();
    for (const [key, timestamp] of this.requestTimestamps.entries()) {
      if (now - timestamp > 30000) {
        console.warn(`🔧 Clearing stuck request: ${key}`);
        this.pendingRequests.delete(key);
        this.requestTimestamps.delete(key);
      }
    }
  }
}

// Utility functions
const createError = (
  message,
  code = ERROR_CODES.STORE_ERROR,
  details = null
) => ({
  success: false,
  error: message,
  error_code: code,
  details,
  timestamp: new Date().toISOString(),
});

const createSuccess = (data = null, message = null) => ({
  success: true,
  data,
  message,
  timestamp: new Date().toISOString(),
});

const validateRequired = (params, requiredFields) => {
  const missing = requiredFields.filter((field) => !params[field]);
  if (missing.length > 0) {
    throw new Error(`Required fields missing: ${missing.join(", ")}`);
  }
};

const logOperation = (operation, params, result) => {
  if (process.env.NODE_ENV === "development") {
    console.group(`🏪 BusinessMarketplaceStore: ${operation}`);
    console.log("Params:", params);
    console.log("Result:", result);
    console.groupEnd();
  }
};

// 🔧 FIXED: Create unique operation IDs to prevent race conditions
let operationCounter = 0;
const generateOperationId = () => {
  return `op_${Date.now()}_${++operationCounter}`;
};

export const useBusinessMarketplaceStore = create(
  subscribeWithSelector(
    devtools(
      (set, get) => {
        const cache = new RequestCache();
        const deduplicator = new RequestDeduplicator();

        // Track active operations to prevent race conditions
        const activeOperations = new Map();

        // 🔧 FIXED: Safe state update with operation tracking
        const safeSet = (updater, operationId = null) => {
          try {
            // If operation ID provided, check if it's still the active one
            if (operationId && activeOperations.has(operationId)) {
              const opData = activeOperations.get(operationId);
              if (opData.cancelled) {
                console.warn(
                  `🔧 Operation ${operationId} was cancelled, skipping state update`
                );
                return;
              }
            }

            set(updater);
          } catch (error) {
            console.error("State update error:", error);
            set({ error: error.message, isLoading: false });
          }
        };

        // 🔧 FIXED: Enhanced async operation wrapper with proper synchronization
        const executeOperation = async (
          operationName,
          operation,
          {
            validation = null,
            cacheKey = null,
            optimisticUpdate = null,
            rollbackUpdate = null,
            loadingState = true,
          } = {}
        ) => {
          const operationId = generateOperationId();
          activeOperations.set(operationId, {
            started: Date.now(),
            cancelled: false,
          });

          let previousState = null;

          try {
            // Validation
            if (validation) {
              validation();
            }

            // Check cache first (before any state changes)
            if (cacheKey) {
              const cached = cache.get(cacheKey);
              if (cached) {
                logOperation(operationName, { cached: true }, cached);
                activeOperations.delete(operationId);
                return cached;
              }
            }

            // 🔧 FIXED: Capture state snapshot BEFORE any changes
            if (rollbackUpdate || optimisticUpdate) {
              const currentState = get();
              previousState = {
                deliveryProfiles: [...currentState.deliveryProfiles],
                returnPolicies: [...currentState.returnPolicies],
                shopSections: [...currentState.shopSections],
                listingDeliveryProfiles: [
                  ...currentState.listingDeliveryProfiles,
                ],
                listingReturnPolicies: {
                  ...currentState.listingReturnPolicies,
                },
                currentProfile: currentState.currentProfile,
                currentPolicy: currentState.currentPolicy,
                currentSection: currentState.currentSection,
              };
            }

            // Set loading state
            if (loadingState) {
              safeSet({ isLoading: true, error: null }, operationId);
            }

            // 🔧 FIXED: Apply optimistic update after loading state
            if (optimisticUpdate) {
              const update =
                typeof optimisticUpdate === "function"
                  ? optimisticUpdate(get())
                  : optimisticUpdate;
              safeSet(update, operationId);
            }

            // 🔧 FIXED: Execute operation with proper deduplication
            const result = await (cacheKey
              ? deduplicator.deduplicate(cacheKey, operation)
              : operation());

            // Check if operation was cancelled during execution
            const opData = activeOperations.get(operationId);
            if (opData?.cancelled) {
              console.warn(`🔧 Operation ${operationName} was cancelled`);
              if (previousState) {
                safeSet(previousState, operationId);
              }
              return createError(
                "Operation cancelled",
                ERROR_CODES.STORE_ERROR
              );
            }

            // Handle result
            if (result.success) {
              // Cache successful results
              if (cacheKey) {
                cache.set(cacheKey, result);
              }

              safeSet({ error: null }, operationId);
              logOperation(operationName, {}, result);
            } else {
              // 🔧 FIXED: Rollback to captured state, not current state
              if (previousState) {
                console.warn(
                  `🔧 Rolling back ${operationName} to previous state`
                );
                safeSet(previousState, operationId);
              }

              safeSet({ error: result.error }, operationId);
              logOperation(operationName, {}, result);
            }

            return result;
          } catch (error) {
            // 🔧 FIXED: Rollback to captured state on error
            if (previousState) {
              console.error(`🔧 Error in ${operationName}, rolling back`);
              safeSet(previousState, operationId);
            }

            const errorResult = createError(
              error.message,
              ERROR_CODES.STORE_ERROR,
              { operation: operationName, originalError: error }
            );

            safeSet({ error: error.message }, operationId);
            logOperation(operationName, {}, errorResult);

            return errorResult;
          } finally {
            if (loadingState) {
              safeSet({ isLoading: false }, operationId);
            }
            activeOperations.delete(operationId);
          }
        };

        // Cleanup stuck operations periodically
        setInterval(() => {
          deduplicator.clearStuckRequests();

          // Clear old active operations
          const now = Date.now();
          for (const [id, data] of activeOperations.entries()) {
            if (now - data.started > 30000) {
              console.warn(`🔧 Clearing stuck operation: ${id}`);
              activeOperations.delete(id);
            }
          }
        }, 10000);

        return {
          // State
          deliveryProfiles: [],
          returnPolicies: [],
          shopSections: [],
          listingDeliveryProfiles: [],
          listingReturnPolicies: {},
          currentProfile: null,
          currentPolicy: null,
          currentSection: null,
          isLoading: false,
          error: null,
          requestStatus: REQUEST_STATUS.IDLE,

          _metrics: {
            cacheHits: 0,
            cacheMisses: 0,
            requestCount: 0,
            errorCount: 0,
          },

          // DELIVERY PROFILES ACTIONS
          createDeliveryProfile: async (shopId, profileData) => {
            const createValidation = () => {
              validateRequired(
                { shopId, profile_name: profileData?.profile_name },
                ["shopId", "profile_name"]
              );

              if (
                profileData.shipping_rate_type &&
                !["fixed", "variable"].includes(profileData.shipping_rate_type)
              ) {
                throw new Error(
                  "shipping_rate_type must be 'fixed' or 'variable'"
                );
              }

              if (
                profileData.fixed_fee !== undefined &&
                (profileData.fixed_fee < 0 || isNaN(profileData.fixed_fee))
              ) {
                throw new Error(
                  "fixed_fee must be a valid non-negative number"
                );
              }
            };

            return executeOperation(
              "createDeliveryProfile",
              () => deliveryProfilesService.createProfile(shopId, profileData),
              {
                validation: createValidation,
                optimisticUpdate: (state) => ({
                  deliveryProfiles: [
                    ...state.deliveryProfiles,
                    {
                      id: `temp-${Date.now()}`,
                      ...profileData,
                      shop_id: shopId,
                      created_at: new Date().toISOString(),
                    },
                  ],
                }),
              }
            ).then((result) => {
              if (result.success) {
                // 🔧 FIXED: Update state synchronously after success
                const state = get();
                safeSet({
                  deliveryProfiles: state.deliveryProfiles.map((p) =>
                    p.id.startsWith("temp-") ? result.profile : p
                  ),
                });

                // Invalidate cache after state update
                cache.delete(`delivery-profiles-${shopId}`);
              }
              return result;
            });
          },

          fetchDeliveryProfiles: async (shopId) => {
            const cacheKey = `delivery-profiles-${shopId}`;

            return executeOperation(
              "fetchDeliveryProfiles",
              () => deliveryProfilesService.getProfiles(shopId),
              {
                validation: () => validateRequired({ shopId }, ["shopId"]),
                cacheKey,
              }
            ).then((result) => {
              if (result.success) {
                safeSet({ deliveryProfiles: result.profiles || [] });
              }
              return result;
            });
          },

          updateDeliveryProfile: async (profileId, updateData) => {
            const state = get();

            const deliveryProfileValidation = () => {
              validateRequired({ profileId }, ["profileId"]);

              if (
                updateData.shipping_rate_type &&
                !["fixed", "variable"].includes(updateData.shipping_rate_type)
              ) {
                throw new Error(
                  "shipping_rate_type must be 'fixed' or 'variable'"
                );
              }

              if (
                updateData.fixed_fee !== undefined &&
                (updateData.fixed_fee < 0 || isNaN(updateData.fixed_fee))
              ) {
                throw new Error(
                  "fixed_fee must be a valid non-negative number"
                );
              }
            };

            return executeOperation(
              "updateDeliveryProfile",
              () =>
                deliveryProfilesService.updateProfile(profileId, updateData),
              {
                validation: deliveryProfileValidation,
                optimisticUpdate: {
                  deliveryProfiles: state.deliveryProfiles.map((profile) =>
                    profile.id === profileId
                      ? { ...profile, ...updateData }
                      : profile
                  ),
                  currentProfile:
                    state.currentProfile?.id === profileId
                      ? { ...state.currentProfile, ...updateData }
                      : state.currentProfile,
                },
              }
            ).then((result) => {
              if (result.success) {
                // 🔧 FIXED: Final state update with actual data from server
                const currentState = get();
                safeSet({
                  deliveryProfiles: currentState.deliveryProfiles.map(
                    (profile) =>
                      profile.id === profileId ? result.profile : profile
                  ),
                  currentProfile:
                    currentState.currentProfile?.id === profileId
                      ? result.profile
                      : currentState.currentProfile,
                });

                cache.delete(`delivery-profiles-${result.profile?.shop_id}`);
              }
              return result;
            });
          },

          deleteDeliveryProfile: async (profileId) => {
            const state = get();
            const profileToDelete = state.deliveryProfiles.find(
              (p) => p.id === profileId
            );

            return executeOperation(
              "deleteDeliveryProfile",
              () => deliveryProfilesService.deleteProfile(profileId),
              {
                validation: () =>
                  validateRequired({ profileId }, ["profileId"]),
                optimisticUpdate: {
                  deliveryProfiles: state.deliveryProfiles.filter(
                    (profile) => profile.id !== profileId
                  ),
                  currentProfile:
                    state.currentProfile?.id === profileId
                      ? null
                      : state.currentProfile,
                },
              }
            ).then((result) => {
              if (result.success && profileToDelete) {
                cache.delete(`delivery-profiles-${profileToDelete.shop_id}`);
              }
              return result;
            });
          },

          // RETURN POLICIES - Similar pattern applied
          createReturnPolicy: async (shopId, policyData) => {
            return executeOperation(
              "createReturnPolicy",
              () => returnPoliciesService.createPolicy(shopId, policyData),
              {
                validation: () =>
                  validateRequired(
                    { shopId, policy_name: policyData?.policy_name },
                    ["shopId", "policy_name"]
                  ),
                optimisticUpdate: (state) => ({
                  returnPolicies: [
                    ...state.returnPolicies,
                    {
                      id: `temp-${Date.now()}`,
                      ...policyData,
                      shop_id: shopId,
                      created_at: new Date().toISOString(),
                    },
                  ],
                }),
              }
            ).then((result) => {
              if (result.success) {
                const state = get();
                safeSet({
                  returnPolicies: state.returnPolicies.map((p) =>
                    p.id.startsWith("temp-") ? result.policy : p
                  ),
                });
                cache.delete(`return-policies-${shopId}`);
              }
              return result;
            });
          },

          fetchReturnPolicies: async (shopId) => {
            const cacheKey = `return-policies-${shopId}`;

            return executeOperation(
              "fetchReturnPolicies",
              () => returnPoliciesService.getPolicies(shopId),
              {
                validation: () => validateRequired({ shopId }, ["shopId"]),
                cacheKey,
              }
            ).then((result) => {
              if (result.success) {
                safeSet({ returnPolicies: result.policies || [] });
              }
              return result;
            });
          },

          updateReturnPolicy: async (policyId, updateData) => {
            const state = get();

            return executeOperation(
              "updateReturnPolicy",
              () => returnPoliciesService.updatePolicy(policyId, updateData),
              {
                validation: () => validateRequired({ policyId }, ["policyId"]),
                optimisticUpdate: {
                  returnPolicies: state.returnPolicies.map((policy) =>
                    policy.id === policyId
                      ? { ...policy, ...updateData }
                      : policy
                  ),
                  currentPolicy:
                    state.currentPolicy?.id === policyId
                      ? { ...state.currentPolicy, ...updateData }
                      : state.currentPolicy,
                },
              }
            ).then((result) => {
              if (result.success) {
                const currentState = get();
                safeSet({
                  returnPolicies: currentState.returnPolicies.map((policy) =>
                    policy.id === policyId ? result.policy : policy
                  ),
                  currentPolicy:
                    currentState.currentPolicy?.id === policyId
                      ? result.policy
                      : currentState.currentPolicy,
                });

                cache.delete(`return-policies-${result.policy?.shop_id}`);
              }
              return result;
            });
          },

          deleteReturnPolicy: async (policyId) => {
            const state = get();
            const policyToDelete = state.returnPolicies.find(
              (p) => p.id === policyId
            );

            return executeOperation(
              "deleteReturnPolicy",
              () => returnPoliciesService.deletePolicy(policyId),
              {
                validation: () => validateRequired({ policyId }, ["policyId"]),
                optimisticUpdate: {
                  returnPolicies: state.returnPolicies.filter(
                    (policy) => policy.id !== policyId
                  ),
                  currentPolicy:
                    state.currentPolicy?.id === policyId
                      ? null
                      : state.currentPolicy,
                },
              }
            ).then((result) => {
              if (result.success && policyToDelete) {
                cache.delete(`return-policies-${policyToDelete.shop_id}`);
              }
              return result;
            });
          },

          // Assignment operations (keeping existing logic but with fixes)
          assignDeliveryProfileToListing: async (
            listingId,
            deliveryProfileId
          ) => {
            return executeOperation(
              "assignDeliveryProfileToListing",
              () =>
                deliveryProfilesService.assignToListing(
                  listingId,
                  deliveryProfileId
                ),
              {
                validation: () =>
                  validateRequired({ listingId, deliveryProfileId }, [
                    "listingId",
                    "deliveryProfileId",
                  ]),
              }
            ).then((result) => {
              if (result.success) {
                cache.delete(`listing-delivery-profiles-${listingId}`);
                // 🔧 FIXED: Use setTimeout to avoid race condition with cache
                setTimeout(
                  () => get().fetchListingDeliveryProfiles(listingId),
                  100
                );
              }
              return result;
            });
          },

          removeDeliveryProfileFromListing: async (
            listingId,
            deliveryProfileId
          ) => {
            return executeOperation(
              "removeDeliveryProfileFromListing",
              () =>
                deliveryProfilesService.removeFromListing(
                  listingId,
                  deliveryProfileId
                ),
              {
                validation: () =>
                  validateRequired({ listingId, deliveryProfileId }, [
                    "listingId",
                    "deliveryProfileId",
                  ]),
              }
            ).then((result) => {
              if (result.success) {
                cache.delete(`listing-delivery-profiles-${listingId}`);
                setTimeout(
                  () => get().fetchListingDeliveryProfiles(listingId),
                  100
                );
              }
              return result;
            });
          },

          fetchListingDeliveryProfiles: async (listingId) => {
            const cacheKey = `listing-delivery-profiles-${listingId}`;

            return executeOperation(
              "fetchListingDeliveryProfiles",
              () => deliveryProfilesService.getListingProfiles(listingId),
              {
                validation: () =>
                  validateRequired({ listingId }, ["listingId"]),
                cacheKey,
              }
            ).then((result) => {
              if (result.success) {
                safeSet({ listingDeliveryProfiles: result.profiles || [] });
              }
              return result;
            });
          },

          // Similar patterns for return policies and shop sections...
          assignReturnPolicyToListing: async (listingId, returnPolicyId) => {
            return executeOperation(
              "assignReturnPolicyToListing",
              () =>
                returnPoliciesService.assignToListing(
                  listingId,
                  returnPolicyId
                ),
              {
                validation: () =>
                  validateRequired({ listingId, returnPolicyId }, [
                    "listingId",
                    "returnPolicyId",
                  ]),
              }
            ).then((result) => {
              if (result.success) {
                cache.delete(`listing-return-policies-${listingId}`);
                setTimeout(
                  () => get().fetchListingReturnPolicies(listingId),
                  100
                );
              }
              return result;
            });
          },

          removeReturnPolicyFromListing: async (listingId, returnPolicyId) => {
            return executeOperation(
              "removeReturnPolicyFromListing",
              () =>
                returnPoliciesService.removeFromListing(
                  listingId,
                  returnPolicyId
                ),
              {
                validation: () =>
                  validateRequired({ listingId, returnPolicyId }, [
                    "listingId",
                    "returnPolicyId",
                  ]),
              }
            ).then((result) => {
              if (result.success) {
                cache.delete(`listing-return-policies-${listingId}`);
                setTimeout(
                  () => get().fetchListingReturnPolicies(listingId),
                  100
                );
              }
              return result;
            });
          },

          fetchListingReturnPolicies: async (listingId) => {
            const cacheKey = `listing-return-policies-${listingId}`;

            return executeOperation(
              "fetchListingReturnPolicies",
              () => returnPoliciesService.getListingPolicies(listingId),
              {
                validation: () =>
                  validateRequired({ listingId }, ["listingId"]),
                cacheKey,
              }
            ).then((result) => {
              if (result.success) {
                safeSet((state) => ({
                  listingReturnPolicies: {
                    ...state.listingReturnPolicies,
                    [listingId]: result.policies || [],
                  },
                }));
              }
              return result;
            });
          },

          // SHOP SECTIONS (applying same patterns)
          createShopSection: async (shopId, sectionData) => {
            return executeOperation(
              "createShopSection",
              () => shopSectionsService.createSection(shopId, sectionData),
              {
                validation: () =>
                  validateRequired(
                    { shopId, section_name: sectionData?.section_name },
                    ["shopId", "section_name"]
                  ),
                optimisticUpdate: (state) => ({
                  shopSections: [
                    ...state.shopSections,
                    {
                      id: `temp-${Date.now()}`,
                      ...sectionData,
                      shop_id: shopId,
                      created_at: new Date().toISOString(),
                    },
                  ],
                }),
              }
            ).then((result) => {
              if (result.success) {
                const state = get();
                safeSet({
                  shopSections: state.shopSections.map((s) =>
                    s.id.startsWith("temp-") ? result.section : s
                  ),
                });
                cache.delete(`shop-sections-${shopId}`);
              }
              return result;
            });
          },

          fetchShopSections: async (shopId) => {
            const cacheKey = `shop-sections-${shopId}`;

            return executeOperation(
              "fetchShopSections",
              () => shopSectionsService.getSections(shopId),
              {
                validation: () => validateRequired({ shopId }, ["shopId"]),
                cacheKey,
              }
            ).then((result) => {
              if (result.success) {
                safeSet({ shopSections: result.sections || [] });
              }
              return result;
            });
          },

          updateShopSection: async (sectionId, updateData) => {
            const state = get();

            return executeOperation(
              "updateShopSection",
              () => shopSectionsService.updateSection(sectionId, updateData),
              {
                validation: () =>
                  validateRequired({ sectionId }, ["sectionId"]),
                optimisticUpdate: {
                  shopSections: state.shopSections.map((section) =>
                    section.id === sectionId
                      ? { ...section, ...updateData }
                      : section
                  ),
                  currentSection:
                    state.currentSection?.id === sectionId
                      ? { ...state.currentSection, ...updateData }
                      : state.currentSection,
                },
              }
            ).then((result) => {
              if (result.success) {
                const currentState = get();
                safeSet({
                  shopSections: currentState.shopSections.map((section) =>
                    section.id === sectionId ? result.section : section
                  ),
                  currentSection:
                    currentState.currentSection?.id === sectionId
                      ? result.section
                      : currentState.currentSection,
                });

                cache.delete(`shop-sections-${result.section?.shop_id}`);
              }
              return result;
            });
          },

          deleteShopSection: async (sectionId) => {
            const state = get();
            const sectionToDelete = state.shopSections.find(
              (s) => s.id === sectionId
            );

            return executeOperation(
              "deleteShopSection",
              () => shopSectionsService.deleteSection(sectionId),
              {
                validation: () =>
                  validateRequired({ sectionId }, ["sectionId"]),
                optimisticUpdate: {
                  shopSections: state.shopSections.filter(
                    (section) => section.id !== sectionId
                  ),
                  currentSection:
                    state.currentSection?.id === sectionId
                      ? null
                      : state.currentSection,
                },
              }
            ).then((result) => {
              if (result.success && sectionToDelete) {
                cache.delete(`shop-sections-${sectionToDelete.shop_id}`);
              }
              return result;
            });
          },

          addListingToSection: async (listingId, sectionId) => {
            return executeOperation(
              "addListingToSection",
              () =>
                shopSectionsService.addListingToSection(listingId, sectionId),
              {
                validation: () =>
                  validateRequired({ listingId, sectionId }, [
                    "listingId",
                    "sectionId",
                  ]),
              }
            );
          },

          removeListingFromSection: async (listingId, sectionId) => {
            return executeOperation(
              "removeListingFromSection",
              () =>
                shopSectionsService.removeListingFromSection(
                  listingId,
                  sectionId
                ),
              {
                validation: () =>
                  validateRequired({ listingId, sectionId }, [
                    "listingId",
                    "sectionId",
                  ]),
              }
            );
          },

          // UTILITY ACTIONS
          setCurrentProfile: (profile) => {
            safeSet({ currentProfile: profile });
          },

          setCurrentPolicy: (policy) => {
            safeSet({ currentPolicy: policy });
          },

          setCurrentSection: (section) => {
            safeSet({ currentSection: section });
          },

          clearError: () => {
            safeSet({ error: null });
          },

          clearCache: () => {
            cache.clear();
          },

          invalidateCache: (pattern) => {
            const keysToDelete = [];
            for (const [key] of cache.cache) {
              if (key.includes(pattern)) {
                keysToDelete.push(key);
              }
            }
            keysToDelete.forEach((key) => cache.delete(key));
          },

          batchFetchShopData: async (shopId) => {
            try {
              const operations = [
                get().fetchDeliveryProfiles(shopId),
                get().fetchReturnPolicies(shopId),
                get().fetchShopSections(shopId),
              ];

              const results = await Promise.allSettled(operations);
              const errors = results
                .filter(
                  (result) =>
                    result.status === "rejected" || !result.value?.success
                )
                .map((result) => result.reason || result.value?.error);

              if (errors.length > 0) {
                console.warn("Some batch operations failed:", errors);
              }

              return createSuccess({
                deliveryProfiles: results[0].value?.success,
                returnPolicies: results[1].value?.success,
                shopSections: results[2].value?.success,
              });
            } catch (error) {
              return createError(
                `Batch fetch failed: ${error.message}`,
                ERROR_CODES.STORE_ERROR
              );
            }
          },

          resetStore: () => {
            cache.clear();
            activeOperations.clear();
            safeSet({
              deliveryProfiles: [],
              returnPolicies: [],
              shopSections: [],
              listingDeliveryProfiles: [],
              listingReturnPolicies: {},
              currentProfile: null,
              currentPolicy: null,
              currentSection: null,
              isLoading: false,
              error: null,
              requestStatus: REQUEST_STATUS.IDLE,
              _metrics: {
                cacheHits: 0,
                cacheMisses: 0,
                requestCount: 0,
                errorCount: 0,
              },
            });
          },

          getMetrics: () => get()._metrics,
          getCacheStats: () => ({
            size: cache.cache.size,
            keys: Array.from(cache.cache.keys()),
          }),
        };
      },
      {
        name: "business-marketplace-store",
        serialize: {
          options: {
            partialize: (state) => {
              const { _metrics, ...serializedState } = state;
              return serializedState;
            },
          },
        },
      }
    )
  )
);

// Selectors (keeping existing ones)
export const selectDeliveryProfiles = (state) => state.deliveryProfiles;
export const selectReturnPolicies = (state) => state.returnPolicies;
export const selectShopSections = (state) => state.shopSections;
export const selectIsLoading = (state) => state.isLoading;
export const selectError = (state) => state.error;

export const selectDeliveryProfileById = (id) => (state) =>
  state.deliveryProfiles.find((profile) => profile.id === id);

export const selectReturnPolicyById = (id) => (state) =>
  state.returnPolicies.find((policy) => policy.id === id);

export const selectShopSectionById = (id) => (state) =>
  state.shopSections.find((section) => section.id === id);

export const selectProfilesByShop = (shopId) => (state) =>
  state.deliveryProfiles.filter((profile) => profile.shop_id === shopId);

export const selectPoliciesByShop = (shopId) => (state) =>
  state.returnPolicies.filter((policy) => policy.shop_id === shopId);

export const selectSectionsByShop = (shopId) => (state) =>
  state.shopSections.filter((section) => section.shop_id === shopId);

export const useBusinessMarketplaceSubscription = (selector, callback) => {
  return useBusinessMarketplaceStore.subscribe(selector, callback, {
    equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    fireImmediately: false,
  });
};
