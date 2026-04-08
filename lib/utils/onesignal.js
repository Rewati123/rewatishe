/**
 * OneSignal Utility Functions
 * Client-side utilities for managing OneSignal operations
 */

/**
 * Subscribe user to push notifications
 */
export async function subscribeToPushNotifications() {
  if (typeof window === 'undefined' || !window.OneSignal) {
    console.warn('OneSignal not available');
    return false;
  }

  try {
    const permission = await window.OneSignal.getNotificationPermission();
    
    if (permission === 'denied') {
      console.warn('Push notifications are blocked by the user');
      return false;
    }

    if (permission === 'default') {
      // Request permission
      await window.OneSignal.showSlidedownPrompt();
    }

    // Check if subscribed
    const isSubscribed = await window.OneSignal.isPushNotificationsEnabled();
    
    if (!isSubscribed) {
      await window.OneSignal.setSubscription(true);
    }

    console.log('✅ Successfully subscribed to push notifications');
    return true;
  } catch (error) {
    console.error('❌ Failed to subscribe to push notifications:', error);
    return false;
  }
}

/**
 * Unsubscribe user from push notifications
 */
export async function unsubscribeFromPushNotifications() {
  if (typeof window === 'undefined' || !window.OneSignal) {
    console.warn('OneSignal not available');
    return false;
  }

  try {
    await window.OneSignal.setSubscription(false);
    console.log('✅ Successfully unsubscribed from push notifications');
    return true;
  } catch (error) {
    console.error('❌ Failed to unsubscribe from push notifications:', error);
    return false;
  }
}

/**
 * Get current push notification subscription status
 */
export async function getPushNotificationStatus() {
  if (typeof window === 'undefined' || !window.OneSignal) {
    return {
      isSupported: false,
      isEnabled: false,
      permission: 'unavailable'
    };
  }

  try {
    const isSupported = window.OneSignal.isPushNotificationsSupported();
    const isEnabled = await window.OneSignal.isPushNotificationsEnabled();
    const permission = await window.OneSignal.getNotificationPermission();

    return {
      isSupported,
      isEnabled,
      permission
    };
  } catch (error) {
    console.error('❌ Failed to get push notification status:', error);
    return {
      isSupported: false,
      isEnabled: false,
      permission: 'error'
    };
  }
}

/**
 * Set external user ID for OneSignal
 */
export async function setOneSignalUserId(userId) {
  if (typeof window === 'undefined' || !window.OneSignal || !userId) {
    return false;
  }

  try {
    await window.OneSignal.setExternalUserId(userId);
    console.log('✅ OneSignal external user ID set:', userId);
    return true;
  } catch (error) {
    console.error('❌ Failed to set OneSignal user ID:', error);
    return false;
  }
}

/**
 * Send a tag to OneSignal (for user segmentation)
 */
export async function sendOneSignalTag(key, value) {
  if (typeof window === 'undefined' || !window.OneSignal) {
    return false;
  }

  try {
    await window.OneSignal.sendTag(key, value);
    console.log(`✅ OneSignal tag sent: ${key} = ${value}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send OneSignal tag ${key}:`, error);
    return false;
  }
}

/**
 * Show OneSignal subscription prompt
 */
export async function showOneSignalPrompt() {
  if (typeof window === 'undefined' || !window.OneSignal) {
    return false;
  }

  try {
    await window.OneSignal.showSlidedownPrompt();
    return true;
  } catch (error) {
    console.error('❌ Failed to show OneSignal prompt:', error);
    return false;
  }
}