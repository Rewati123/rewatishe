/**
 * Global Error Handler
 * Catches and safely handles unhandled errors to prevent app crashes
 */



/**
 * Initialize global error handlers
 */
export const initializeGlobalErrorHandlers = () => {
  if (typeof window === 'undefined') return;

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    
    // Prevent the default browser behavior (logging to console)
    event.preventDefault();
  });

  // Handle uncaught errors
  window.addEventListener('error', (event) => {
    console.error('Uncaught error:', event.error || event.message);
  });

  // Note: Removed console.error override to prevent conflicts
};

/**
 * Wrap async functions to handle errors safely
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Wrapped function
 */
export const safeAsync = (fn) => {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      console.error('Error in async function:', error);
      throw error;
    }
  };
};