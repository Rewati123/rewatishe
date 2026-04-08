/**
 * Supabase Error Handler
 * Centralized error handling for all Supabase operations
 */

// Error codes that should be handled gracefully
const RECOVERABLE_ERROR_CODES = [
  'PGRST116', // No rows found
  '42P01',    // Table doesn't exist
  '42703',    // Column doesn't exist
  '23505',    // Unique constraint violation
  '23503',    // Foreign key constraint violation
]

// Column name mapping for common mismatches
const COLUMN_MAPPINGS = {
  'notifications': {
    'is_read': 'read',
    'content': 'message'
  }
}

// Error codes that indicate permission issues
const PERMISSION_ERROR_CODES = [
  '42501',    // Insufficient privilege
  'PGRST301', // Row level security
  '42P01',    // Relation does not exist (may also be permissions)
]

export class SupabaseErrorHandler {
  static handleError(error, context = {}) {
    const { operation, table, fallbackValue = null, suppressErrors = false } = context
    
    if (!error) return { success: true, data: fallbackValue }

    if (!suppressErrors) {
      console.warn(`Supabase ${operation || 'operation'} error on ${table || 'unknown table'}:`, {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
    }

    // Handle specific error cases
    if (error.code === '42703' && table && COLUMN_MAPPINGS[table]) {
      const columnMapping = COLUMN_MAPPINGS[table]
      const errorMessage = error.message || ''
      
      // Try to suggest correct column names
      let suggestion = ''
      Object.entries(columnMapping).forEach(([wrong, correct]) => {
        if (errorMessage.includes(wrong)) {
          suggestion = ` Did you mean "${correct}" instead of "${wrong}"?`
        }
      })
      
      console.warn(`Column not found error.${suggestion}`, {
        table,
        availableColumns: Object.values(columnMapping),
        error: error.message
      })
    }
    
    if (RECOVERABLE_ERROR_CODES.includes(error.code)) {
      return { 
        success: true, 
        data: fallbackValue,
        warning: `${operation || 'Operation'} completed with fallback: ${error.message}`
      }
    }

    if (PERMISSION_ERROR_CODES.includes(error.code)) {
      return { 
        success: false, 
        error: `Permission denied for ${operation || 'operation'}`,
        code: 'PERMISSION_DENIED'
      }
    }

    // Network or connection errors
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      return { 
        success: false, 
        error: 'Network connection error. Please check your internet connection.',
        code: 'NETWORK_ERROR'
      }
    }

    // Generic error
    return { 
      success: false, 
      error: error.message || 'Database operation failed',
      code: error.code || 'UNKNOWN_ERROR'
    }
  }

  static async safeQuery(queryPromise, context = {}) {
    try {
      const { data, error } = await queryPromise
      
      if (error) {
        return this.handleError(error, context)
      }

      return { success: true, data }
    } catch (error) {
      return this.handleError(error, context)
    }
  }

  static async safeQueryWithFallback(queryPromise, fallbackFn, context = {}) {
    const result = await this.safeQuery(queryPromise, context)
    
    if (!result.success && fallbackFn) {
      try {
        const fallbackData = await fallbackFn()
        return { 
          success: true, 
          data: fallbackData, 
          warning: `Used fallback due to: ${result.error}` 
        }
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError)
        return result
      }
    }
    
    return result
  }
}

// Convenience wrapper functions
export const safeSupabaseQuery = (queryPromise, context) => 
  SupabaseErrorHandler.safeQuery(queryPromise, context)

export const safeSupabaseQueryWithFallback = (queryPromise, fallbackFn, context) => 
  SupabaseErrorHandler.safeQueryWithFallback(queryPromise, fallbackFn, context)

// Enhanced caching wrapper with error handling
export const cachedSupabaseQuerySafe = async (supabaseQuery, cacheKey, ttl = 30000, context = {}) => {
  const { requestCache } = await import('./request-cache')
  
  return requestCache.get(cacheKey, async () => {
    const result = await safeSupabaseQuery(supabaseQuery, context)
    if (!result.success) {
      // Don't cache errors, let them be retried
      throw new Error(result.error)
    }
    return result.data
  }, ttl)
}

export default SupabaseErrorHandler