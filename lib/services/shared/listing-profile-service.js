/**
 * Business Marketplace Service
 * Service for managing delivery profiles, return policies, and shop sections
 */

import { supabase } from "@/lib/supabase";

export const deliveryProfilesService = {
  /**
   * Create delivery profile for shop
   * @param {string} shopId - Shop ID (corrected from businessId)
   * @param {Object} profileData - Profile information
   * @returns {Object} Result with success/error status
   */
  async createProfile(shopId, profileData) {
    //console.log('📦 DeliveryProfilesService.createProfile - Creating delivery profile for shop:', shopId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the shop (corrected table reference)
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", shopId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        profile_name,
        is_default = false,
        shipping_zones = [],
        processing_time_min = 1,
        processing_time_max = 3,
        free_shipping_threshold = null,
        delivery_metadata = {},
        shipping_rate_type = "fixed", // NEW: Default to 'fixed' if not provided
        fixed_fee = 0, // NEW: Default to 0 if not provided
        is_active = true, // NEW: Default to true if not provided
      } = profileData;

      if (!profile_name) {
        return {
          success: false,
          error: "Profile name is required",
          error_code: "MISSING_PROFILE_NAME",
        };
      }

      const profilePayload = {
        shop_id: shopId, // Corrected field name
        profile_name: profile_name.trim(),
        is_default,
        shipping_zones,
        processing_time_min: parseInt(processing_time_min),
        processing_time_max: parseInt(processing_time_max),
        free_shipping_threshold: free_shipping_threshold
          ? parseFloat(free_shipping_threshold)
          : null,
        delivery_metadata,
        shipping_rate_type, // NEW: Include shipping rate type
        fixed_fee: parseFloat(fixed_fee) || 0, // NEW: Include fixed fee
        is_active, // NEW: Include active status
      };

      //console.log('📦 DeliveryProfilesService.createProfile - Inserting profile:', profilePayload)

      const { data: profile, error: insertError } = await supabase
        .from("delivery_profiles")
        .insert(profilePayload)
        .select()
        .single();

      if (insertError) {
        //console.error('📦 DeliveryProfilesService.createProfile - Insert error:', insertError)
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log('📦 DeliveryProfilesService.createProfile - Profile created successfully:', profile.id)

      return {
        success: true,
        profile: profile,
        message: "Delivery profile created successfully",
      };
    } catch (error) {
      //console.error('📦 DeliveryProfilesService.createProfile - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get delivery profiles for shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with profiles array
   */
  async getProfiles(shopId) {
    //console.log('📦 DeliveryProfilesService.getProfiles - Fetching profiles for shop:', shopId)

    try {
      const { data: profiles, error: queryError } = await supabase
        .from("delivery_profiles")
        .select("*")
        .eq("shop_id", shopId) // Corrected field name
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (queryError) {
        //console.error('📦 DeliveryProfilesService.getProfiles - Query error:', queryError)
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`📦 DeliveryProfilesService.getProfiles - Found ${profiles.length} profiles`)

      return {
        success: true,
        profiles: profiles || [],
      };
    } catch (error) {
      console.error(
        "📦 DeliveryProfilesService.getProfiles - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update delivery profile
   * @param {string} profileId - Profile ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated profile
   */
  async updateProfile(profileId, updateData) {
    //console.log('✏️ DeliveryProfilesService.updateProfile - Updating profile:', profileId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the profile
      const { data: profile, error: profileError } = await supabase
        .from("delivery_profiles")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", profileId)
        .eq("shops.user_id", user.id)
        .single();

      if (profileError || !profile) {
        return {
          success: false,
          error: "Profile not found or access denied",
          error_code: "PROFILE_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      const { data: updatedProfile, error: updateError } = await supabase
        .from("delivery_profiles")
        .update(cleanUpdateData)
        .eq("id", profileId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ DeliveryProfilesService.updateProfile - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log('✏️ DeliveryProfilesService.updateProfile - Profile updated successfully')

      return {
        success: true,
        profile: updatedProfile,
        message: "Delivery profile updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ DeliveryProfilesService.updateProfile - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete delivery profile
   * @param {string} profileId - Profile ID
   * @returns {Object} Result with success/error status
   */
  async deleteProfile(profileId) {
    //console.log('🗑️ DeliveryProfilesService.deleteProfile - Deleting profile:', profileId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the profile
      const { data: profile, error: profileError } = await supabase
        .from("delivery_profiles")
        .select(
          `
          id,
          profile_name,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", profileId)
        .eq("shops.user_id", user.id)
        .single();

      if (profileError || !profile) {
        return {
          success: false,
          error: "Profile not found or access denied",
          error_code: "PROFILE_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("delivery_profiles")
        .delete()
        .eq("id", profileId);

      if (deleteError) {
        console.error(
          "🗑️ DeliveryProfilesService.deleteProfile - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log('🗑️ DeliveryProfilesService.deleteProfile - Profile deleted successfully:', profile.profile_name)

      return {
        success: true,
        message: `Delivery profile "${profile.profile_name}" deleted successfully`,
      };
    } catch (error) {
      console.error(
        "🗑️ DeliveryProfilesService.deleteProfile - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
  /**
   * Assign delivery profile to listing
   * @param {string} listingId - Listing ID
   * @param {string} deliveryProfileId - Delivery Profile ID
   * @param {boolean} isPrimary - Whether this is the primary profile
   * @returns {Object} Result with success/error status
   */
  async assignToListing(listingId, deliveryProfileId, isPrimary = false) {
    console.log(
      "🔗 DeliveryProfilesService.assignToListing - Assigning profile to listing:",
      { listingId, deliveryProfileId, isPrimary }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns both listing and delivery profile
      const [listingCheck, profileCheck] = await Promise.all([
        supabase
          .from("listings")
          .select("id, shop_id, shops!inner(user_id)")
          .eq("id", listingId)
          .eq("shops.user_id", user.id)
          .single(),
        supabase
          .from("delivery_profiles")
          .select("id, shop_id, shops!inner(user_id)")
          .eq("id", deliveryProfileId)
          .eq("shops.user_id", user.id)
          .single(),
      ]);

      if (listingCheck.error || !listingCheck.data) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      if (profileCheck.error || !profileCheck.data) {
        return {
          success: false,
          error: "Delivery profile not found or access denied",
          error_code: "PROFILE_ACCESS_DENIED",
        };
      }

      // Verify same shop
      if (listingCheck.data.shop_id !== profileCheck.data.shop_id) {
        return {
          success: false,
          error: "Listing and delivery profile must belong to the same shop",
          error_code: "SHOP_MISMATCH",
        };
      }

      const { error: insertError } = await supabase
        .from("listing_delivery_profiles")
        .insert({
          listing_id: listingId,
          delivery_profile_id: deliveryProfileId,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          return {
            success: false,
            error: "Delivery profile already assigned to this listing",
            error_code: "ALREADY_ASSIGNED",
          };
        }
        console.error(
          "🔗 DeliveryProfilesService.assignToListing - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🔗 DeliveryProfilesService.assignToListing - Profile assigned successfully"
      );

      return {
        success: true,
        message: "Delivery profile assigned to listing successfully",
      };
    } catch (error) {
      console.error(
        "🔗 DeliveryProfilesService.assignToListing - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Remove delivery profile from listing
   * @param {string} listingId - Listing ID
   * @param {string} deliveryProfileId - Delivery Profile ID
   * @returns {Object} Result with success/error status
   */
  async removeFromListing(listingId, deliveryProfileId) {
    console.log(
      "🔗❌ DeliveryProfilesService.removeFromListing - Removing profile from listing:",
      { listingId, deliveryProfileId }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing delivery profile mapping
      const { data: mapping, error: checkError } = await supabase
        .from("listing_delivery_profiles")
        .select(
          `
          listing_id,
          delivery_profile_id,
          listings!inner(shop_id, shops!inner(user_id))
        `
        )
        .eq("listing_id", listingId)
        .eq("delivery_profile_id", deliveryProfileId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (checkError || !mapping) {
        return {
          success: false,
          error: "Mapping not found or access denied",
          error_code: "MAPPING_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_delivery_profiles")
        .delete()
        .eq("listing_id", listingId)
        .eq("delivery_profile_id", deliveryProfileId);

      if (deleteError) {
        console.error(
          "🔗❌ DeliveryProfilesService.removeFromListing - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🔗❌ DeliveryProfilesService.removeFromListing - Profile removed successfully"
      );

      return {
        success: true,
        message: "Delivery profile removed from listing successfully",
      };
    } catch (error) {
      console.error(
        "🔗❌ DeliveryProfilesService.removeFromListing - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get delivery profiles for a specific listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with profiles array
   */
  async getListingProfiles(listingId) {
    console.log(
      "🔗📋 DeliveryProfilesService.getListingProfiles - Fetching profiles for listing:",
      listingId
    );

    try {
      console.log(
        "🔗📋 DeliveryProfilesService.getListingProfiles - Starting query..."
      );

      const { data: profiles, error: queryError } = await supabase
        .from("listing_delivery_profiles")
        .select(
          `
          created_at,
          delivery_profiles!inner(
            id,
            profile_name,
            processing_time_min,
            processing_time_max,
            shipping_zones,
            free_shipping_threshold,
            is_active
          )
        `
        )
        .eq("listing_id", listingId)
        .eq("delivery_profiles.is_active", true)
        .order("created_at", { ascending: true });

      console.log(
        "🔗📋 DeliveryProfilesService.getListingProfiles - Raw query result:",
        {
          profiles,
          queryError,
          profileCount: profiles?.length || 0,
        }
      );

      if (queryError) {
        console.error(
          "🔗📋 DeliveryProfilesService.getListingProfiles - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      const formattedProfiles =
        profiles?.map((item) => {
          console.log(
            "🔗📋 DeliveryProfilesService.getListingProfiles - Formatting item:",
            item
          );
          return {
            ...item.delivery_profiles,
            assigned_at: item.created_at,
          };
        }) || [];

      console.log(
        `🔗📋 DeliveryProfilesService.getListingProfiles - Found ${formattedProfiles.length} profiles:`,
        formattedProfiles
      );

      return {
        success: true,
        profiles: formattedProfiles,
      };
    } catch (error) {
      console.error(
        "🔗📋 DeliveryProfilesService.getListingProfiles - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

export const returnPoliciesService = {
  /**
   * Create return policy for shop
   * @param {string} shopId - Shop ID (corrected from businessId)
   * @param {Object} policyData - Policy information
   * @returns {Object} Result with success/error status
   */
  async createPolicy(shopId, policyData) {
    //console.log('🔄 ReturnPoliciesService.createPolicy - Creating return policy for shop:', shopId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the shop
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", shopId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        policy_name,
        is_default = false,
        return_window_days = 30,
        accepts_returns = true,
        accepts_exchanges = true,
        accepts_refunds = true,
        condition_description = null,
        return_shipping_paid_by = "buyer",
        policy_details = null,
      } = policyData;

      if (!policy_name) {
        return {
          success: false,
          error: "Policy name is required",
          error_code: "MISSING_POLICY_NAME",
        };
      }

      const policyPayload = {
        shop_id: shopId, // Corrected field name
        policy_name: policy_name.trim(),
        is_default,
        return_window_days: parseInt(return_window_days),
        accepts_returns,
        accepts_exchanges,
        accepts_refunds,
        condition_description: condition_description?.trim() || null,
        return_shipping_paid_by,
        policy_details: policy_details?.trim() || null,
      };

      // console.log('🔄 ReturnPoliciesService.createPolicy - Inserting policy:', policyPayload)

      const { data: policy, error: insertError } = await supabase
        .from("return_policies")
        .insert(policyPayload)
        .select()
        .single();

      if (insertError) {
        console.error(
          "🔄 ReturnPoliciesService.createPolicy - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // console.log('🔄 ReturnPoliciesService.createPolicy - Policy created successfully:', policy.id)

      return {
        success: true,
        policy: policy,
        message: "Return policy created successfully",
      };
    } catch (error) {
      console.error(
        "🔄 ReturnPoliciesService.createPolicy - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get return policies for shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with policies array
   */
  async getPolicies(shopId) {
    // console.log('🔄 ReturnPoliciesService.getPolicies - Fetching policies for shop:', shopId)

    try {
      const { data: policies, error: queryError } = await supabase
        .from("return_policies")
        .select("*")
        .eq("shop_id", shopId) // Corrected field name
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (queryError) {
        console.error(
          "🔄 ReturnPoliciesService.getPolicies - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // console.log(`🔄 ReturnPoliciesService.getPolicies - Found ${policies.length} policies`)

      return {
        success: true,
        policies: policies || [],
      };
    } catch (error) {
      console.error(
        "🔄 ReturnPoliciesService.getPolicies - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update return policy
   * @param {string} policyId - Policy ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated policy
   */
  async updatePolicy(policyId, updateData) {
    // console.log('✏️ ReturnPoliciesService.updatePolicy - Updating policy:', policyId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the policy
      const { data: policy, error: policyError } = await supabase
        .from("return_policies")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", policyId)
        .eq("shops.user_id", user.id)
        .single();

      if (policyError || !policy) {
        return {
          success: false,
          error: "Policy not found or access denied",
          error_code: "POLICY_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      const { data: updatedPolicy, error: updateError } = await supabase
        .from("return_policies")
        .update(cleanUpdateData)
        .eq("id", policyId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ ReturnPoliciesService.updatePolicy - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // console.log('✏️ ReturnPoliciesService.updatePolicy - Policy updated successfully')

      return {
        success: true,
        policy: updatedPolicy,
        message: "Return policy updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ReturnPoliciesService.updatePolicy - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete return policy
   * @param {string} policyId - Policy ID
   * @returns {Object} Result with success/error status
   */
  async deletePolicy(policyId) {
    // console.log('🗑️ ReturnPoliciesService.deletePolicy - Deleting policy:', policyId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the policy
      const { data: policy, error: policyError } = await supabase
        .from("return_policies")
        .select(
          `
          id,
          policy_name,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", policyId)
        .eq("shops.user_id", user.id)
        .single();

      if (policyError || !policy) {
        return {
          success: false,
          error: "Policy not found or access denied",
          error_code: "POLICY_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("return_policies")
        .delete()
        .eq("id", policyId);

      if (deleteError) {
        console.error(
          "🗑️ ReturnPoliciesService.deletePolicy - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // console.log('🗑️ ReturnPoliciesService.deletePolicy - Policy deleted successfully:', policy.policy_name)

      return {
        success: true,
        message: `Return policy "${policy.policy_name}" deleted successfully`,
      };
    } catch (error) {
      console.error(
        "🗑️ ReturnPoliciesService.deletePolicy - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
  /**
   * Assign return policy to listing
   * @param {string} listingId - Listing ID
   * @param {string} returnPolicyId - Return Policy ID
   * @returns {Object} Result with success/error status
   */
  async assignToListing(listingId, returnPolicyId) {
    console.log(
      "🔗 ReturnPoliciesService.assignToListing - Assigning policy to listing:",
      { listingId, returnPolicyId }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns both listing and return policy
      const [listingCheck, policyCheck] = await Promise.all([
        supabase
          .from("listings")
          .select("id, shop_id, shops!inner(user_id)")
          .eq("id", listingId)
          .eq("shops.user_id", user.id)
          .single(),
        supabase
          .from("return_policies")
          .select("id, shop_id, shops!inner(user_id)")
          .eq("id", returnPolicyId)
          .eq("shops.user_id", user.id)
          .single(),
      ]);

      if (listingCheck.error || !listingCheck.data) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      if (policyCheck.error || !policyCheck.data) {
        return {
          success: false,
          error: "Return policy not found or access denied",
          error_code: "POLICY_ACCESS_DENIED",
        };
      }

      // Verify same shop
      if (listingCheck.data.shop_id !== policyCheck.data.shop_id) {
        return {
          success: false,
          error: "Listing and return policy must belong to the same shop",
          error_code: "SHOP_MISMATCH",
        };
      }

      const { error: insertError } = await supabase
        .from("listing_return_policies")
        .insert({
          listing_id: listingId,
          return_policy_id: returnPolicyId,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          return {
            success: false,
            error: "Return policy already assigned to this listing",
            error_code: "ALREADY_ASSIGNED",
          };
        }
        console.error(
          "🔗 ReturnPoliciesService.assignToListing - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🔗 ReturnPoliciesService.assignToListing - Policy assigned successfully"
      );

      return {
        success: true,
        message: "Return policy assigned to listing successfully",
      };
    } catch (error) {
      console.error(
        "🔗 ReturnPoliciesService.assignToListing - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Remove return policy from listing
   * @param {string} listingId - Listing ID
   * @param {string} returnPolicyId - Return Policy ID
   * @returns {Object} Result with success/error status
   */
  async removeFromListing(listingId, returnPolicyId) {
    console.log(
      "🔗❌ ReturnPoliciesService.removeFromListing - Removing policy from listing:",
      { listingId, returnPolicyId }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing return policy mapping
      const { data: mapping, error: checkError } = await supabase
        .from("listing_return_policies")
        .select(
          `
          listing_id,
          return_policy_id,
          listings!inner(shop_id, shops!inner(user_id))
        `
        )
        .eq("listing_id", listingId)
        .eq("return_policy_id", returnPolicyId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (checkError || !mapping) {
        return {
          success: false,
          error: "Mapping not found or access denied",
          error_code: "MAPPING_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_return_policies")
        .delete()
        .eq("listing_id", listingId)
        .eq("return_policy_id", returnPolicyId);

      if (deleteError) {
        console.error(
          "🔗❌ ReturnPoliciesService.removeFromListing - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🔗❌ ReturnPoliciesService.removeFromListing - Policy removed successfully"
      );

      return {
        success: true,
        message: "Return policy removed from listing successfully",
      };
    } catch (error) {
      console.error(
        "🔗❌ ReturnPoliciesService.removeFromListing - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get return policies for a specific listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with policies array
   */
  async getListingPolicies(listingId) {
    console.log(
      "🔗📋 ReturnPoliciesService.getListingPolicies - Fetching policies for listing:",
      listingId
    );

    try {
      console.log(
        "🔗📋 ReturnPoliciesService.getListingPolicies - Starting query..."
      );

      const { data: policies, error: queryError } = await supabase
        .from("listing_return_policies")
        .select(
          `
          created_at,
          return_policies!inner(
            id,
            policy_name,
            return_window_days,
            accepts_returns,
            accepts_exchanges,
            accepts_refunds,
            return_shipping_paid_by,
            condition_description,
            is_active
          )
        `
        )
        .eq("listing_id", listingId)
        .eq("return_policies.is_active", true)
        .order("created_at", { ascending: true });

      console.log(
        "🔗📋 ReturnPoliciesService.getListingPolicies - Raw query result:",
        {
          policies,
          queryError,
          policyCount: policies?.length || 0,
        }
      );

      if (queryError) {
        console.error(
          "🔗📋 ReturnPoliciesService.getListingPolicies - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      const formattedPolicies =
        policies?.map((item) => {
          console.log(
            "🔗📋 ReturnPoliciesService.getListingPolicies - Formatting item:",
            item
          );
          return {
            ...item.return_policies,
            assigned_at: item.created_at,
          };
        }) || [];

      console.log(
        `🔗📋 ReturnPoliciesService.getListingPolicies - Found ${formattedPolicies.length} policies:`,
        formattedPolicies
      );

      return {
        success: true,
        policies: formattedPolicies,
      };
    } catch (error) {
      console.error(
        "🔗📋 ReturnPoliciesService.getListingPolicies - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

export const shopSectionsService = {
  /**
   * Create shop section for shop
   * @param {string} shopId - Shop ID (corrected from businessId)
   * @param {Object} sectionData - Section information
   * @returns {Object} Result with success/error status
   */
  async createSection(shopId, sectionData) {
    //console.log('🏪 ShopSectionsService.createSection - Creating shop section for shop:', shopId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the shop
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", shopId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        section_name,
        description = null,
        display_order = 0,
        slug = null,
        section_metadata = {},
      } = sectionData;

      if (!section_name) {
        return {
          success: false,
          error: "Section name is required",
          error_code: "MISSING_SECTION_NAME",
        };
      }

      const sectionPayload = {
        shop_id: shopId, // Corrected field name
        section_name: section_name.trim(),
        description: description?.trim() || null,
        display_order: parseInt(display_order),
        slug: slug?.trim() || null,
        section_metadata,
      };

      console.log(
        "🏪 ShopSectionsService.createSection - Inserting section:",
        sectionPayload
      );

      const { data: section, error: insertError } = await supabase
        .from("shop_sections")
        .insert(sectionPayload)
        .select()
        .single();

      if (insertError) {
        console.error(
          "🏪 ShopSectionsService.createSection - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🏪 ShopSectionsService.createSection - Section created successfully:",
        section.id
      );

      return {
        success: true,
        section: section,
        message: "Shop section created successfully",
      };
    } catch (error) {
      console.error(
        "🏪 ShopSectionsService.createSection - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get shop sections using the database function
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with sections array
   */
  async getSections(shopId) {
    console.log(
      "🏪 ShopSectionsService.getSections - Fetching sections for shop:",
      shopId
    );

    try {
      const { data: sections, error: queryError } = await supabase.rpc(
        "get_shop_sections",
        {
          p_shop_id: shopId,
        }
      );

      if (queryError) {
        console.error(
          "🏪 ShopSectionsService.getSections - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        `🏪 ShopSectionsService.getSections - Found ${sections.length} sections`
      );

      return {
        success: true,
        sections: sections || [],
      };
    } catch (error) {
      console.error(
        "🏪 ShopSectionsService.getSections - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update shop section
   * @param {string} sectionId - Section ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated section
   */
  async updateSection(sectionId, updateData) {
    console.log(
      "✏️ ShopSectionsService.updateSection - Updating section:",
      sectionId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the section
      const { data: section, error: sectionError } = await supabase
        .from("shop_sections")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", sectionId)
        .eq("shops.user_id", user.id)
        .single();

      if (sectionError || !section) {
        return {
          success: false,
          error: "Section not found or access denied",
          error_code: "SECTION_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      const { data: updatedSection, error: updateError } = await supabase
        .from("shop_sections")
        .update(cleanUpdateData)
        .eq("id", sectionId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ ShopSectionsService.updateSection - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "✏️ ShopSectionsService.updateSection - Section updated successfully"
      );

      return {
        success: true,
        section: updatedSection,
        message: "Shop section updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ShopSectionsService.updateSection - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete shop section
   * @param {string} sectionId - Section ID
   * @returns {Object} Result with success/error status
   */
  async deleteSection(sectionId) {
    console.log(
      "🗑️ ShopSectionsService.deleteSection - Deleting section:",
      sectionId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the section
      const { data: section, error: sectionError } = await supabase
        .from("shop_sections")
        .select(
          `
          id,
          section_name,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", sectionId)
        .eq("shops.user_id", user.id)
        .single();

      if (sectionError || !section) {
        return {
          success: false,
          error: "Section not found or access denied",
          error_code: "SECTION_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("shop_sections")
        .delete()
        .eq("id", sectionId);

      if (deleteError) {
        console.error(
          "🗑️ ShopSectionsService.deleteSection - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🗑️ ShopSectionsService.deleteSection - Section deleted successfully:",
        section.section_name
      );

      return {
        success: true,
        message: `Shop section "${section.section_name}" deleted successfully`,
      };
    } catch (error) {
      console.error(
        "🗑️ ShopSectionsService.deleteSection - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Add listing to section
   * @param {string} listingId - Listing ID
   * @param {string} sectionId - Section ID
   * @returns {Object} Result with success/error status
   */
  async addListingToSection(listingId, sectionId) {
    console.log(
      "➕ ShopSectionsService.addListingToSection - Adding listing to section:",
      { listingId, sectionId }
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns both the listing and section
      const [listingCheck, sectionCheck] = await Promise.all([
        supabase
          .from("listings")
          .select(
            `
            id,
            shop_id,
            shops!inner(user_id)
          `
          )
          .eq("id", listingId)
          .eq("shops.user_id", user.id)
          .single(),
        supabase
          .from("shop_sections")
          .select(
            `
            id,
            shop_id,
            shops!inner(user_id)
          `
          )
          .eq("id", sectionId)
          .eq("shops.user_id", user.id)
          .single(),
      ]);

      if (listingCheck.error || !listingCheck.data) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      if (sectionCheck.error || !sectionCheck.data) {
        return {
          success: false,
          error: "Section not found or access denied",
          error_code: "SECTION_ACCESS_DENIED",
        };
      }

      // Check if listing and section belong to the same shop
      if (listingCheck.data.shop_id !== sectionCheck.data.shop_id) {
        return {
          success: false,
          error: "Listing and section must belong to the same shop",
          error_code: "SHOP_MISMATCH",
        };
      }

      const { error: insertError } = await supabase
        .from("listing_sections")
        .insert({
          listing_id: listingId,
          section_id: sectionId,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          // Unique constraint violation
          return {
            success: false,
            error: "Listing is already in this section",
            error_code: "ALREADY_IN_SECTION",
          };
        }
        console.error(
          "➕ ShopSectionsService.addListingToSection - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "➕ ShopSectionsService.addListingToSection - Listing added to section successfully"
      );

      return {
        success: true,
        message: "Listing added to section successfully",
      };
    } catch (error) {
      console.error(
        "➕ ShopSectionsService.addListingToSection - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Remove listing from section
   * @param {string} listingId - Listing ID
   * @param {string} sectionId - Section ID
   * @returns {Object} Result with success/error status
   */
  async removeListingFromSection(listingId, sectionId) {
    console.log(
      "➖ ShopSectionsService.removeListingFromSection - Removing listing from section:",
      { listingId, sectionId }
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing section mapping through the listing
      const { data: listingSection, error: checkError } = await supabase
        .from("listing_sections")
        .select(
          `
          listing_id,
          section_id,
          listings!inner(shop_id, shops!inner(user_id))
        `
        )
        .eq("listing_id", listingId)
        .eq("section_id", sectionId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (checkError || !listingSection) {
        return {
          success: false,
          error: "Listing section mapping not found or access denied",
          error_code: "MAPPING_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_sections")
        .delete()
        .eq("listing_id", listingId)
        .eq("section_id", sectionId);

      if (deleteError) {
        console.error(
          "➖ ShopSectionsService.removeListingFromSection - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "➖ ShopSectionsService.removeListingFromSection - Listing removed from section successfully"
      );

      return {
        success: true,
        message: "Listing removed from section successfully",
      };
    } catch (error) {
      console.error(
        "➖ ShopSectionsService.removeListingFromSection - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};
