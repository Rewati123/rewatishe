/**
 * Optimized Profile Service
 * Simplified, race-condition safe, and performance-focused
 * With in-memory caching and request deduplication
 */

import { supabase } from "@/lib/supabase";

// Helper to standardize responses
const createResponse = (data = null, error = null) => ({
  data,
  error,
  success: !error,
});

// ============= CACHING & DEDUPLICATION =============
const CACHE_TTL = 30000; // 30 seconds cache TTL
const profileCache = new Map();
const completionScoreCache = new Map();
const pendingRequests = new Map();

/**
 * Get cached data if still valid
 */
const getCached = (cache, key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  cache.delete(key);
  return null;
};

/**
 * Set cache with timestamp
 */
const setCache = (cache, key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

/**
 * Deduplicate concurrent requests
 */
const deduplicateRequest = async (key, requestFn) => {
  // Return existing pending request if one exists
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  // Create new request promise
  const promise = requestFn().finally(() => {
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
};

/**
 * Clear cache for a specific user (call after profile updates)
 */
export const clearProfileCache = (userId) => {
  if (userId) {
    profileCache.delete(userId);
    completionScoreCache.delete(userId);
  } else {
    profileCache.clear();
    completionScoreCache.clear();
  }
};

export const profileService = {
  // ============= CORE PROFILE OPERATIONS =============

  async getProfile(userId) {
    if (!userId) return createResponse(null, "User ID required");

    // Check cache first
    const cached = getCached(profileCache, userId);
    if (cached) {
      return createResponse(cached);
    }

    // Deduplicate concurrent requests
    return deduplicateRequest(`profile-${userId}`, async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();

        if (!error && data) {
          setCache(profileCache, userId, data);
        }

        return createResponse(data, error?.message);
      } catch (error) {
        return createResponse(null, error.message);
      }
    });
  },

  async getCompleteProfile(userId) {
    try {
      const [profile, experiences, education, skills] =
        await Promise.allSettled([
          supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
          supabase
            .from("user_experiences")
            .select("*")
            .eq("user_id", userId)
            .order("is_current", { ascending: false })
            .order("start_year", { ascending: false }),
          supabase
            .from("user_education")
            .select("*")
            .eq("user_id", userId)
            .order("end_year", { ascending: false }),
          supabase
            .from("user_skills")
            .select("*")
            .eq("user_id", userId)
            .order("endorsements_count", { ascending: false }),
        ]);

      if (profile.status === "rejected") {
        throw new Error(profile.reason?.message || "Failed to fetch profile");
      }

      return createResponse({
        profile: profile.value?.data || null,
        experiences:
          experiences.status === "fulfilled"
            ? experiences.value?.data || []
            : [],
        education:
          education.status === "fulfilled" ? education.value?.data || [] : [],
        skills: skills.status === "fulfilled" ? skills.value?.data || [] : [],
      });
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async updateProfile(userId, updates) {
    try {
      // Clear cache before update
      clearProfileCache(userId);

      const { data, error } = await supabase
        .from("profiles")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .select()
        .single();

      // Update cache with new data if successful
      if (!error && data) {
        setCache(profileCache, userId, data);
      }

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async upsertProfile(userId, profileData) {
    try {
      // Clear cache before upsert
      clearProfileCache(userId);

      const { data, error } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          ...profileData,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      // Update cache with new data if successful
      if (!error && data) {
        setCache(profileCache, userId, data);
      }

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= AVATARS & MEDIA =============

  async uploadImage(userId, file, type = "avatar") {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}/${type}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-avatars")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-avatars").getPublicUrl(fileName);

      const field = type === "cover" ? "cover_url" : "avatar_url";

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ [field]: publicUrl })
        .eq("id", userId);

      if (updateError) throw updateError;

      return createResponse({ [field]: publicUrl });
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= CONNECTIONS =============

  async followUser(senderId, receiverId) {
    try {
      // Check existing follow
      const { data: existing } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", senderId)
        .eq("following_id", receiverId)
        .maybeSingle();

      if (existing) {
        return createResponse(null, "Already following");
      }

      const { data, error } = await supabase
        .from("follows")
        .insert({
          follower_id: senderId,
          following_id: receiverId,
          status: "active",
        })
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async unfollowUser(senderId, receiverId) {
    try {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", senderId)
        .eq("following_id", receiverId);

      return createResponse(null, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async getConnections(userId) {
    try {
      const { data, error } = await supabase
        .from("connections")
        .select("*, sender:sender_id(*), receiver:receiver_id(*)")
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .eq("status", "accepted");

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  // ============= EXPERIENCES =============

  async addExperience(userId, experience) {
    try {
      const { data, error } = await supabase
        .from("user_experiences")
        .insert({ user_id: userId, ...experience })
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async updateExperience(experienceId, updates) {
    try {
      const { data, error } = await supabase
        .from("user_experiences")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", experienceId)
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async deleteExperience(experienceId) {
    try {
      const { error } = await supabase
        .from("user_experiences")
        .delete()
        .eq("id", experienceId);

      return createResponse(null, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= EDUCATION =============

  async addEducation(userId, education) {
    try {
      const { data, error } = await supabase
        .from("user_education")
        .insert({ user_id: userId, ...education })
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async updateEducation(educationId, updates) {
    try {
      const { data, error } = await supabase
        .from("user_education")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", educationId)
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async deleteEducation(educationId) {
    try {
      const { error } = await supabase
        .from("user_education")
        .delete()
        .eq("id", educationId);

      return createResponse(null, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= SKILLS =============

  async addSkill(userId, skill) {
    try {
      const { data, error } = await supabase
        .from("user_skills")
        .insert({ user_id: userId, ...skill })
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async deleteSkill(skillId) {
    try {
      const { error } = await supabase
        .from("user_skills")
        .delete()
        .eq("id", skillId);

      return createResponse(null, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= USER DISCOVERY =============

  async getAllProfiles(excludeUserId = null, filters = {}) {
    try {
      let query = supabase.from("profiles").select("*");

      if (excludeUserId) query = query.neq("id", excludeUserId);
      if (filters.roles?.length) query = query.in("role", filters.roles);
      if (typeof filters.gender === "boolean")
        query = query.eq("gender", filters.gender);
      if (filters.is_verified) query = query.eq("is_verified", true);
      if (filters.onlyActive !== false) query = query.eq("is_active", true);

      // Pagination
      if (
        typeof filters.page === "number" &&
        typeof filters.limit === "number"
      ) {
        const from = filters.page * filters.limit;
        const to = from + filters.limit - 1;
        query = query.range(from, to);
      }

      query = query.order("created_at", { ascending: false });

      const { data, error } = await query;

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async searchUsers(query, filters = {}, limit = 20) {
    try {
      let queryBuilder = supabase
        .from("profiles")
        .select(
          "id, username, full_name, avatar_url, occupation, business_name, bio, is_verified, follower_count"
        )
        .eq("is_active", true);

      if (query?.trim()) {
        const term = `%${query.trim()}%`;
        queryBuilder = queryBuilder.or(
          `username.ilike.${term},full_name.ilike.${term},business_name.ilike.${term}`
        );
      }

      if (filters.verified) queryBuilder = queryBuilder.eq("is_verified", true);
      if (filters.location)
        queryBuilder = queryBuilder.ilike("location", `%${filters.location}%`);

      const sortMap = {
        followers: ["follower_count", false],
        newest: ["created_at", false],
        name: ["full_name", true],
      };

      const [field, asc] = sortMap[filters.sortBy] || ["created_at", false];
      queryBuilder = queryBuilder.order(field, { ascending: asc });

      const { data, error } = await queryBuilder.limit(limit);

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  // ============= VERIFICATION =============

  async checkVerificationStatus(userId) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "is_verified, gender, verification_attempts, last_verification_attempt"
        )
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;

      return createResponse({
        needsVerification: !data?.is_verified,
        isVerified: data?.is_verified || false,
        gender: data?.gender,
        verificationAttempts: data?.verification_attempts || 0,
        lastAttempt: data?.last_verification_attempt,
      });
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async updateVerificationStatus(userId, verificationData) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          is_verified: verificationData.isVerified,
          gender: verificationData.gender,
          verification_attempts: verificationData.attempts || 0,
          last_verification_attempt: new Date().toISOString(),
        })
        .eq("id", userId)
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= UTILITIES =============

  async recordProfileView(profileUserId, viewerUserId = null) {
    try {
      await supabase.from("profile_views").insert({
        profile_user_id: profileUserId,
        viewer_user_id: viewerUserId,
      });
      return createResponse(null);
    } catch (error) {
      // Silent fail for analytics
      return createResponse(null);
    }
  },

  async getProfileCompletionScore(userId) {
    if (!userId) return createResponse(0, "User ID required");

    // Check cache first
    const cached = getCached(completionScoreCache, userId);
    if (cached !== null) {
      return createResponse(cached);
    }

    // Deduplicate concurrent requests
    return deduplicateRequest(`completion-${userId}`, async () => {
      try {
        const { data, error } = await supabase.rpc(
          "calculate_profile_completion",
          { profile_id: userId }
        );

        if (error) {
          // If RPC function doesn't exist, return 0
          if (
            error.message?.includes("function") ||
            error.message?.includes("does not exist")
          ) {
            return createResponse(0);
          }
          throw error;
        }

        const score = data || 0;
        setCache(completionScoreCache, userId, score);
        return createResponse(score);
      } catch (error) {
        return createResponse(0, error.message);
      }
    });
  },

  isBasicProfileComplete(profile) {
    if (!profile) return false;

    return !!(
      profile.full_name?.trim() &&
      profile.avatar_url?.trim() &&
      profile.bio?.trim() &&
      profile.role
    );
  },

  async createInitialProfile(user) {
    if (!user) return createResponse(null, "No user provided");

    const profileData = {
      email: user.email,
      phone: user.phone,
      full_name: user.user_metadata?.full_name || "",
      avatar_url: user.user_metadata?.avatar_url || "",
    };

    return this.upsertProfile(user.id, profileData);
  },

  async softDeleteProfile(userId, reason = "User requested deletion") {
    try {
      const scheduledFor = new Date(Date.now() + 48 * 60 * 60 * 1000);

      const { data, error } = await supabase
        .from("profiles")
        .update({
          is_active: false,
          account_status: "inactive",
          device_info: {
            deletion_scheduled_at: new Date().toISOString(),
            deletion_scheduled_for: scheduledFor.toISOString(),
            deletion_reason: reason,
          },
        })
        .eq("id", userId)
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async cancelProfileDeletion(userId) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          is_active: true,
          account_status: "active",
          device_info: {},
        })
        .eq("id", userId)
        .eq("account_status", "inactive")
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= USER SUGGESTIONS =============

  async getUserSuggestions(currentUserId, limit = 10) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, username, full_name, avatar_url, occupation, business_name, location, bio, is_verified, follower_count"
        )
        .neq("id", currentUserId)
        .eq("is_active", true)
        .in("role", ["U", "V"])
        .eq("gender", true)
        .order("created_at", { ascending: false })
        .limit(limit);

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async getVerifiedUsers(limit = 12) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, username, full_name, avatar_url, occupation, business_name, bio, is_verified, follower_count"
        )
        .eq("is_verified", true)
        .eq("is_active", true)
        .order("follower_count", { ascending: false })
        .limit(limit);

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async getPendingConnections(userId) {
    try {
      const { data, error } = await supabase
        .from("connections")
        .select("*, sender:sender_id(*), receiver:receiver_id(*)")
        .eq("receiver_id", userId)
        .eq("status", "pending");

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async acceptConnection(connectionId) {
    try {
      const { data, error } = await supabase
        .from("connections")
        .update({
          status: "accepted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", connectionId)
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async rejectConnection(connectionId) {
    try {
      const { error } = await supabase
        .from("connections")
        .delete()
        .eq("id", connectionId);

      return createResponse(null, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async checkConnectionStatus(userId, otherUserId) {
    try {
      const { data, error } = await supabase
        .from("connections")
        .select("*")
        .or(
          `and(sender_id.eq.${userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${userId})`
        )
        .maybeSingle();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  // ============= COLLECTIONS & SAVED POSTS =============

  async getCollections(userId) {
    try {
      const { data, error } = await supabase
        .from("collections")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async createCollection(userId, name) {
    try {
      const { data, error } = await supabase
        .from("collections")
        .insert({ user_id: userId, name })
        .select()
        .single();

      return createResponse(data, error?.message);
    } catch (error) {
      return createResponse(null, error.message);
    }
  },

  async getSavedPosts(userId) {
    try {
      const { data, error } = await supabase
        .from("saved_posts")
        .select("*, post:post_id(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },

  async savePost(userId, postId, collectionIds = []) {
    try {
      const inserts = collectionIds.map((collectionId) => ({
        user_id: userId,
        post_id: postId,
        collection_id: collectionId,
      }));

      const { data, error } = await supabase
        .from("saved_posts")
        .insert(inserts)
        .select();

      return createResponse(data || [], error?.message);
    } catch (error) {
      return createResponse([], error.message);
    }
  },
};

export default profileService;
