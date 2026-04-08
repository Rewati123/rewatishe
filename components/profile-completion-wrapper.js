"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import useProfileCompletionStore from "@/stores/profileCompletionStore";
import BasicProfileInfoModal from "./basic-profile-info-modal";
import { profileCompletionService } from "@/lib/services/shared/profile-completion-service";
import { PROFILE_COMPLETION } from "@/lib/constants";

export default function ProfileCompletionWrapper({ children }) {
  const [initialized, setInitialized] = useState(false);
  const checkInProgressRef = useRef(false);
  const lastCheckedUserIdRef = useRef(null);
  const router = useRouter();

  const { user, profile, isAuthenticated } = useAuthStore();

  const {
    showBasicProfileModal,
    shouldShowBasicProfileModal,
    setShowBasicProfileModal,
    setProfileCompletionScore,
    setError,
    resetCompletionStatus,
    forceShowModal,
  } = useProfileCompletionStore();

  // Developer helper function (available in console as window.profileModalDebug)
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.profileModalDebug = {
        checkProfileCompletion: async () => {
          if (!user || !profile) {
            // console.log("❌ No user or profile available");
            return { error: "No user or profile" };
          }

          // console.log("🔄 Running profile completion check...");
          const completionCheck =
            await profileCompletionService.checkBasicProfileCompletion(
              user.id,
              profile
            );
          // console.log("📊 Service check result:", completionCheck);

          const shouldShow = shouldShowBasicProfileModal(
            profile,
            completionCheck.completionScore
          );
          // console.log("🎯 Should show modal:", shouldShow);

          return {
            profile: {
              full_name: profile.full_name,
              avatar_url: profile.avatar_url,
              bio: profile.bio,
              role: profile.role,
              profile_completion_percentage:
                profile.profile_completion_percentage,
            },
            completionCheck,
            shouldShow,
          };
        },
        forceShowModal: () => {
          // console.log("🚀 Force showing modal");
          forceShowModal();
        },
        resetStatus: () => {
          // console.log("🔄 Resetting completion status");
          resetCompletionStatus();
        },
        clearStorage: () => {
          // console.log("🧹 Clearing localStorage and refreshing");
          localStorage.removeItem("profile-completion-storage");
          router.refresh();
        },
        quickFix: () => {
          // console.log("⚡ Quick fix: Clearing storage and forcing modal");
          localStorage.removeItem("profile-completion-storage");
          resetCompletionStatus();
          forceShowModal();
        },
        currentState: () => ({
          showBasicProfileModal,
          initialized,
          user: !!user,
          profile: !!profile,
          isAuthenticated,
          isVerified: profile?.is_verified,
          localStorage: (() => {
            try {
              const storage = localStorage.getItem(
                "profile-completion-storage"
              );
              if (storage && storage.trim() !== "") {
                try {
                  return JSON.parse(storage);
                } catch (parseError) {
                  console.warn(
                    "Failed to parse profile completion storage, clearing data:",
                    parseError
                  );
                  localStorage.removeItem("profile-completion-storage");
                  return {};
                }
              }
              return {};
            } catch (e) {
              console.warn("Error accessing profile completion storage:", e);
              return {};
            }
          })(),
        }),
      };
    }
  }, [
    user,
    profile,
    isAuthenticated,
    shouldShowBasicProfileModal,
    forceShowModal,
    resetCompletionStatus,
    showBasicProfileModal,
    initialized,
  ]);

  // Check if we should show the basic profile modal
  useEffect(() => {
    const checkProfileCompletion = async () => {
      // Don't check if:
      // - Not authenticated
      // - No user or profile
      // - Already initialized for this user
      // - Check already in progress
      if (!isAuthenticated || !user || !profile) {
        return;
      }

      // Prevent duplicate checks for the same user
      if (checkInProgressRef.current) {
        return;
      }

      // Skip if already initialized for this user
      if (initialized && lastCheckedUserIdRef.current === user.id) {
        return;
      }

      // Only check if gender verification is complete
      const isGenderVerified = profile.is_verified === true;

      if (!isGenderVerified) {
        return; // Gender verification takes priority
      }

      // Mark check as in progress
      checkInProgressRef.current = true;
      lastCheckedUserIdRef.current = user.id;

      try {
        const completionCheck =
          await profileCompletionService.checkBasicProfileCompletion(
            user.id,
            profile
          );

        setProfileCompletionScore(completionCheck.completionScore);

        if (completionCheck.error) {
          setError(completionCheck.error);
        }

        // If the service says we should show the modal but fields are missing,
        // ensure the completion status is reset
        if (
          completionCheck.shouldShow &&
          completionCheck.missingFields?.length > 0
        ) {
          resetCompletionStatus();
        }

        // Use the store's logic to determine if modal should show
        const shouldShow = shouldShowBasicProfileModal(
          profile,
          completionCheck.completionScore
        );

        if (shouldShow) {
          setShowBasicProfileModal(true);
        } else {
          // Ensure modal is closed if it shouldn't show
          setShowBasicProfileModal(false);
        }

        setInitialized(true);
      } catch (error) {
        setError("Failed to check profile completion");
        setInitialized(true);
      } finally {
        checkInProgressRef.current = false;
      }
    };

    checkProfileCompletion();
  }, [
    isAuthenticated,
    user?.id, // Use user.id instead of full user object
    profile?.is_verified, // Only re-check when verification status changes
    initialized,
    shouldShowBasicProfileModal,
    setShowBasicProfileModal,
    setProfileCompletionScore,
    setError,
    resetCompletionStatus,
  ]);

  // Reset initialization when user changes
  useEffect(() => {
    setInitialized(false);
  }, [user?.id]);

  const handleModalClose = () => {
    setShowBasicProfileModal(false);
  };
  return (
    <>
      {children}

      {/* Basic Profile Info Modal */}
      {showBasicProfileModal && user && (
        <BasicProfileInfoModal
          isOpen={showBasicProfileModal}
          onClose={handleModalClose}
          userId={user.id}
        />
      )}
    </>
  );
}
