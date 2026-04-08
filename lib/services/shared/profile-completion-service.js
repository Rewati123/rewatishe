/**
 * Profile Completion Service
 * Handles profile completion checking and modal triggering logic
 */

import { profileService } from "./profile-service";
import { PROFILE_COMPLETION } from "@/lib/constants";

export const profileCompletionService = {
  /**
   * Check if user should see basic profile modal
   * @param {string} userId - User ID
   * @param {Object} profile - User profile object
   * @returns {Object} Decision and completion score
   */ async checkBasicProfileCompletion(userId, profile) {
    try {
      // console.log('🔄 Checking profile completion for user:', userId)

      // Get profile completion score from Supabase
      const scoreResult = await profileService.getProfileCompletionScore(
        userId
      );

      // console.log('📊 Profile completion score result:', {
      //   scoreResult,
      //   hasError: !!scoreResult.error,
      //   scoreData: scoreResult.data
      // })

      if (scoreResult.error) {
        // console.error('Error fetching completion score:', scoreResult.error)
        // Default to showing modal if we can't get score
        return {
          shouldShow: true,
          completionScore: 0,
          reason: "Unable to fetch completion score",
          error: scoreResult.error,
        };
      }

      const completionScore = scoreResult.data || 0;

      //console.log('✅ Profile completion score:', completionScore, 'Threshold:', PROFILE_COMPLETION.MINIMUM_THRESHOLD)

      // Don't show if score is above threshold
      if (completionScore >= PROFILE_COMPLETION.MINIMUM_THRESHOLD) {
        return {
          shouldShow: false,
          completionScore,
          reason: "Profile completion score above threshold",
        };
      } // Check if basic info fields are missing
      const isBasicComplete = profileService.isBasicProfileComplete(profile);

      // console.log('🔍 Basic profile complete check:', {
      //   isBasicComplete,
      //   profile: profile ? {
      //     full_name: !!profile.full_name?.trim(),
      //     avatar_url: !!profile.avatar_url?.trim(),
      //     bio: !!profile.bio?.trim(),
      //     role: !!profile.role
      //   } : 'No profile'
      // })

      // Always show modal if basic fields are missing, regardless of completion score
      if (!isBasicComplete) {
        // Determine which fields are missing
        const missingFields = this.getMissingBasicFields(profile);

        console.log("📝 Missing fields:", missingFields);

        return {
          shouldShow: true,
          completionScore,
          missingFields,
          reason: `Missing basic profile fields: ${missingFields.join(", ")}`,
        };
      }

      if (isBasicComplete) {
        return {
          shouldShow: false,
          completionScore,
          reason: "Basic profile info is complete",
        };
      }
    } catch (error) {
      // console.error('Error checking profile completion:', error)
      return {
        shouldShow: true,
        completionScore: 0,
        reason: "Error checking profile completion",
        error: error.message,
      };
    }
  },

  /**
   * Get list of missing basic profile fields
   * @param {Object} profile - User profile object
   * @returns {Array} Array of missing field names
   */
  getMissingBasicFields(profile) {
    const missingFields = [];

    if (!profile) {
      return PROFILE_COMPLETION.BASIC_INFO_FIELDS;
    }

    if (!profile.full_name || profile.full_name.trim() === "") {
      missingFields.push("full_name");
    }

    if (!profile.avatar_url || profile.avatar_url.trim() === "") {
      missingFields.push("avatar_url");
    }

    if (!profile.bio || profile.bio.trim() === "") {
      missingFields.push("bio");
    }

    if (!profile.role || profile.role === "") {
      missingFields.push("role");
    }

    return missingFields;
  },

  /**
   * Check after login if modals should be triggered
   * @param {string} userId - User ID
   * @param {Object} profile - User profile object
   * @param {boolean} isGenderVerified - Whether gender verification is complete
   * @returns {Object} Modal decisions
   */
  async checkPostLoginModals(userId, profile, isGenderVerified) {
    try {
      // First priority: Gender verification (already handled)
      if (!isGenderVerified) {
        return {
          showGenderModal: true,
          showBasicProfileModal: false,
          reason: "Gender verification required first",
        };
      }

      // Second priority: Basic profile completion
      const basicProfileCheck = await this.checkBasicProfileCompletion(
        userId,
        profile
      );

      return {
        showGenderModal: false,
        showBasicProfileModal: basicProfileCheck.shouldShow,
        completionScore: basicProfileCheck.completionScore,
        missingFields: basicProfileCheck.missingFields,
        reason: basicProfileCheck.reason,
      };
    } catch (error) {
      console.error("Error checking post-login modals:", error);
      return {
        showGenderModal: false,
        showBasicProfileModal: false,
        error: error.message,
      };
    }
  },
};

export default profileCompletionService;
