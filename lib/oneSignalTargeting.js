/**
 * OneSignal Notification Targeting Utility
 * Functions to send targeted notifications to different user segments
 */

/**
 * Send advertisement notifications to guest users
 * @param {Object} adData - Advertisement data
 * @param {string} adData.title - Ad title
 * @param {string} adData.message - Ad message
 * @param {string} adData.url - Landing page URL
 * @param {string} adData.imageUrl - Ad image URL (optional)
 * @param {Object} adData.metadata - Additional metadata (optional)
 */
export const sendAdToGuestUsers = async (adData) => {
  try {
    const response = await fetch("/api/notifications/send-ad", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target_segment: "guest_users",
        filters: [
          { field: "tag", key: "user_type", relation: "=", value: "guest" },
        ],
        notification: {
          headings: { en: adData.title },
          contents: { en: adData.message },
          url: adData.url,
          big_picture: adData.imageUrl,
          data: {
            type: "advertisement",
            category: adData.metadata?.category || "general",
            campaign_id: adData.metadata?.campaignId,
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send advertisement to guest users");
    }

    const result = await response.json();
    console.log("✅ Advertisement sent to guest users:", result);
    return result;
  } catch (error) {
    console.error("❌ Failed to send advertisement to guest users:", error);
    throw error;
  }
};

/**
 * Send offers/promotions to all users (both authenticated and guest)
 * @param {Object} offerData - Offer data
 * @param {string} offerData.title - Offer title
 * @param {string} offerData.message - Offer message
 * @param {string} offerData.url - Offer URL
 * @param {string} offerData.imageUrl - Offer image URL (optional)
 * @param {Object} offerData.metadata - Additional metadata
 */
export const sendOfferToAllUsers = async (offerData) => {
  try {
    const response = await fetch("/api/notifications/send-offer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target_segment: "all_users",
        filters: [
          {
            field: "tag",
            key: "notification_types",
            relation: "contains",
            value: "offers",
          },
        ],
        notification: {
          headings: { en: offerData.title },
          contents: { en: offerData.message },
          url: offerData.url,
          big_picture: offerData.imageUrl,
          data: {
            type: "offer",
            discount: offerData.metadata?.discount,
            expires_at: offerData.metadata?.expiresAt,
            promo_code: offerData.metadata?.promoCode,
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send offer to all users");
    }

    const result = await response.json();
    console.log("✅ Offer sent to all users:", result);
    return result;
  } catch (error) {
    console.error("❌ Failed to send offer to all users:", error);
    throw error;
  }
};

/**
 * Send personalized notifications to authenticated users only
 * @param {Object} notificationData - Notification data
 * @param {string} notificationData.title - Notification title
 * @param {string} notificationData.message - Notification message
 * @param {string} notificationData.url - Target URL
 * @param {string[]} notificationData.userIds - Specific user IDs (optional)
 * @param {Object} notificationData.filters - Additional filters (optional)
 */
export const sendPersonalizedNotification = async (notificationData) => {
  try {
    const response = await fetch("/api/notifications/send-personalized", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target_segment: "authenticated_users",
        filters: [
          {
            field: "tag",
            key: "user_type",
            relation: "=",
            value: "authenticated",
          },
          ...(notificationData.filters || []),
        ],
        user_ids: notificationData.userIds,
        notification: {
          headings: { en: notificationData.title },
          contents: { en: notificationData.message },
          url: notificationData.url,
          data: {
            type: "personalized",
            timestamp: new Date().toISOString(),
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send personalized notification");
    }

    const result = await response.json();
    console.log("✅ Personalized notification sent:", result);
    return result;
  } catch (error) {
    console.error("❌ Failed to send personalized notification:", error);
    throw error;
  }
};

/**
 * Send order updates to specific authenticated users
 * @param {Object} orderData - Order data
 * @param {string} orderData.userId - User ID
 * @param {string} orderData.orderId - Order ID
 * @param {string} orderData.status - Order status
 * @param {string} orderData.message - Custom message (optional)
 */
export const sendOrderUpdate = async (orderData) => {
  try {
    const defaultMessage = `Your order #${orderData.orderId} status: ${orderData.status}`;

    const response = await fetch("/api/notifications/send-order-update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target_segment: "specific_user",
        user_ids: [orderData.userId],
        notification: {
          headings: { en: "Order Update" },
          contents: { en: orderData.message || defaultMessage },
          url: `/orders/${orderData.orderId}`,
          data: {
            type: "order_update",
            order_id: orderData.orderId,
            status: orderData.status,
            user_id: orderData.userId,
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send order update");
    }

    const result = await response.json();
    console.log("✅ Order update sent:", result);
    return result;
  } catch (error) {
    console.error("❌ Failed to send order update:", error);
    throw error;
  }
};

/**
 * Get notification segments for analytics
 */
export const getNotificationSegments = async () => {
  try {
    const response = await fetch("/api/notifications/segments", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to get notification segments");
    }

    const segments = await response.json();
    return segments;
  } catch (error) {
    console.error("❌ Failed to get notification segments:", error);
    throw error;
  }
};
