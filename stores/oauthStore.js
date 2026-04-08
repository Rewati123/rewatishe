/**
 * 🎯 OAuth Tokens Zustand Store
 *
 * Client-side state management for vendor OAuth tokens
 * Integrates with the vendor-oauth-service for secure token operations
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  OAUTH_PLATFORMS,
  storeVendorOAuthToken,
  getVendorOAuthToken,
  deleteVendorOAuthToken,
  getAllVendorOAuthTokens,
  hasValidOAuthToken,
  getUserOAuthTokens,
  refreshOAuthToken,
} from "@/lib/services/client/vendor-oauth-service";
import {
  validateOAuthTokenData,
  sanitizeTokenDataForLogging,
  checkTokenExpiration,
  generateOAuthState,
  createOAuthAuthorizationUrl,
  parseOAuthCallback,
} from "@/lib/utils/oauth-utils";
import { clientLogger } from "@/lib/log/logger";

const useOAuthStore = create(
  persist(
    (set, get) => ({
      // OAuth tokens state
      tokens: {}, // { platform: tokenData }

      // Loading states
      isLoading: false,
      isStoringToken: false,
      isDeletingToken: false,
      isCheckingToken: false,

      // Error states
      error: null,
      lastError: null,
      // OAuth flow state
      oauthState: null, // For CSRF protection
      oauthPlatform: null, // Current platform in OAuth flow
      oauthReturnUrl: null, // URL to return to after OAuth
      isOAuthFlow: false,

      // UI state
      showOAuthModal: false,
      selectedPlatform: null,

      // Actions
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => {
        set({ error, lastError: error });
        if (error) {
          clientLogger.error({ error }, "OAuth store error");
        }
      },
      clearError: () => set({ error: null }),

      setShowOAuthModal: (show, platform = null) =>
        set({
          showOAuthModal: show,
          selectedPlatform: platform,
        }), // OAuth flow management
      startOAuthFlow: (platform, returnUrl = null) => {
        const state = generateOAuthState();
        // Include return URL in the state if provided (encode it to handle special characters)
        const stateWithReturn = returnUrl
          ? `${state}|${encodeURIComponent(returnUrl)}`
          : state;
        set({
          isOAuthFlow: true,
          oauthPlatform: platform,
          oauthState: stateWithReturn,
          oauthReturnUrl: returnUrl,
          error: null,
        });
        return stateWithReturn;
      },
      endOAuthFlow: () =>
        set({
          isOAuthFlow: false,
          oauthPlatform: null,
          oauthState: null,
          oauthReturnUrl: null,
        }),
      // Generate OAuth authorization URL
      generateAuthUrl: (platform, config) => {
        try {
          const { startOAuthFlow } = get();
          const returnUrl = config.returnUrl;
          const state = startOAuthFlow(platform, returnUrl);

          const authUrl = createOAuthAuthorizationUrl(platform, {
            ...config,
            state,
          });

          clientLogger.info(
            { platform, hasState: !!state, hasReturnUrl: !!returnUrl },
            "Generated OAuth auth URL"
          );
          return { success: true, url: authUrl, state };
        } catch (error) {
          const errorMsg = `Failed to generate auth URL: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        }
      }, // Handle OAuth callback
      handleOAuthCallback: async (searchParams) => {
        try {
          set({ isLoading: true, error: null });

          const callbackData = parseOAuthCallback(searchParams);
          let { oauthState, oauthPlatform } = get();
          // If OAuth state is null, try to get it from localStorage directly
          // This handles cases where the store hasn't been properly hydrated yet
          if (!oauthState || !oauthPlatform) {
            try {
              const persistedData = localStorage.getItem("oauth-store");
              if (persistedData && persistedData.trim() !== '') {
                const parsed = JSON.parse(persistedData);
                const storeState = parsed.state || parsed;
                oauthState = oauthState || storeState?.oauthState;
                oauthPlatform = oauthPlatform || storeState?.oauthPlatform;

                // Update the store with the persisted data
                if (oauthState || oauthPlatform) {
                  set({
                    oauthState: oauthState || get().oauthState,
                    oauthPlatform: oauthPlatform || get().oauthPlatform,
                    isOAuthFlow: storeState?.isOAuthFlow || get().isOAuthFlow,
                    oauthReturnUrl:
                      storeState?.oauthReturnUrl || get().oauthReturnUrl,
                  });
                }

                clientLogger.info(
                  {
                    foundState: !!oauthState,
                    foundPlatform: !!oauthPlatform,
                  },
                  "Restored OAuth state from localStorage"
                );
              }
            } catch (storageError) {
              clientLogger.warn(
                { error: storageError },
                "Failed to read OAuth state from localStorage"
              );
            }
          }

          // Debug logging for OAuth state
          clientLogger.info(
            {
              receivedState: callbackData.state,
              storedState: oauthState,
              platform: oauthPlatform,
            },
            "OAuth callback state comparison"
          ); // If platform is still not available, try to detect it from the current URL
          if (!oauthPlatform && typeof window !== "undefined") {
            const currentPath = window.location.pathname;
            if (currentPath.includes("/oauth/callback/google")) {
              oauthPlatform = "google";
            } else if (currentPath.includes("/oauth/callback/zoom")) {
              oauthPlatform = "zoom";
            }

            if (oauthPlatform) {
              set({ oauthPlatform });
              clientLogger.info(
                { platform: oauthPlatform },
                "Detected OAuth platform from URL"
              );
            }
          }

          // Extract the actual state and return URL from the state
          // Note: searchParams.get('state') already URL-decodes the state parameter
          const [actualState, encodedReturnUrl] =
            callbackData.state?.split("|") || [];

          // Decode the return URL (it was URL-encoded when creating the state)
          const returnUrl = encodedReturnUrl
            ? decodeURIComponent(encodedReturnUrl)
            : null;
          // Validate state parameter (compare with the base state)
          const [storedState] = oauthState?.split("|") || [];

          clientLogger.info(
            {
              actualState,
              storedState,
              returnUrl,
              statesMatch: actualState === storedState,
              hasStoredState: !!storedState,
              hasPlatform: !!oauthPlatform,
            },
            "OAuth state validation details"
          );

          // If we don't have a stored state but we have a platform and valid callback data,
          // we can still proceed (this handles cases where storage might have been cleared)
          const canProceed =
            actualState === storedState ||
            (!storedState && oauthPlatform && callbackData.success);

          if (!canProceed) {
            const errorMsg = !storedState
              ? "OAuth session expired or storage cleared. Please try connecting again."
              : "Invalid OAuth state parameter";
            throw new Error(errorMsg);
          }

          if (!callbackData.success) {
            throw new Error(
              callbackData.errorDescription ||
                callbackData.error ||
                "OAuth failed"
            );
          }

          clientLogger.info(
            {
              platform: oauthPlatform,
              hasCode: !!callbackData.code,
              hasReturnUrl: !!returnUrl,
            },
            "OAuth callback received"
          );

          return {
            success: true,
            code: callbackData.code,
            platform: oauthPlatform,
            returnUrl: returnUrl,
          };
        } catch (error) {
          const errorMsg = `OAuth callback error: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
          get().endOAuthFlow();
        }
      },

      // Manual OAuth callback handler for cases where store state is lost
      handleOAuthCallbackManual: async (searchParams, platform = null) => {
        try {
          set({ isLoading: true, error: null });

          const callbackData = parseOAuthCallback(searchParams);

          // Detect platform if not provided
          if (!platform && typeof window !== "undefined") {
            const currentPath = window.location.pathname;
            if (currentPath.includes("/oauth/callback/google")) {
              platform = "google";
            } else if (currentPath.includes("/oauth/callback/zoom")) {
              platform = "zoom";
            }
          }

          if (!platform) {
            throw new Error("Could not detect OAuth platform");
          }

          if (!callbackData.success) {
            throw new Error(
              callbackData.errorDescription ||
                callbackData.error ||
                "OAuth failed"
            );
          }

          // Extract return URL from state if available
          const [, encodedReturnUrl] = callbackData.state?.split("|") || [];
          const returnUrl = encodedReturnUrl
            ? decodeURIComponent(encodedReturnUrl)
            : null;

          clientLogger.info(
            {
              platform,
              hasCode: !!callbackData.code,
              hasReturnUrl: !!returnUrl,
            },
            "Manual OAuth callback processed"
          );

          return {
            success: true,
            code: callbackData.code,
            platform,
            returnUrl: returnUrl,
          };
        } catch (error) {
          const errorMsg = `Manual OAuth callback error: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
          // Clean up OAuth flow state
          get().endOAuthFlow();
        }
      },

      // Store OAuth token
      storeToken: async (tokenData) => {
        try {
          set({ isStoringToken: true, error: null });

          // Validate token data on client side
          const validation = validateOAuthTokenData(tokenData);
          if (!validation.success) {
            throw new Error(
              `Validation failed: ${validation.errors.join(", ")}`
            );
          }

          const sanitizedData = sanitizeTokenDataForLogging(tokenData);
          clientLogger.info(
            {
              platform: tokenData.platform,
              tokenData: sanitizedData,
            },
            "Storing OAuth token"
          );

          const result = await storeVendorOAuthToken(tokenData);
          if (result.success) {
            // Update local state
            const { tokens } = get();
            const updatedTokens = {
              ...tokens,
              [tokenData.platform]: {
                ...result.data,
                platform: tokenData.platform,
                expires_at: tokenData.expires_at,
                scope: tokenData.scope,
                refresh_token: tokenData.refresh_token, // Ensure refresh token is preserved
                is_expired: tokenData.expires_at
                  ? new Date(tokenData.expires_at) <= new Date()
                  : false,
              },
            };

            set({ tokens: updatedTokens });
            clientLogger.info(
              { platform: tokenData.platform },
              "OAuth token stored successfully"
            );
          } else {
            throw new Error(result.error);
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to store token: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isStoringToken: false });
        }
      },

      // Get OAuth token for a platform
      getToken: async (platform) => {
        try {
          set({ isLoading: true, error: null });

          const result = await getVendorOAuthToken(platform);

          if (result.success) {
            // Update local state
            const { tokens } = get();
            const updatedTokens = {
              ...tokens,
              [platform]: result.data,
            };
            set({ tokens: updatedTokens });
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to get token: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
        }
      },

      // Delete OAuth token
      deleteToken: async (platform) => {
        try {
          set({ isDeletingToken: true, error: null });

          clientLogger.info({ platform }, "Deleting OAuth token");

          const result = await deleteVendorOAuthToken(platform);

          if (result.success) {
            // Update local state
            const { tokens } = get();
            const updatedTokens = { ...tokens };
            delete updatedTokens[platform];
            set({ tokens: updatedTokens });

            clientLogger.info({ platform }, "OAuth token deleted successfully");
          } else {
            throw new Error(result.error);
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to delete token: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isDeletingToken: false });
        }
      },

      // Load all OAuth tokens
      loadAllTokens: async () => {
        try {
          set({ isLoading: true, error: null });

          const result = await getAllVendorOAuthTokens();

          if (result.success) {
            // Convert array to object keyed by platform
            const tokensObj = {};
            result.data.forEach((token) => {
              tokensObj[token.platform] = token;
            });

            set({ tokens: tokensObj });
            clientLogger.info(
              {
                tokenCount: result.data.length,
                platforms: Object.keys(tokensObj),
              },
              "Loaded all OAuth tokens"
            );
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to load tokens: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
        }
      },

      // Check if platform has valid token
      checkValidToken: async (platform) => {
        try {
          set({ isCheckingToken: true, error: null });

          const result = await hasValidOAuthToken(platform);

          if (result.success && result.hasValidToken) {
            // Also load the token details
            await get().getToken(platform);
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to check token: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, hasValidToken: false, error: errorMsg };
        } finally {
          set({ isCheckingToken: false });
        }
      },
      // Get token status for a platform
      getTokenStatus: (platform) => {
        const { tokens } = get();
        const token = tokens[platform];

        if (!token) {
          return {
            hasToken: false,
            isValid: false,
            isExpired: false,
            willExpireSoon: false,
            hasRefreshToken: false,
          };
        }

        const expiration = checkTokenExpiration(token.expires_at);

        // Check for refresh token in multiple possible locations
        const hasRefreshToken = !!(
          token.refresh_token ||
          token.refreshToken ||
          token.refresh_token_encrypted ||
          (token.tokens && token.tokens.refresh_token)
        );

        return {
          hasToken: true,
          isValid: !expiration.isExpired,
          isExpired: expiration.isExpired,
          willExpireSoon: expiration.willExpireSoon,
          expiresAt: token.expires_at,
          hasRefreshToken: hasRefreshToken,
          timeToExpiry: expiration.timeToExpiry,
          scope: token.scope,
        };
      },

      // Get all platforms with their status
      getAllPlatformStatus: () => {
        const platforms = Object.values(OAUTH_PLATFORMS);
        return platforms.map((platform) => ({
          platform,
          ...get().getTokenStatus(platform),
        }));
      },

      // Get user's OAuth tokens for specific platforms
      getUserTokens: async (platforms = Object.values(OAUTH_PLATFORMS)) => {
        try {
          set({ isLoading: true, error: null });

          clientLogger.info({ platforms }, "Getting user OAuth tokens");

          const result = await getUserOAuthTokens(platforms);

          if (result.success) {
            // Update local state with all tokens
            const { tokens } = get();
            const updatedTokens = { ...tokens };

            Object.entries(result.data).forEach(([platform, tokenData]) => {
              if (tokenData) {
                updatedTokens[platform] = tokenData;
              }
            });

            set({ tokens: updatedTokens });

            clientLogger.info(
              {
                platforms,
                foundTokens: Object.keys(result.data).filter(
                  (p) => result.data[p] !== null
                ),
                errors: result.errors,
              },
              "Retrieved user OAuth tokens"
            );
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to get user tokens: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
        }
      }, // Refresh expired tokens
      refreshToken: async (platform) => {
        try {
          set({ isLoading: true, error: null });

          clientLogger.info({ platform }, "Attempting to refresh OAuth token");

          const result = await refreshOAuthToken(platform);

          if (result.success) {
            // Update local state with refreshed token
            const { tokens } = get();
            const updatedTokens = {
              ...tokens,
              [platform]: result.data,
            };
            set({ tokens: updatedTokens });

            clientLogger.info(
              { platform },
              "OAuth token refreshed successfully"
            );
          } else {
            throw new Error(result.error);
          }

          return result;
        } catch (error) {
          const errorMsg = `Failed to refresh token: ${error.message}`;
          get().setError(errorMsg);
          return { success: false, error: errorMsg };
        } finally {
          set({ isLoading: false });
        }
      },
      // Reset store
      reset: () =>
        set({
          tokens: {},
          isLoading: false,
          isStoringToken: false,
          isDeletingToken: false,
          isCheckingToken: false,
          error: null,
          lastError: null,
          oauthState: null,
          oauthPlatform: null,
          oauthReturnUrl: null,
          isOAuthFlow: false,
          showOAuthModal: false,
          selectedPlatform: null,
        }),

      // Debug method to check store state
      debugStoreState: () => {
        const state = get();
        const persistedData =
          typeof localStorage !== "undefined"
            ? localStorage.getItem("oauth-store")
            : null;

        console.log("OAuth Store Debug:", {
          currentState: {
            oauthState: state.oauthState,
            oauthPlatform: state.oauthPlatform,
            isOAuthFlow: state.isOAuthFlow,
            hasTokens: Object.keys(state.tokens).length > 0,
          },
          persistedData: persistedData && persistedData.trim() !== '' ? (() => {
            try {
              return JSON.parse(persistedData)
            } catch (e) {
              return null
            }
          })() : null,
        });

        return {
          currentState: state,
          persistedData: persistedData && persistedData.trim() !== '' ? (() => {
            try {
              return JSON.parse(persistedData)
            } catch (e) {
              return null
            }
          })() : null,
        };
      },
    }),
    {
      name: "oauth-store",
      // Only persist non-sensitive data
      partialize: (state) => ({
        tokens: Object.fromEntries(
          Object.entries(state.tokens).map(([platform, token]) => [
            platform,
            {
              id: token.id,
              platform: token.platform,
              expires_at: token.expires_at,
              scope: token.scope,
              token_type: token.token_type,
              is_expired: token.is_expired,
              created_at: token.created_at,
              updated_at: token.updated_at,
              // NOTE: access_token and refresh_token are NOT persisted for security
            },
          ])
        ),
        lastError: state.lastError,
        // Persist OAuth flow state for callback validation
        oauthState: state.oauthState,
        oauthPlatform: state.oauthPlatform,
        oauthReturnUrl: state.oauthReturnUrl,
        isOAuthFlow: state.isOAuthFlow,
      }),
      // Add storage event listener to handle cross-tab communication
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Restore OAuth flow state after rehydration
          // console.log('OAuth store rehydrated with state:', {
          //   hasOAuthState: !!state.oauthState,
          //   platform: state.oauthPlatform,
          //   isFlow: state.isOAuthFlow
          // })
        }
      },
    }
  )
);

export default useOAuthStore;
