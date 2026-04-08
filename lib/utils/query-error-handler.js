/**
 * Query Error Handler
 * Handles database query errors gracefully
 */



/**
 * Handle Supabase query errors gracefully
 * @param {Object} result - Supabase query result
 * @param {string} operation - Operation name for logging
 * @returns {Object} Processed result
 */
export const handleQueryError = (result, operation) => {
  const { data, error } = result;
  
  if (error) {
    // Handle specific error codes
    if (error.code === 'PGRST116') {
      // No rows found - not an error for single queries
      return { data: null, error: null, isEmpty: true };
    }
    
    if (error.code === '42P01') {
      // Table doesn't exist
      console.error(`Table missing for ${operation}:`, error);
      return { data: [], error: null, tableNotFound: true };
    }
    
    if (error.code === '23503') {
      // Foreign key violation
      console.error(`Foreign key violation in ${operation}:`, error);
      return { data: null, error: 'Related record not found', fkViolation: true };
    }
    
    // Log other errors safely
    console.error(`Error in ${operation}:`, error);
    return { data: null, error: error.message || 'Database error' };
  }
  
  return { data, error: null };
};

/**
 * Safe query wrapper for Supabase operations
 * @param {Function} queryFn - Query function
 * @param {string} operation - Operation name
 * @returns {Promise<Object>} Query result
 */
export const safeQuery = async (queryFn, operation) => {
  try {
    const result = await queryFn();
    return handleQueryError(result, operation);
  } catch (error) {
    console.error(`Exception in ${operation}:`, error);
    return { data: null, error: error.message || 'Query failed' };
  }
};