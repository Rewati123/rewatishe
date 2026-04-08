import { getSupabaseClient } from "@/lib/supabase-client-manager";
import { requestCache } from "@/lib/utils/request-cache";

// Profile fields to select for user lists (removed city, state, country)
const PROFILE_SELECT_FIELDS =
  "id, full_name, avatar_url, headline, is_verified, location, username";

/**
 * Helper to get initials from a name (2 characters max)
 * @param {string} name - Full name
 * @returns {string} - 2-character initials
 */
export function getInitials(name) {
  if (!name || typeof name !== "string") return "??";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Helper to normalize user data for UI consumption
 * @param {object} user - Raw user/profile data from Supabase
 * @returns {object} - Normalized user object
 */
export function normalizeUser(user) {
  if (!user) return null;

  // Get default address if available
  const defaultAddress =
    user.addresses?.find((addr) => addr.is_default) || user.addresses?.[0];

  return {
    id: user.id,
    name: user.full_name || "Unknown User",
    avatar: user.avatar_url || null,
    initials: getInitials(user.full_name),
    headline: user.headline || "",
    is_verified: user.is_verified || false,
    location: user.location || "",
    username: user.username || "",
    // Address fields from addresses table
    city: defaultAddress?.city || "",
    state: defaultAddress?.state || "",
    country: defaultAddress?.country || "",
    address_line_1: defaultAddress?.address_line_1 || "",
    address_line_2: defaultAddress?.address_line_2 || "",
    postal_code: defaultAddress?.postal_code || "",
  };
}

class FollowService {
  constructor() {
    this.supabase = getSupabaseClient("FollowService");
  }

  async getCurrentUserId() {
    const { data } = await this.supabase.auth.getUser();
    return data?.user?.id || null;
  }

  async getFollowing(userId = null) {
    try {
      const targetUserId = userId || (await this.getCurrentUserId());
      if (!targetUserId) {
        return { success: false, error: "User not authenticated", data: [] };
      }

      // Step 1: get following IDs
      const { data: follows, error: followsError } = await this.supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", targetUserId)
        .eq("status", "active");

      if (followsError) {
        console.error("getFollowing follows error:", followsError);
        return { success: false, error: followsError.message, data: [] };
      }

      if (!follows || follows.length === 0) {
        return { success: true, data: [], count: 0 };
      }

      const followingIds = follows.map((f) => f.following_id);

      // Step 2: fetch profiles (NO JOIN)
      const { data: profiles, error: profileError } = await this.supabase
        .from("profiles")
        .select(PROFILE_SELECT_FIELDS)
        .in("id", followingIds);

      if (profileError) {
        console.error("getFollowing profiles error:", profileError);
        return { success: false, error: profileError.message, data: [] };
      }

      // Step 3: fetch ALL addresses for these users
      const { data: addresses } = await this.supabase
        .from("addresses")
        .select("*")
        .in("user_id", followingIds);

      // Step 4: map addresses to profiles
      const addressMap = {};
      addresses?.forEach((addr) => {
        if (!addressMap[addr.user_id]) addressMap[addr.user_id] = [];
        addressMap[addr.user_id].push(addr);
      });

      // Step 5: merge profiles + addresses + normalize
      const merged = profiles.map((p) => {
        return normalizeUser({
          ...p,
          addresses: addressMap[p.id] || [],
        });
      });

      return { success: true, data: merged, count: merged.length };
    } catch (error) {
      console.error("getFollowing error:", error);
      return { success: false, error: error.message, data: [] };
    }
  }

  /**
   * Get list of users following the current user (followers)
   * @param {string} userId - User ID (defaults to current user)
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getFollowers(userId = null) {
    try {
      const targetUserId = userId || (await this.getCurrentUserId());
      if (!targetUserId) {
        return { success: false, error: "User not authenticated", data: [] };
      }

      // Step 1: get follower IDs
      const { data: follows, error: followsError } = await this.supabase
        .from("follows")
        .select("follower_id")
        .eq("following_id", targetUserId)
        .eq("status", "active");

      if (followsError) {
        console.error("getFollowers follows error:", followsError);
        return { success: false, error: followsError.message, data: [] };
      }

      if (!follows || follows.length === 0) {
        return { success: true, data: [], count: 0 };
      }

      const followerIds = follows.map((f) => f.follower_id);

      // Step 2: fetch profiles (no join!)
      const { data: profiles, error: profileError } = await this.supabase
        .from("profiles")
        .select(PROFILE_SELECT_FIELDS)
        .in("id", followerIds);

      if (profileError) {
        console.error("getFollowers profiles error:", profileError);
        return { success: false, error: profileError.message, data: [] };
      }

      // Step 3: fetch addresses for those users
      const { data: addresses } = await this.supabase
        .from("addresses")
        .select("*")
        .in("user_id", followerIds);

      // Step 4: map addresses
      const addressMap = {};
      addresses?.forEach((addr) => {
        if (!addressMap[addr.user_id]) addressMap[addr.user_id] = [];
        addressMap[addr.user_id].push(addr);
      });

      // Step 5: merge & normalize
      const merged = profiles.map((p) => {
        return normalizeUser({
          ...p,
          addresses: addressMap[p.id] || [],
        });
      });

      return { success: true, data: merged, count: merged.length };
    } catch (error) {
      console.error("getFollowers error:", error);
      return { success: false, error: error.message, data: [] };
    }
  }

  /**
   * Get follow counts for a user
   * @param {string} userId - User ID (defaults to current user)
   * @returns {Promise<{success: boolean, data?: {following: number, followers: number}, error?: string}>}
   */
  async getFollowCounts(userId = null) {
    try {
      const targetUserId = userId || (await this.getCurrentUserId());
      if (!targetUserId) {
        return {
          success: false,
          error: "User not authenticated",
          data: { following: 0, followers: 0 },
        };
      }

      const [followingResult, followersResult] = await Promise.all([
        this.supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", targetUserId)
          .eq("status", "active"),
        this.supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", targetUserId)
          .eq("status", "active"),
      ]);

      return {
        success: true,
        data: {
          following: followingResult.count || 0,
          followers: followersResult.count || 0,
        },
      };
    } catch (error) {
      console.error("getFollowCounts error:", error);
      return {
        success: false,
        error: error.message,
        data: { following: 0, followers: 0 },
      };
    }
  }

  async getFollowStatus(targetUserId) {
    try {
      const me = await this.getCurrentUserId();
      if (!me || !targetUserId) {
        return { success: true, following: false };
      }

      // Prevent self-follow check to avoid 406 errors
      if (me === targetUserId) {
        return { success: true, following: false, isSelf: true };
      }

      // Use cache to avoid duplicate requests
      const cacheKey = `follow_status:${me}:${targetUserId}`;

      const result = await requestCache.get(
        cacheKey,
        async () => {
          const { data, error } = await this.supabase
            .from("follows")
            .select("id, status")
            .eq("follower_id", me)
            .eq("following_id", targetUserId)
            .maybeSingle();

          if (error && error.code !== "PGRST116") throw error;

          return {
            success: true,
            following: !!data && data.status === "active",
          };
        },
        10000
      ); // Cache for 10 seconds

      return result;
    } catch (error) {
      console.warn("getFollowStatus error:", error);
      return { success: false, following: false, error: error.message };
    }
  }

  async followUser(targetUserId) {
    try {
      const me = await this.getCurrentUserId();
      if (!me) throw new Error("Not authenticated");
      if (!targetUserId) return { success: false, error: "Invalid user ID" };
      if (me === targetUserId)
        return { success: false, error: "Cannot follow yourself" };

      // Upsert-like behavior: if a row exists, set status active; else insert
      const { data: existing } = await this.supabase
        .from("follows")
        .select("id")
        .eq("follower_id", me)
        .eq("following_id", targetUserId)
        .maybeSingle();

      if (existing?.id) {
        const { error: updateError } = await this.supabase
          .from("follows")
          .update({ status: "active", updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (updateError) throw updateError;
        return { success: true };
      }

      const { error } = await this.supabase.from("follows").insert({
        follower_id: me,
        following_id: targetUserId,
        status: "active",
      });
      if (error) throw error;

      // Clear cache after successful follow
      requestCache.clear(`follow_status:${me}:${targetUserId}`);

      return { success: true };
    } catch (error) {
      console.error("followUser error:", error);
      return { success: false, error: error.message };
    }
  }

  async unfollowUser(targetUserId) {
    try {
      const me = await this.getCurrentUserId();
      if (!me) throw new Error("Not authenticated");
      if (!targetUserId) return { success: false, error: "Invalid user ID" };
      if (me === targetUserId)
        return { success: false, error: "Cannot unfollow yourself" };

      const { error } = await this.supabase
        .from("follows")
        .delete()
        .eq("follower_id", me)
        .eq("following_id", targetUserId);

      if (error) throw error;

      // Clear cache after successful unfollow
      const me_id = await this.getCurrentUserId();
      requestCache.clear(`follow_status:${me_id}:${targetUserId}`);

      return { success: true };
    } catch (error) {
      console.error("unfollowUser error:", error);
      return { success: false, error: error.message };
    }
  }

  async toggleFollow(targetUserId) {
    const status = await this.getFollowStatus(targetUserId);
    if (status.success && status.following) {
      return this.unfollowUser(targetUserId);
    }
    return this.followUser(targetUserId);
  }
}

const followService = new FollowService();
export default followService;
