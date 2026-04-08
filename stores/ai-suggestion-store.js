import { create } from 'zustand'

const useAISuggestionStore = create((set, get) => ({
  // State
  suggestions: {},
  loading: {},
  errors: {},
  activeRequests: {}, // Track active requests to prevent duplicates
  
  // Actions
  setSuggestions: (type, suggestions) => set(state => ({
    suggestions: { ...state.suggestions, [type]: suggestions }
  })),
  
  setLoading: (type, loading) => set(state => ({
    loading: { ...state.loading, [type]: loading }
  })),
  
  setError: (type, error) => set(state => ({
    errors: { ...state.errors, [type]: error }
  })),
  
  fetchSuggestions: async (type, userId, context = {}) => {
    const state = get()
    
    // Create a unique request key to prevent duplicates
    const requestKey = `${type}-${userId}-${context.draft || ''}-${context.postId || ''}`
    
    // Check if this request is already in progress
    if (state.activeRequests[requestKey]) {
      return state.activeRequests[requestKey]
    }
    
    // Set loading and track request
    state.setLoading(type, true)
    state.setError(type, null)
    
    const requestPromise = (async () => {
      try {
        const response = await fetch('/api/ai/suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            type, 
            userId, 
            context,
            content: context.draft, // Include content for the API
            postContent: context.postContent // Include post content if available
          })
        })
        
        const data = await response.json()
        
        if (data.success) {
          state.setSuggestions(type, data.suggestions)
        } else {
          state.setError(type, data.error)
        }
        
        return data
      } catch (error) {
        state.setError(type, error.message)
        throw error
      } finally {
        state.setLoading(type, false)
        // Remove from active requests
        set(currentState => ({
          activeRequests: { ...currentState.activeRequests, [requestKey]: undefined }
        }))
      }
    })()
    
    // Store the promise to prevent duplicate requests
    set(currentState => ({
      activeRequests: { ...currentState.activeRequests, [requestKey]: requestPromise }
    }))
    
    return requestPromise
  },

  // Fetch reply suggestions
  fetchReplySuggestions: async (parentComment, parentAuthor, userProfile, replyText = '') => {
    const state = get()
    const type = 'reply'
    
    // Create a unique request key for reply suggestions
    const requestKey = `reply-${parentComment.slice(0, 20)}-${replyText.slice(0, 10)}`
    
    // Check if this request is already in progress
    if (state.activeRequests[requestKey]) {
      return state.activeRequests[requestKey]
    }
    
    // Set loading and track request
    state.setLoading(type, true)
    state.setError(type, null)
    
    const requestPromise = (async () => {
      try {
        const response = await fetch('/api/ai/suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            type: 'reply',
            userId: userProfile?.id,
            context: {
              parentComment,
              parentAuthor,
              replyText,
              suggestionType: 'reply'
            }
          })
        })
        
        const data = await response.json()
        
        if (data.success) {
          console.log('Reply suggestions received:', data.suggestions)
          // Store reply suggestions in general suggestions array for simplicity
          set({ suggestions: data.suggestions || [] })
        } else {
          console.error('Reply suggestions error:', data.error)
          state.setError(type, data.error)
          set({ suggestions: [] })
        }
        
        return data
      } catch (error) {
        state.setError(type, error.message)
        throw error
      } finally {
        state.setLoading(type, false)
        // Remove from active requests
        set(currentState => ({
          activeRequests: { ...currentState.activeRequests, [requestKey]: undefined }
        }))
      }
    })()
    
    // Store the promise to prevent duplicate requests
    set(currentState => ({
      activeRequests: { ...currentState.activeRequests, [requestKey]: requestPromise }
    }))
    
    return requestPromise
  },
  
  // Getters
  getSuggestions: (type) => get().suggestions[type] || [],
  isLoading: (type) => get().loading[type] || false,
  getError: (type) => get().errors[type] || null,
  
  // Clear suggestions
  clearSuggestions: (type) => set(state => ({
    suggestions: { ...state.suggestions, [type]: [] },
    errors: { ...state.errors, [type]: null }
  })),
  
  // Clear all
  clearAll: () => set({ suggestions: {}, loading: {}, errors: {}, activeRequests: {} })
}))

export default useAISuggestionStore