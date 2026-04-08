/**
 * Authentication Event Bus
 *
 * Centralized event system for authentication state changes.
 * Provides decoupling between auth store, cart, OneSignal, and other features.
 *
 * Events:
 * - auth:signed-in - User authenticated (includes user data)
 * - auth:signed-out - User signed out
 * - auth:guest-to-authenticated - Guest user converted to authenticated
 * - auth:authenticated-to-guest - Authenticated user became guest
 * - auth:session-refreshed - Session refreshed (includes session data)
 * - auth:profile-loaded - User profile loaded (includes profile data)
 *
 * Usage:
 * ```js
 * import authEventBus from '@/lib/events/auth-event-bus';
 *
 * // Subscribe
 * const unsubscribe = authEventBus.on('auth:signed-in', (data) => {
 *   console.log('User signed in:', data.user);
 * });
 *
 * // Emit
 * authEventBus.emit('auth:signed-in', { user, session, wasGuest: true });
 *
 * // Unsubscribe
 * unsubscribe();
 * ```
 */

class AuthEventBus {
  constructor() {
    this.listeners = new Map();
    this.eventHistory = [];
    this.maxHistorySize = 50;
    this.debugMode = process.env.NODE_ENV === "development";
  }

  /**
   * Subscribe to an auth event
   * @param {string} eventName - Event name
   * @param {Function} callback - Callback function
   * @param {Object} options - Subscription options
   * @returns {Function} Unsubscribe function
   */
  on(eventName, callback, options = {}) {
    const { priority = 0, once = false } = options;

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }

    const listener = {
      callback,
      priority,
      once,
      id: `${eventName}_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`,
    };

    const listeners = this.listeners.get(eventName);
    listeners.push(listener);

    // Sort by priority (higher first)
    listeners.sort((a, b) => b.priority - a.priority);

    if (this.debugMode) {
      console.log(`📡 AuthEventBus: Subscribed to '${eventName}'`, {
        listenerId: listener.id,
        priority,
        once,
        totalListeners: listeners.length,
      });
    }

    // Return unsubscribe function
    return () => this.off(eventName, listener.id);
  }

  /**
   * Subscribe to event only once
   * @param {string} eventName - Event name
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  once(eventName, callback) {
    return this.on(eventName, callback, { once: true });
  }

  /**
   * Unsubscribe from an event
   * @param {string} eventName - Event name
   * @param {string} listenerId - Listener ID
   */
  off(eventName, listenerId) {
    if (!this.listeners.has(eventName)) return;

    const listeners = this.listeners.get(eventName);
    const index = listeners.findIndex((l) => l.id === listenerId);

    if (index !== -1) {
      listeners.splice(index, 1);

      if (this.debugMode) {
        console.log(`📡 AuthEventBus: Unsubscribed from '${eventName}'`, {
          listenerId,
          remainingListeners: listeners.length,
        });
      }
    }

    // Clean up empty listener arrays
    if (listeners.length === 0) {
      this.listeners.delete(eventName);
    }
  }

  /**
   * Emit an auth event
   * @param {string} eventName - Event name
   * @param {*} data - Event data
   */
  async emit(eventName, data = {}) {
    const timestamp = new Date().toISOString();
    const eventData = { ...data, timestamp, eventName };

    // Add to history
    this.eventHistory.push({
      eventName,
      data: eventData,
      timestamp,
    });

    // Trim history if needed
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }

    if (this.debugMode) {
      console.log(`📡 AuthEventBus: Emitting '${eventName}'`, eventData);
    }

    if (!this.listeners.has(eventName)) {
      if (this.debugMode) {
        console.log(`📡 AuthEventBus: No listeners for '${eventName}'`);
      }
      return;
    }

    const listeners = [...this.listeners.get(eventName)];
    const results = [];

    for (const listener of listeners) {
      try {
        const result = await Promise.resolve(listener.callback(eventData));
        results.push({ success: true, listenerId: listener.id, result });

        if (this.debugMode) {
          console.log(`📡 AuthEventBus: Listener executed for '${eventName}'`, {
            listenerId: listener.id,
            success: true,
          });
        }

        // Remove if once
        if (listener.once) {
          this.off(eventName, listener.id);
        }
      } catch (error) {
        console.error(`📡 AuthEventBus: Listener error for '${eventName}'`, {
          listenerId: listener.id,
          error: error.message,
        });
        results.push({ success: false, listenerId: listener.id, error });
      }
    }

    return results;
  }

  /**
   * Get event history
   * @param {string} eventName - Optional event name filter
   * @returns {Array} Event history
   */
  getHistory(eventName = null) {
    if (eventName) {
      return this.eventHistory.filter((e) => e.eventName === eventName);
    }
    return [...this.eventHistory];
  }

  /**
   * Clear event history
   */
  clearHistory() {
    this.eventHistory = [];
    if (this.debugMode) {
      console.log("📡 AuthEventBus: History cleared");
    }
  }

  /**
   * Get all active listeners
   * @returns {Object} Map of event names to listener counts
   */
  getListenerStats() {
    const stats = {};
    for (const [eventName, listeners] of this.listeners.entries()) {
      stats[eventName] = listeners.length;
    }
    return stats;
  }

  /**
   * Remove all listeners
   */
  removeAllListeners() {
    this.listeners.clear();
    if (this.debugMode) {
      console.log("📡 AuthEventBus: All listeners removed");
    }
  }

  /**
   * Enable/disable debug mode
   * @param {boolean} enabled - Enable debug mode
   */
  setDebugMode(enabled) {
    this.debugMode = enabled;
    console.log(
      `📡 AuthEventBus: Debug mode ${enabled ? "enabled" : "disabled"}`
    );
  }
}

// Create singleton instance
const authEventBus = new AuthEventBus();

// Export singleton
export default authEventBus;

// Export event constants
export const AUTH_EVENTS = {
  SIGNED_IN: "auth:signed-in",
  SIGNED_OUT: "auth:signed-out",
  GUEST_TO_AUTHENTICATED: "auth:guest-to-authenticated",
  AUTHENTICATED_TO_GUEST: "auth:authenticated-to-guest",
  SESSION_REFRESHED: "auth:session-refreshed",
  PROFILE_LOADED: "auth:profile-loaded",
  INITIALIZATION_COMPLETE: "auth:initialization-complete",
};

/**
 * Helper to wait for a specific auth event
 * @param {string} eventName - Event to wait for
 * @param {number} timeout - Timeout in ms
 * @returns {Promise} Promise that resolves with event data
 */
export const waitForAuthEvent = (eventName, timeout = 5000) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      unsubscribe();
      reject(new Error(`Timeout waiting for ${eventName}`));
    }, timeout);

    const unsubscribe = authEventBus.once(eventName, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
};
