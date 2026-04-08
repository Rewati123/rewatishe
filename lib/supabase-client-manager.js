"use client";

import { supabase, supabaseBrowser } from "./supabase";

/**
 * Centralized Supabase Client Manager
 * Prevents multiple client instances and provides a single point of access
 */
class SupabaseClientManager {
  constructor() {
    this._clientCache = new Map();
    this._warningShown = false;
  }

  /**
   * Get the browser client instance
   * @returns {SupabaseClient}
   */
  getBrowserClient() {
    if (typeof window === 'undefined') {
      throw new Error('Browser client can only be used in browser environment');
    }
    return supabaseBrowser;
  }

  /**
   * Get the standard client instance
   * @returns {SupabaseClient}
   */
  getClient() {
    return supabase;
  }

  /**
   * Validate that services are using the shared client
   * @param {string} serviceName - Name of the service calling this
   * @returns {SupabaseClient}
   */
  getClientForService(serviceName) {
    return this.getClient();
  }

  /**
   * Warn about manual client creation (for development)
   * @param {string} location - Where the manual creation was detected
   */
  warnManualCreation(location) {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`⚠️ Manual Supabase client creation detected in: ${location}`);
      console.warn('Consider using the shared client from lib/supabase.js to avoid multiple instances');
    }
  }

  /**
   * Get client usage statistics (for debugging)
   * @returns {Object}
   */
  getUsageStats() {
    return {
      cached_clients: this._clientCache.size,
      browser_available: typeof window !== 'undefined',
      environment: process.env.NODE_ENV,
    };
  }
}

// Export singleton instance
export const clientManager = new SupabaseClientManager();

/**
 * Helper function for services to get the correct client
 * @param {string} serviceName - Name of the service
 * @returns {SupabaseClient}
 */
export function getSupabaseClient(serviceName) {
  return clientManager.getClientForService(serviceName);
}

/**
 * Helper function to detect and warn about manual client creation
 * This can be used in development to identify places that need refactoring
 */
export function trackClientCreation() {
  if (process.env.NODE_ENV !== 'development') return;

  try {
    const supa = require('@supabase/supabase-js');
    const desc = Object.getOwnPropertyDescriptor(supa, 'createClient');

    if (!desc || (desc.writable !== true && desc.configurable !== true && typeof desc.set !== 'function')) {
      return; // Skip patching if not possible
    }

    const originalCreateClient = supa.createClient.bind(supa);

    Object.defineProperty(supa, 'createClient', {
      configurable: true,
      writable: true,
      value: function (...args) {
        const stack = new Error().stack || '';
        const caller = stack.split('\n')[2]?.trim() || 'unknown';

        // Skip if it's from our official client files
        if (
          caller.includes('lib/supabase.js') ||
          caller.includes('lib/supabase-server.js') ||
          caller.includes('supabase/functions/')
        ) {
          return originalCreateClient(...args);
        }

        clientManager.warnManualCreation(caller);
        return originalCreateClient(...args);
      }
    });
  } catch (err) {
    // Silently continue without patch
  }
}

// Auto-initialize tracking in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  trackClientCreation();
}
