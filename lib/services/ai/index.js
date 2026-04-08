/**
 * AI Services Module Index
 * 
 * This module provides unified access to all AI services.
 * Instead of importing from scattered files, use this index:
 * 
 * Example:
 *   import { unifiedAIService, aiServiceUtils } from '@/lib/services/ai'
 *   
 *   const suggestions = await unifiedAIService.getSearchSuggestions('query');
 */

// Export unified service (primary export)
export { unifiedAIService, AIServiceInterface, aiServiceUtils } from './unified-ai-interface';

// Export individual services for advanced use cases (backward compatibility)
// These should not be imported directly in new code
export { default as aiSuggestionService } from '@/lib/services/ai-suggestion-service';
export { dynamicAISuggestionService } from '@/lib/services/dynamic-ai-suggestion-service';

// Re-export common utilities that were scattered across files
export const commonAIUtils = {
  /**
   * Parse and validate suggestion responses
   */
  validateAndParseResponse(response) {
    if (!response) return [];
    if (typeof response === 'string') {
      try {
        return JSON.parse(response);
      } catch {
        return response.split('\n').filter(s => s.trim());
      }
    }
    return Array.isArray(response) ? response : [];
  },

  /**
   * Format suggestion for display
   */
  formatSuggestion(suggestion) {
    if (typeof suggestion === 'string') return suggestion;
    if (suggestion && typeof suggestion === 'object') {
      return suggestion.text || suggestion.title || JSON.stringify(suggestion);
    }
    return String(suggestion);
  },

  /**
   * Batch process suggestions
   */
  batchProcessSuggestions(suggestions, processor) {
    if (!Array.isArray(suggestions)) return [];
    return suggestions.map(s => processor(s)).filter(Boolean);
  }
};

// Service selection strategy
export const selectAIService = (strategy = 'unified') => {
  switch (strategy) {
    case 'unified':
    case 'default':
      return unifiedAIService;
    case 'static':
      return aiSuggestionService;
    case 'dynamic':
      return dynamicAISuggestionService;
    default:
      console.warn(`Unknown AI service strategy: ${strategy}, using unified`);
      return unifiedAIService;
  }
};

// Default export
export default unifiedAIService;
