import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PROFILE_COMPLETION } from "@/lib/constants";

const useProfileCompletionStore = create(
  persist(
    (set, get) => ({
      // State for basic profile info modal
      showBasicProfileModal: false,
      isBasicProfileCompleted: false,
      isBasicProfileSkipped: false,
      isLoading: false,
      error: null,

      // Profile completion data
      profileCompletionScore: null,

      // Actions
      setShowBasicProfileModal: (show) => set({ showBasicProfileModal: show }),

      setBasicProfileCompleted: (completed) =>
        set({
          isBasicProfileCompleted: completed,
          showBasicProfileModal: false,
        }),

      setBasicProfileSkipped: (skipped) =>
        set({
          isBasicProfileSkipped: skipped,
          showBasicProfileModal: false,
        }),

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      setProfileCompletionScore: (score) =>
        set({ profileCompletionScore: score }), // Check if user should see the basic profile modal
      shouldShowBasicProfileModal: (profile, completionScore) => {
        const { isBasicProfileCompleted, isBasicProfileSkipped } = get();

        console.log("🔍 Store Modal Logic Check:", {
          completionScore,
          threshold: PROFILE_COMPLETION.MINIMUM_THRESHOLD,
          isBasicProfileCompleted,
          isBasicProfileSkipped,
          profile: profile
            ? {
                full_name: !!profile.full_name?.trim(),
                avatar_url: !!profile.avatar_url?.trim(),
                bio: !!profile.bio?.trim(),
                role: !!profile.role,
              }
            : null,
        });

        // Check if profile is actually complete first
        const hasFullName =
          profile?.full_name && profile.full_name.trim() !== "";
        const hasAvatarUrl =
          profile?.avatar_url && profile.avatar_url.trim() !== "";
        const hasBio = profile?.bio && profile.bio.trim() !== "";
        const hasRole = profile?.role && profile.role !== "";

        const isActuallyComplete =
          hasFullName && hasAvatarUrl && hasBio && hasRole;

        // If profile is incomplete but marked as completed, reset the completion status
        if (!isActuallyComplete && isBasicProfileCompleted) {
          console.log(
            "🔄 Profile is incomplete but marked as completed - resetting status"
          );
          set({
            isBasicProfileCompleted: false,
            isBasicProfileSkipped: false,
          });
          // Return true to show modal since profile is incomplete
          return true;
        }

        // If profile is incomplete but marked as skipped, reset the skipped status
        if (!isActuallyComplete && isBasicProfileSkipped) {
          console.log(
            "🔄 Profile is incomplete but marked as skipped - resetting status"
          );
          set({
            isBasicProfileCompleted: false,
            isBasicProfileSkipped: false,
          });
          // Return true to show modal since profile is incomplete
          return true;
        }

        // Don't show if already completed or skipped (and profile is actually complete)
        if (
          (isBasicProfileCompleted || isBasicProfileSkipped) &&
          isActuallyComplete
        ) {
          console.log(
            "❌ Modal blocked: Already completed or skipped and profile is complete"
          );
          return false;
        }
        // Don't show if completion score is above minimum threshold
        if (completionScore >= PROFILE_COMPLETION.MINIMUM_THRESHOLD) {
          console.log("❌ Modal blocked: Completion score above threshold", {
            score: completionScore,
            threshold: PROFILE_COMPLETION.MINIMUM_THRESHOLD,
          });
          // Ensure modal is closed if score is above threshold
          set({ showBasicProfileModal: false });
          return false;
        }

        // Check if any basic info fields are missing
        if (!profile) {
          console.log("✅ Modal should show: No profile data");
          return true;
        }

        const shouldShow = !isActuallyComplete;

        console.log(
          shouldShow
            ? "✅ Modal should show: Missing required fields"
            : "❌ Modal blocked: All fields complete",
          {
            hasFullName,
            hasAvatarUrl,
            hasBio,
            hasRole,
            shouldShow,
          }
        );

        // Show modal if any required field is missing
        return shouldShow;
      },

      // Reset state
      reset: () =>
        set({
          showBasicProfileModal: false,
          isLoading: false,
          error: null,
          profileCompletionScore: null,
        }),
      // Reset completion status (for testing or re-trigger)
      resetCompletionStatus: () =>
        set({
          isBasicProfileCompleted: false,
          isBasicProfileSkipped: false,
          showBasicProfileModal: false,
        }),

      // Force show modal (for testing)
      forceShowModal: () =>
        set({
          isBasicProfileCompleted: false,
          isBasicProfileSkipped: false,
          showBasicProfileModal: true,
        }),
    }),
    {
      name: "profile-completion-storage",
      partialize: (state) => ({
        isBasicProfileCompleted: state.isBasicProfileCompleted,
        isBasicProfileSkipped: state.isBasicProfileSkipped,
      }),
    }
  )
);

export default useProfileCompletionStore;
