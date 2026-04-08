"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import {
  profileService,
  clearProfileCache,
} from "@/lib/services/shared/profile-service";
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";

const OTP_EXPIRY_MINUTES = 10;
const DEFAULT_POST_AUTH_REDIRECT = "/";

function sanitizeRedirectPath(target, fallback = DEFAULT_POST_AUTH_REDIRECT) {
  if (!target || typeof target !== "string") return fallback;

  const trimmedTarget = target.trim();
  if (!trimmedTarget) return fallback;

  // Allow only in-app relative paths to prevent open redirects.
  if (trimmedTarget.startsWith("/") && !trimmedTarget.startsWith("//")) {
    return trimmedTarget;
  }

  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(trimmedTarget, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      // Fall through to fallback.
    }
  }

  return fallback;
}

// Track profile loading to prevent duplicate requests
let profileLoadPromise = null;
let lastLoadedUserId = null;

const useAuthStore = create((set, get) => ({
  // Core state
  user: null,
  session: null,
  profile: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,

  // Initialization state (REQUIRED FOR NOTIFICATION SERVICE)
  hasInitialized: false,
  isInitializing: false,

  // OTP state
  otp: {
    isSent: false,
    type: null,
    identifier: null,
    error: null,
    isVerifying: false,
    sentAt: null,
  },

  // Modal state
  showLoginModal: false,
  // Redirect URL to return to after auth
  redirectUrl: null,

  // Actions
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  setShowLoginModal: (show) => set({ showLoginModal: show }),
  setRedirectUrl: (url) => set({ redirectUrl: url }),

  // Check if OTP is expired
  isOtpExpired: () => {
    const { otp } = get();
    if (!otp.sentAt) return true;

    const now = new Date().getTime();
    const sentTime = new Date(otp.sentAt).getTime();
    const elapsedMinutes = (now - sentTime) / (1000 * 60);

    return elapsedMinutes >= OTP_EXPIRY_MINUTES;
  },

  // Get remaining OTP time in seconds
  getRemainingOtpTime: () => {
    const { otp } = get();
    if (!otp.sentAt) return 0;

    const now = new Date().getTime();
    const sentTime = new Date(otp.sentAt).getTime();
    const elapsedSeconds = (now - sentTime) / 1000;
    const remainingSeconds = OTP_EXPIRY_MINUTES * 60 - elapsedSeconds;

    return Math.max(0, Math.floor(remainingSeconds));
  },

  // Initialize auth (optimized for immediate loading)
  initializeAuth: async () => {
    // Prevent multiple initializations
    if (get().isInitializing || get().hasInitialized) {
      return;
    }

    set({ isInitializing: true });

    // Setup auth state listener first (synchronous)
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session) {
        const previousUser = get().user;
        const wasGuest = !previousUser;

        set({
          user: session.user,
          session,
          isAuthenticated: true,
        });

        // Load profile async (non-blocking)
        get()
          .loadProfile(session.user.id)
          .catch((err) => console.error("Profile load error:", err));

        // 📡 Emit events
        authEventBus.emit(AUTH_EVENTS.SIGNED_IN, {
          user: session.user,
          session,
          wasGuest,
          previousUser,
        });

        if (wasGuest) {
          authEventBus.emit(AUTH_EVENTS.GUEST_TO_AUTHENTICATED, {
            user: session.user,
            session,
          });
        }
      } else if (event === "SIGNED_OUT") {
        const previousUser = get().user;

        set({
          user: null,
          session: null,
          profile: null,
          isAuthenticated: false,
        });

        authEventBus.emit(AUTH_EVENTS.SIGNED_OUT, { previousUser });
        authEventBus.emit(AUTH_EVENTS.AUTHENTICATED_TO_GUEST, { previousUser });
      } else if (event === "TOKEN_REFRESHED" && session) {
        set({ session });
        authEventBus.emit(AUTH_EVENTS.SESSION_REFRESHED, {
          session,
          user: session.user,
        });
      }
    });

    // Get initial session (fast, from local storage)
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) throw error;

      if (session) {
        set({
          user: session.user,
          session,
          isAuthenticated: true,
        });

        // Load profile async (non-blocking)
        get()
          .loadProfile(session.user.id)
          .catch((err) => console.error("Profile load error:", err));
      }

      // Mark as initialized immediately
      set({
        hasInitialized: true,
        isInitializing: false,
      });

      // 📡 Emit initialization complete
      authEventBus.emit(AUTH_EVENTS.INITIALIZATION_COMPLETE, {
        user: session?.user || null,
        isAuthenticated: !!session,
      });
    } catch (error) {
      console.error("Auth init error:", error);
      set({
        error: error.message,
        hasInitialized: true, // Still mark as initialized to prevent hanging
        isInitializing: false,
      });
    }
  },

  // Load profile (with deduplication)
  loadProfile: async (userId, forceRefresh = false) => {
    // If same user and already loading, return existing promise
    if (!forceRefresh && userId === lastLoadedUserId && profileLoadPromise) {
      return profileLoadPromise;
    }

    // If force refresh, clear caches
    if (forceRefresh) {
      clearProfileCache(userId);
    }

    lastLoadedUserId = userId;

    profileLoadPromise = (async () => {
      try {
        const result = await profileService.getProfile(userId);
        if (result.data) {
          set({ profile: result.data });

          // 📡 Emit profile loaded event
          authEventBus.emit(AUTH_EVENTS.PROFILE_LOADED, {
            userId,
            profile: result.data,
          });
        }
        return result;
      } catch (error) {
        console.error("Profile load error:", error);
        return { error: error.message };
      } finally {
        profileLoadPromise = null;
      }
    })();

    return profileLoadPromise;
  },

  // Send Email OTP
  sendEmailOtp: async (email) => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return { success: false, error: "Valid email required" };
    }

    set({ isLoading: true, otp: { ...get().otp, error: null } });

    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      });

      if (error) throw error;

      set({
        isLoading: false,
        otp: {
          isSent: true,
          type: "email",
          identifier: email,
          error: null,
          isVerifying: false,
          sentAt: new Date().toISOString(),
        },
      });

      return { success: true, data };
    } catch (error) {
      set({
        isLoading: false,
        otp: { ...get().otp, error: error.message, isSent: false },
      });
      return { success: false, error: error.message };
    }
  },

  // Send Phone OTP (SMS)
  sendPhoneOtp: async (phone, channel = "sms") => {
    if (!phone || !/^\+[1-9]\d{1,14}$/.test(phone)) {
      return {
        success: false,
        error: "Valid phone number required (E.164 format: +1234567890)",
      };
    }

    set({ isLoading: true, otp: { ...get().otp, error: null } });

    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        phone,
        options: {
          shouldCreateUser: true,
          channel,
        },
      });

      if (error) throw error;

      set({
        isLoading: false,
        otp: {
          isSent: true,
          type: "sms",
          identifier: phone,
          error: null,
          isVerifying: false,
          sentAt: new Date().toISOString(),
        },
      });

      return { success: true, data };
    } catch (error) {
      set({
        isLoading: false,
        otp: { ...get().otp, error: error.message, isSent: false },
      });
      return { success: false, error: error.message };
    }
  },

  // Verify OTP
  verifyOtp: async (token) => {
    if (!token || token.length < 4) {
      return { success: false, error: "Valid OTP required" };
    }

    const { otp } = get();
    if (!otp.type || !otp.identifier) {
      return { success: false, error: "No OTP session found" };
    }

    if (get().isOtpExpired()) {
      set({
        otp: { ...otp, error: "OTP has expired. Please request a new one." },
      });
      return {
        success: false,
        error: "OTP has expired. Please request a new one.",
      };
    }

    set({ isLoading: true, otp: { ...otp, error: null, isVerifying: true } });

    try {
      const verifyPayload = {
        token,
        type: otp.type === "sms" ? "sms" : "email",
      };

      if (otp.type === "email") {
        verifyPayload.email = otp.identifier;
      } else if (otp.type === "sms") {
        verifyPayload.phone = otp.identifier;
      }

      const { data, error } = await supabase.auth.verifyOtp(verifyPayload);

      if (error) throw error;

      set({
        isLoading: false,
        otp: {
          isSent: false,
          type: null,
          identifier: null,
          error: null,
          isVerifying: false,
          sentAt: null,
        },
      });

      return { success: true, data };
    } catch (error) {
      set({
        isLoading: false,
        otp: { ...get().otp, error: error.message, isVerifying: false },
      });
      return { success: false, error: error.message };
    }
  },

  // Resend OTP
  resendOtp: async () => {
    const { otp } = get();

    if (!otp.identifier || !otp.type) {
      return { success: false, error: "No active OTP session" };
    }

    if (otp.type === "email") {
      return await get().sendEmailOtp(otp.identifier);
    } else if (otp.type === "sms") {
      return await get().sendPhoneOtp(otp.identifier);
    }

    return { success: false, error: "Invalid OTP type" };
  },

  // Reset OTP state
  resetOtpState: () => {
    set({
      otp: {
        isSent: false,
        type: null,
        identifier: null,
        error: null,
        isVerifying: false,
        sentAt: null,
      },
    });
  },

  // Sign out
  signOut: async () => {
    try {
      await supabase.auth.signOut();
      set({
        user: null,
        session: null,
        profile: null,
        isAuthenticated: false,
        error: null,
        otp: {
          isSent: false,
          type: null,
          identifier: null,
          error: null,
          isVerifying: false,
          sentAt: null,
        },
      });
      return { success: true };
    } catch (error) {
      console.error("Sign out error:", error);
      return { success: false, error: error.message };
    }
  },

  // Refresh profile (clears cache and reloads)
  refreshProfile: async () => {
    const { user } = get();
    if (!user?.id) return { success: false, error: "No user logged in" };

    // Clear cache and force reload
    clearProfileCache(user.id);
    lastLoadedUserId = null;
    profileLoadPromise = null;

    return get().loadProfile(user.id, true);
  },

  // OAuth Sign In
  signInWithProvider: async (provider, options = {}) => {
    try {
      const { redirectPath } = options;
      const state = get();

      const currentPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}${window.location.hash}`
          : DEFAULT_POST_AUTH_REDIRECT;

      const postAuthRedirectPath = sanitizeRedirectPath(
        redirectPath || state.redirectUrl || currentPath,
        DEFAULT_POST_AUTH_REDIRECT,
      );

      const callbackUrl =
        typeof window !== "undefined"
          ? new URL("/auth/callback", window.location.origin)
          : null;

      if (callbackUrl) {
        callbackUrl.searchParams.set("redirectTo", postAuthRedirectPath);
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl
            ? callbackUrl.toString()
            : `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
}));

export default useAuthStore;
