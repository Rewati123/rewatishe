import { supabase } from '@/lib/supabase';
import {
  isNetworkError,
  retryWithBackoff,
  withTimeout,
  getNetworkErrorMessage,
  logNetworkError
} from '@/lib/utils/network-utils';

/**
 * Supabase Connection Service
 * Provides robust database operations with proper error handling and retries
 */
class SupabaseConnectionService {
  constructor() {
    this.connectionStatus = {
      isConnected: false,
      lastChecked: null,
      consecutiveFailures: 0,
      maxConsecutiveFailures: 3
    };
  }


  /**
   * Execute a Supabase query with robust error handling
   * @param {Function} queryFn - Function that returns a Supabase query
   * @param {Object} options - Configuration options
   * @returns {Promise<{success: boolean, data: any, error: string|null}>}
   */
  async executeQuery(queryFn, options = {}) {
    const {
      retryAttempts = 2,
      timeout = 15000,
      context = 'Supabase Query'
    } = options;

    console.log(`[SupabaseConnection] Executing query: ${context}`);

    try {
      const executeWithRetry = async () => {
        console.log(`[SupabaseConnection] Executing ${context}...`);
        
        const result = await queryFn();
        
        if (result.error) {
          console.error(`[SupabaseConnection] Query error in ${context}:`, result.error);
          throw new Error(`Query failed: ${result.error.message}`);
        }
        
        return result;
      };

      const result = await withTimeout(
        retryWithBackoff(executeWithRetry, retryAttempts, 1000, 5000),
        timeout,
        `${context} timed out`
      );

      // Reset failure count on success
      this.connectionStatus.consecutiveFailures = 0;

      console.log(`[SupabaseConnection] ✅ ${context} successful`);
      return { 
        success: true, 
        data: result.data, 
        error: null 
      };
    } catch (error) {
      this.connectionStatus.consecutiveFailures++;
      
      const errorInfo = logNetworkError(context, error, {
        consecutiveFailures: this.connectionStatus.consecutiveFailures,
        retryAttempts,
        timeout
      });

      const userMessage = getNetworkErrorMessage(error);
      
      console.error(`[SupabaseConnection] ❌ ${context} failed:`, userMessage);
      
      return {
        success: false,
        data: null,
        error: userMessage
      };
    }
  }

  /**
   * Execute a simple select query with robust error handling
   * @param {string} table - Table name
   * @param {string} select - Select clause
   * @param {Object} filters - Filters to apply
   * @param {Object} options - Additional options
   * @returns {Promise<{success: boolean, data: any, error: string|null}>}
   */
  async selectQuery(table, select = '*', filters = {}, options = {}) {
    const queryFn = () => {
      let query = supabase.from(table).select(select);
      
      // Apply filters
      Object.entries(filters).forEach(([key, value]) => {
        if (key.includes('.')) {
          // Handle nested filters like 'eq.field.value'
          const [operation, field] = key.split('.');
          query = query[operation](field, value);
        } else {
          query = query.eq(key, value);
        }
      });

      // Apply additional query options
      if (options.order) {
        const { field, ascending = false } = options.order;
        query = query.order(field, { ascending });
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.range) {
        const { from, to } = options.range;
        query = query.range(from, to);
      }

      if (options.single) {
        query = query.single();
      }

      return query;
    };

    return this.executeQuery(queryFn, {
      context: `Select from ${table}`,
      ...options
    });
  }

  /**
   * Get connection status and diagnostics
   * @returns {Object} Connection status information
   */
  getConnectionStatus() {
    return {
      ...this.connectionStatus,
      isHealthy: this.connectionStatus.consecutiveFailures < this.connectionStatus.maxConsecutiveFailures
    };
  }

  /**
   * Reset connection status (useful after network recovery)
   */
  resetConnectionStatus() {
    console.log('[SupabaseConnection] Resetting connection status');
    this.connectionStatus = {
      isConnected: false,
      lastChecked: null,
      consecutiveFailures: 0,
      maxConsecutiveFailures: 3
    };
  }

}

// Create a singleton instance
const supabaseConnectionService = new SupabaseConnectionService();

export default supabaseConnectionService;

// Export individual methods for convenience
export const {
  executeQuery,
  selectQuery,
  getConnectionStatus,
  resetConnectionStatus
} = supabaseConnectionService;
