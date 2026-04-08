"use client";

import { useEffect, useMemo } from "react";
import useAuthStore from "@/stores/authStore";

/**
 * Custom hook for authentication
 * Simplified to work with the streamlined authStore
 */
export const useAuth = () => {
  // Use atomic selectors for better performance
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const error = useAuthStore((state) => state.error);

  // OTP state
  const otp = useAuthStore((state) => state.otp);

  // Actions
  const sendEmailOtp = useAuthStore((state) => state.sendEmailOtp);
  const sendPhoneOtp = useAuthStore((state) => state.sendPhoneOtp);
  const verifyOtp = useAuthStore((state) => state.verifyOtp);
  const resendOtp = useAuthStore((state) => state.resendOtp);
  const resetOtpState = useAuthStore((state) => state.resetOtpState);
  const signOut = useAuthStore((state) => state.signOut);
  const signInWithProvider = useAuthStore((state) => state.signInWithProvider);
  const loadProfile = useAuthStore((state) => state.loadProfile);
  const isOtpExpired = useAuthStore((state) => state.isOtpExpired);
  const getRemainingOtpTime = useAuthStore(
    (state) => state.getRemainingOtpTime
  );
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  // Memoize auth state to prevent unnecessary re-renders
  const authState = useMemo(
    () => ({
      user,
      session,
      profile,
      isLoading,
      isAuthenticated,
      error,
    }),
    [user, session, profile, isLoading, isAuthenticated, error]
  );

  // Memoize OTP state
  const otpState = useMemo(
    () => ({
      isOtpSent: otp.isSent,
      otpType: otp.type,
      otpIdentifier: otp.identifier,
      otpError: otp.error,
      isOtpVerifying: otp.isVerifying,
    }),
    [otp]
  );

  // Initialize auth on mount (only once)
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Auto-load profile when authenticated but profile is missing
  useEffect(() => {
    if (isAuthenticated && user && !profile && !isLoading) {
      loadProfile(user.id);
    }
  }, [isAuthenticated, user, profile, isLoading, loadProfile]);

  return {
    // Auth state
    ...authState,

    // OTP state
    ...otpState,

    // Verification helpers
    needsVerification:
      profile && (!profile.is_verified || profile.gender !== true),
    isVerified: profile?.is_verified && profile?.gender === true,

    // OTP actions
    sendEmailOtp,
    sendPhoneOtp,
    verifyOtp,
    resendOtp,
    resetOtpState,
    isOtpExpired,
    getRemainingOtpTime,

    // Auth actions
    signOut,
    signInWithGoogle: () => signInWithProvider("google"),
    signInWithFacebook: () => signInWithProvider("facebook"),
    signInWithGitHub: () => signInWithProvider("github"),
    loadProfile,

    // Utility
    refreshProfile: (userId) => loadProfile(userId || user?.id),
  };
};
