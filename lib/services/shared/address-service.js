import { supabase } from "@/lib/supabase";
import { convertToDbFormat } from "@/lib/utils/address-utils";

/**
 * Address Service - Complete CRUD operations for addresses
 * Supports both users and vendors with proper role-based access
 */

class AddressService {
  /**
   * Get all addresses for the current user or specific user (admin only)
   * @param {string} targetUserId - Optional: specific user ID (admin only)
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async getUserAddresses(targetUserId = null) {
    try {
      const { data, error } = await supabase.rpc("get_user_addresses", {
        target_user_id: targetUserId,
      });

      if (error) {
        return { success: false, data: null, error: error.message };
      }

      return { success: true, data: data || [], error: null };
    } catch (err) {
      return { success: false, data: null, error: "Failed to fetch addresses" };
    }
  }

  /**
   * Get addresses by type (home, work, shipping, billing, business)
   * @param {string} addressType - Type of address to filter
   * @param {string} targetUserId - Optional: specific user ID
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async getAddressesByType(addressType, targetUserId = null) {
    try {
      const { data, error } = await supabase.rpc("get_addresses_by_type", {
        target_user_id: targetUserId,
        address_type_filter: addressType,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return { data: data || [], error: null };
    } catch (err) {
      return { data: null, error: "Failed to fetch addresses by type" };
    }
  }

  /**
   * Get default address for a specific type
   * @param {string} addressType - Type of address
   * @param {string} targetUserId - Optional: specific user ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getDefaultAddress(addressType, targetUserId = null) {
    try {
      const { data, error } = await this.getAddressesByType(
        addressType,
        targetUserId
      );

      if (error) return { data: null, error };

      const defaultAddress = data?.find((addr) => addr.is_default);
      return { data: defaultAddress || null, error: null };
    } catch (err) {
      return { data: null, error: "Failed to fetch default address" };
    }
  }

  /**
   * Create a new address
   * @param {Object} addressData - Address information
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async createAddress(addressData) {
    try {
      // Validate required fields
      const validation = this._validateAddressData(addressData);
      if (!validation.isValid) {
        return { success: false, data: null, error: validation.error };
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      // Convert camelCase service data to snake_case database format
      const newAddress = {
        user_id: user.id,
        ...convertToDbFormat(addressData),
      };

      const { data, error } = await supabase
        .from("addresses")
        .insert([newAddress])
        .select()
        .single();

      if (error) {
        return { success: false, data: null, error: error.message };
      }

      return { success: true, data, error: null };
    } catch (err) {
      return { success: false, data: null, error: "Failed to create address" };
    }
  }

  /**
   * Update an existing address
   * @param {string} addressId - Address ID to update
   * @param {Object} updateData - Updated address information
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async updateAddress(addressId, updateData) {
    try {
      if (!addressId) {
        return { success: false, data: null, error: "Address ID is required" };
      }

      // Validate update data
      const validation = this._validateAddressData(updateData, false);
      if (!validation.isValid) {
        return { success: false, data: null, error: validation.error };
      }

      // Convert camelCase updateData to snake_case database format
      const updatedAddress = {};
      const dbFormatData = convertToDbFormat(updateData);

      // Only include fields that are provided and not empty
      Object.entries(dbFormatData).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
          updatedAddress[key] = value;
        }
      });

      const { data, error } = await supabase
        .from("addresses")
        .update(updatedAddress)
        .eq("id", addressId)
        .select()
        .single();

      if (error) {
        return { success: false, data: null, error: error.message };
      }

      return { success: true, data, error: null };
    } catch (err) {
      return { success: false, data: null, error: "Failed to update address" };
    }
  }

  /**
   * Delete an address
   * @param {string} addressId - Address ID to delete
   * @returns {Promise<{success: boolean, message: string}>}
   */
  static async deleteAddress(addressId) {
    try {
      if (!addressId) {
        return { success: false, message: "Address ID is required" };
      }

      const { data, error } = await supabase.rpc("delete_address", {
        address_id: addressId,
      });

      if (error) {
        return { success: false, message: error.message };
      }

      return data || { success: false, message: "Failed to delete address" };
    } catch (err) {
      return { success: false, message: "Failed to delete address" };
    }
  }

  /**
   * Set an address as default for its type
   * @param {string} addressId - Address ID to set as default
   * @returns {Promise<{success: boolean, message: string}>}
   */
  static async setDefaultAddress(addressId) {
    try {
      if (!addressId) {
        return { success: false, message: "Address ID is required" };
      }

      const { data, error } = await supabase.rpc("set_default_address", {
        address_id: addressId,
      });

      if (error) {
        return { success: false, message: error.message };
      }

      return (
        data || { success: false, message: "Failed to set default address" }
      );
    } catch (err) {
      return { success: false, message: "Failed to set default address" };
    }
  }

  /**
   * Get address by ID
   * @param {string} addressId - Address ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getAddressById(addressId) {
    try {
      if (!addressId) {
        return { data: null, error: "Address ID is required" };
      }

      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("id", addressId)
        .single();

      if (error) {
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      return { data: null, error: "Failed to fetch address" };
    }
  }

  /**
   * Get all shipping addresses for current user
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async getShippingAddresses() {
    return this.getAddressesByType("shipping");
  }

  /**
   * Get all billing addresses for current user
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async getBillingAddresses() {
    return this.getAddressesByType("billing");
  }

  /**
   * Get business addresses (for vendors)
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async getBusinessAddresses() {
    return this.getAddressesByType("business");
  }

  /**
   * Bulk create addresses
   * @param {Array} addressesData - Array of address objects
   * @returns {Promise<{data: Array|null, error: string|null}>}
   */
  static async createBulkAddresses(addressesData) {
    try {
      if (!Array.isArray(addressesData) || addressesData.length === 0) {
        return {
          data: null,
          error: "Addresses data must be a non-empty array",
        };
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        return { data: null, error: "User authentication required" };
      }

      const validatedAddresses = [];

      for (const addressData of addressesData) {
        const validation = this._validateAddressData(addressData);
        if (!validation.isValid) {
          return {
            data: null,
            error: `Invalid address data: ${validation.error}`,
          };
        }

        validatedAddresses.push({
          user_id: user.id,
          ...convertToDbFormat(addressData),
        });
      }

      const { data, error } = await supabase
        .from("addresses")
        .insert(validatedAddresses)
        .select();

      if (error) {
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      return { data: null, error: "Failed to create bulk addresses" };
    }
  }

  /**
   * Search addresses by city or state
   * @param {string} searchTerm - Search term
   * @param {string} targetUserId - Optional: specific user ID
   * @returns {Promise<{data: Array, error: string|null}>}
   */
  static async searchAddresses(searchTerm, targetUserId = null) {
    try {
      if (!searchTerm || searchTerm.trim().length < 2) {
        return { data: [], error: null };
      }

      const { data: allAddresses, error } = await this.getUserAddresses(
        targetUserId
      );

      if (error) return { data: null, error };

      const searchTermLower = searchTerm.toLowerCase().trim();
      const filteredAddresses = allAddresses.filter(
        (address) =>
          address.city?.toLowerCase().includes(searchTermLower) ||
          address.state?.toLowerCase().includes(searchTermLower) ||
          address.address_line_1?.toLowerCase().includes(searchTermLower) ||
          address.address_label?.toLowerCase().includes(searchTermLower)
      );

      return { data: filteredAddresses, error: null };
    } catch (err) {
      return { data: null, error: "Failed to search addresses" };
    }
  }

  /**
   * Validate address data
   * @private
   * @param {Object} addressData - Address data to validate
   * @param {boolean} isCreate - Whether this is for creation (requires all fields)
   * @returns {Object} Validation result
   */
  static _validateAddressData(addressData, isCreate = true) {
    if (!addressData || typeof addressData !== "object") {
      return { isValid: false, error: "Address data is required" };
    }

    const requiredFields = isCreate
      ? ["addressLine1", "city", "state", "postalCode"]
      : [];

    for (const field of requiredFields) {
      if (
        !addressData[field] ||
        typeof addressData[field] !== "string" ||
        !addressData[field].trim()
      ) {
        return {
          isValid: false,
          error: `${field
            .replace(/([A-Z])/g, " $1")
            .toLowerCase()} is required`,
        };
      }
    }

    // Validate address type if provided
    if (addressData.addressType) {
      const validTypes = ["home", "work", "shipping", "billing", "business"];
      if (!validTypes.includes(addressData.addressType)) {
        return {
          isValid: false,
          error: `Address type must be one of: ${validTypes.join(", ")}`,
        };
      }
    }

    // Validate postal code format if provided
    if (addressData.postalCode && addressData.postalCode.trim().length > 20) {
      return {
        isValid: false,
        error: "Postal code must be 20 characters or less",
      };
    }

    // Validate string length limits
    const stringLimits = {
      addressLine1: 255,
      addressLine2: 255,
      city: 100,
      state: 100,
      country: 100,
      addressLabel: 50,
    };

    for (const [field, limit] of Object.entries(stringLimits)) {
      if (addressData[field] && addressData[field].length > limit) {
        return {
          isValid: false,
          error: `${field
            .replace(/([A-Z])/g, " $1")
            .toLowerCase()} must be ${limit} characters or less`,
        };
      }
    }

    return { isValid: true, error: null };
  }

  /**
   * Get address statistics for current user
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getAddressStats() {
    try {
      const { data: addresses, error } = await this.getUserAddresses();

      if (error) return { data: null, error };

      const stats = {
        total: addresses.length,
        byType: addresses.reduce((acc, addr) => {
          acc[addr.address_type] = (acc[addr.address_type] || 0) + 1;
          return acc;
        }, {}),
        defaults: addresses.filter((addr) => addr.is_default).length,
        recentlyAdded: addresses.filter((addr) => {
          const createdAt = new Date(addr.created_at);
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return createdAt > weekAgo;
        }).length,
      };

      return { data: stats, error: null };
    } catch (err) {
      return { data: null, error: "Failed to get address statistics" };
    }
  }
}

export default AddressService;

// Constants
export const ADDRESS_TYPES = {
  HOME: "home",
  WORK: "work",
  SHIPPING: "shipping",
  BILLING: "billing",
  BUSINESS: "business",
};

// Export individual methods for selective importing
export const {
  getUserAddresses,
  getAddressesByType,
  getDefaultAddress,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getAddressById,
  getShippingAddresses,
  getBillingAddresses,
  getBusinessAddresses,
  createBulkAddresses,
  searchAddresses,
  getAddressStats,
} = AddressService;
