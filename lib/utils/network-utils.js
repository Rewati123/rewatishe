/**
 * Network Utilities for handling network errors and retries
 */

/**
 * Check if error is a network-related error
 * @param {Error} error - Error to check
 * @returns {boolean}
 */
export function isNetworkError(error) {
  if (!error) return false;
  
  const networkErrorMessages = [
    'Failed to fetch',
    'NetworkError',
    'TypeError: Failed to fetch',
    'Load failed',
    'The network connection was lost',
    'A network error occurred',
    'Network request failed',
    'fetch() network error',
    'ERR_NETWORK',
    'ERR_INTERNET_DISCONNECTED',
    'ERR_NETWORK_CHANGED',
    'Connection timeout',
    'Request timeout',
    'TIMEOUT'
  ];

  const errorMessage = error.message || error.toString().toLowerCase();
  const errorName = error.name?.toLowerCase() || '';
  const errorCode = error.code?.toLowerCase() || '';

  return networkErrorMessages.some(msg => 
    errorMessage.toLowerCase().includes(msg.toLowerCase()) ||
    errorName.includes(msg.toLowerCase()) ||
    errorCode.includes(msg.toLowerCase())
  ) || error instanceof TypeError;
}

/**
 * Retry function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxAttempts - Maximum number of attempts
 * @param {number} baseDelay - Base delay in milliseconds
 * @param {number} maxDelay - Maximum delay in milliseconds
 * @returns {Promise}
 */
export async function retryWithBackoff(fn, maxAttempts = 3, baseDelay = 1000, maxDelay = 10000) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[NetworkUtils] Attempt ${attempt}/${maxAttempts}`);
      return await fn();
    } catch (error) {
      lastError = error;
      console.warn(`[NetworkUtils] Attempt ${attempt} failed:`, error.message);
      
      // Don't retry on non-network errors
      if (!isNetworkError(error) && attempt < maxAttempts) {
        console.log(`[NetworkUtils] Non-network error, stopping retries`);
        break;
      }
      
      // Don't wait after the last attempt
      if (attempt === maxAttempts) {
        break;
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
      console.log(`[NetworkUtils] Waiting ${delay}ms before next attempt...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

/**
 * Add timeout to a promise
 * @param {Promise} promise - Promise to add timeout to
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} errorMessage - Custom error message for timeout
 * @returns {Promise}
 */
export function withTimeout(promise, timeoutMs = 10000, errorMessage = 'Operation timed out') {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`${errorMessage} (${timeoutMs}ms)`)), timeoutMs);
  });
  
  return Promise.race([promise, timeoutPromise]);
}

/**
 * Test network connectivity
 * @returns {Promise<boolean>}
 */
export async function testNetworkConnectivity() {
  try {
    // Test with a simple request that should always work
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    await fetch('/api/health', {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-cache'
    });
    
    clearTimeout(timeoutId);
    return true;
  } catch (error) {
    console.warn('[NetworkUtils] Network connectivity test failed:', error);
    return false;
  }
}

/**
 * Get user-friendly error message for network errors
 * @param {Error} error - Error to get message for
 * @returns {string}
 */
export function getNetworkErrorMessage(error) {
  if (!error) return 'Unknown error occurred';
  
  if (isNetworkError(error)) {
    if (error.message?.includes('timeout') || error.message?.includes('TIMEOUT')) {
      return 'Request timed out. Please check your internet connection and try again.';
    }
    
    return 'Network connection failed. Please check your internet connection and try again.';
  }
  
  // Return original error message for non-network errors
  return error.message || 'An unexpected error occurred';
}

/**
 * Create a fetch wrapper with automatic retries and timeout
 * @param {string} url - URL to fetch
 * @param {Object} options - Fetch options
 * @param {Object} retryOptions - Retry configuration
 * @returns {Promise}
 */
export async function robustFetch(url, options = {}, retryOptions = {}) {
  const {
    maxAttempts = 3,
    timeout = 10000,
    baseDelay = 1000,
    maxDelay = 10000
  } = retryOptions;
  
  const fetchWithTimeout = () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    return fetch(url, {
      ...options,
      signal: controller.signal
    }).finally(() => clearTimeout(timeoutId));
  };
  
  return retryWithBackoff(fetchWithTimeout, maxAttempts, baseDelay, maxDelay);
}

/**
 * Enhanced error logging for debugging
 * @param {string} context - Context where error occurred
 * @param {Error} error - Error to log
 * @param {Object} metadata - Additional metadata
 */
export function logNetworkError(context, error, metadata = {}) {
  const errorInfo = {
    context,
    message: error.message,
    name: error.name,
    stack: error.stack,
    isNetworkError: isNetworkError(error),
    timestamp: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
    url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
    ...metadata
  };
  
  console.group(`🚨 ${context} - Network Error`);
  console.error('Error Details:', errorInfo);
  console.error('Original Error:', error);
  console.groupEnd();
  
  // You could also send this to a logging service here
  return errorInfo;
}

export default {
  isNetworkError,
  retryWithBackoff,
  withTimeout,
  testNetworkConnectivity,
  getNetworkErrorMessage,
  robustFetch,
  logNetworkError
};
