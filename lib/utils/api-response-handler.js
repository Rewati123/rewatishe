/**
 * Safely parse JSON response from API calls
 * Prevents "Unexpected end of JSON input" errors
 */
export async function safeJsonParse(response) {
  try {
    const text = await response.text();
    
    // If response is empty, return empty object
    if (!text || text.trim() === '') {
      console.warn('Empty response received, returning empty object');
      return {};
    }
    
    // Try to parse JSON
    try {
      return JSON.parse(text);
    } catch (parseError) {
      console.warn('JSON parse error, returning text as message:', parseError);
      return { message: text };
    }
  } catch (error) {
    console.error('Error reading response text:', error);
    return { error: 'Failed to read response' };
  }
}

/**
 * Enhanced fetch wrapper with safe JSON parsing
 */
export async function safeFetch(url, options = {}) {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await safeJsonParse(response);
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }
    
    return await safeJsonParse(response);
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
}

/**
 * Safe localStorage JSON operations
 */
export const safeLocalStorage = {
  getItem: (key) => {
    try {
      if (typeof window === 'undefined') return null;
      
      const item = localStorage.getItem(key);
      if (!item || item.trim() === '') return null;
      
      try {
        return JSON.parse(item);
      } catch (parseError) {
        console.warn(`Failed to parse localStorage item ${key}, removing:`, parseError);
        localStorage.removeItem(key);
        return null;
      }
    } catch (error) {
      console.warn(`Error accessing localStorage:`, error);
      return null;
    }
  },
  
  setItem: (key, value) => {
    try {
      if (typeof window === 'undefined') return false;
      
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      console.warn(`Error setting localStorage item ${key}:`, error);
      return false;
    }
  },
  
  removeItem: (key) => {
    try {
      if (typeof window === 'undefined') return false;
      
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`Error removing localStorage item ${key}:`, error);
      return false;
    }
  }
};
