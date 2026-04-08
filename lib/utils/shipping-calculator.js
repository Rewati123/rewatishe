/**
 * Calculate shipping charges based on delivery profiles
 * @param {Array} deliveryProfiles - Shop's delivery profiles
 * @param {number} orderSubtotal - Order subtotal (after discount)
 * @param {string} currency - Order currency
 * @returns {Object} - { shippingAmount, deliveryProfile, estimatedDays }
 */
export function calculateShippingCharge(
  deliveryProfiles,
  orderSubtotal,
  currency = "INR"
) {
  if (!deliveryProfiles || deliveryProfiles.length === 0) {
    return {
      shippingAmount: 0,
      deliveryProfile: null,
      estimatedDays: 7,
      isFreeShipping: true,
    };
  }

  // Find active default profile or first active profile
  const activeProfile =
    deliveryProfiles.find((p) => p.is_active && p.is_default) ||
    deliveryProfiles.find((p) => p.is_active) ||
    deliveryProfiles[0];

  if (!activeProfile) {
    return {
      shippingAmount: 0,
      deliveryProfile: null,
      estimatedDays: 7,
      isFreeShipping: true,
    };
  }

  const subtotal = parseFloat(orderSubtotal) || 0;
  let shippingAmount = 0;
  let isFreeShipping = false;

  // Debug info collector
  const debug = [];

  // Check if shipping rate type is 'free'
  if (activeProfile.shipping_rate_type === "free") {
    debug.push(
      `profile=${
        activeProfile.profile_name || activeProfile.id
      } rate_type=free -> shipping=0`
    );
    // eslint-disable-next-line no-console
    console.debug("calculateShippingCharge:", {
      subtotal,
      activeProfile,
      decision: debug,
    });
    return {
      shippingAmount: 0,
      deliveryProfile: activeProfile,
      estimatedDays: activeProfile.processing_time_max || 7,
      isFreeShipping: true,
    };
  }

  // NOTE: Do NOT auto-apply free_shipping_threshold for 'variable' rate types.
  // Variable profiles should use zone rates exclusively. Free-threshold applies to fixed or other types.
  if (
    activeProfile.shipping_rate_type !== "variable" &&
    activeProfile.free_shipping_threshold &&
    subtotal >= activeProfile.free_shipping_threshold
  ) {
    debug.push(
      `profile=${
        activeProfile.profile_name || activeProfile.id
      } free_shipping_threshold=${
        activeProfile.free_shipping_threshold
      } subtotal=${subtotal} -> free (applied for non-variable rate)`
    );
    // eslint-disable-next-line no-console
    console.debug("calculateShippingCharge:", {
      subtotal,
      activeProfile,
      decision: debug,
    });
    return {
      shippingAmount: 0,
      deliveryProfile: activeProfile,
      estimatedDays: activeProfile.processing_time_max || 7,
      isFreeShipping: true,
      freeShippingThreshold: activeProfile.free_shipping_threshold,
    };
  }
  // Calculate based on shipping rate type
  if (activeProfile.shipping_rate_type === "fixed") {
    shippingAmount = parseFloat(activeProfile.fixed_fee) || 0;
    debug.push(
      `profile=${
        activeProfile.profile_name || activeProfile.id
      } rate_type=fixed fixed_fee=${shippingAmount}`
    );
  } else if (activeProfile.shipping_rate_type === "variable") {
    // Find applicable rate from shipping zones (ignore country matching as per requirement)
    if (
      activeProfile.shipping_zones &&
      activeProfile.shipping_zones.length > 0
    ) {
      const zone = activeProfile.shipping_zones[0]; // Use first zone

      if (zone.rates && Array.isArray(zone.rates)) {
        // Find the rate that matches the order subtotal
        const applicableRate = zone.rates.find((rate) => {
          const minOrder = parseFloat(rate.min_order) || 0;
          const maxOrder = parseFloat(rate.max_order) || Infinity;
          return subtotal >= minOrder && subtotal <= maxOrder;
        });

        if (applicableRate) {
          shippingAmount = parseFloat(applicableRate.fee) || 0;
          debug.push(
            `matched_rate fee=${applicableRate.fee} min=${applicableRate.min_order} max=${applicableRate.max_order}`
          );
        } else {
          // If no rate matches, use fixed_fee as fallback
          shippingAmount = parseFloat(activeProfile.fixed_fee) || 0;
          debug.push(`no_matching_rate fallback_fixed_fee=${shippingAmount}`);
        }
      } else {
        shippingAmount = parseFloat(activeProfile.fixed_fee) || 0;
      }
    } else {
      shippingAmount = parseFloat(activeProfile.fixed_fee) || 0;
    }
  }

  // Log final decision
  debug.push(`final_shipping=${shippingAmount}`);
  // eslint-disable-next-line no-console
  console.debug("calculateShippingCharge:", {
    subtotal,
    activeProfile,
    decision: debug,
  });

  return {
    shippingAmount,
    deliveryProfile: activeProfile,
    estimatedDays: activeProfile.processing_time_max || 7,
    isFreeShipping: shippingAmount === 0,
    freeShippingThreshold: activeProfile.free_shipping_threshold,
  };
}

/**
 * Calculate estimated delivery date
 * @param {number} processingDays - Processing time in days (use processing_time_max)
 * @returns {Date} - Estimated delivery date
 */
export function calculateEstimatedDeliveryDate(processingDays = 7) {
  const today = new Date();
  const deliveryDate = new Date(today);
  deliveryDate.setDate(today.getDate() + processingDays);
  return deliveryDate;
}

/**
 * Format shipping info for display
 * @param {Object} shippingInfo - Shipping calculation result
 * @param {string} currency - Currency code
 * @returns {string} - Formatted shipping display text
 */
export function formatShippingDisplay(shippingInfo, currency = "INR") {
  if (!shippingInfo || shippingInfo.isFreeShipping) {
    return "Free";
  }

  return shippingInfo.shippingAmount.toFixed(2);
}
