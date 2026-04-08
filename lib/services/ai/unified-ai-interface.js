/**
 * Unified AI Services Interface
 * 
 * Consolidates duplicate AI suggestion functions across multiple services.
 * Provides a single interface that can route to different backends (static, dynamic, OpenAI, etc.)
 * 
 * This module reduces duplication by providing:
 * - Unified function signatures
 * - Shared utility functions
 * - Backend selection strategy
 * - Fallback mechanisms
 */

import { aiSuggestionService } from './ai-suggestion-service';
import { dynamicAISuggestionService } from './dynamic-ai-suggestion-service';

/**
 * Base AI Service Interface
 * All AI services should implement these methods
 */
class AIServiceInterface {
  /**
   * Get search suggestions based on user input
   */
  async getSearchSuggestions(searchTerm, context = {}) {
    throw new Error('getSearchSuggestions must be implemented');
  }

  /**
   * Get product suggestions for a category or search
   */
  async getProductSuggestions(productTitle, context = {}) {
    throw new Error('getProductSuggestions must be implemented');
  }

  /**
   * Get community post suggestions based on content
   */
  async getCommunityPostSuggestions(postContent, postType, context = {}) {
    throw new Error('getCommunityPostSuggestions must be implemented');
  }

  /**
   * Get dynamic suggestions for any context
   */
  async getDynamicSuggestions(input, context = {}) {
    throw new Error('getDynamicSuggestions must be implemented');
  }

  /**
   * Get placeholder text suggestions
   */
  getPlaceholders(context = {}) {
    throw new Error('getPlaceholders must be implemented');
  }
}

/**
 * Unified AI Service with strategy pattern
 * Routes requests to appropriate backend based on availability and config
 */
class UnifiedAIService extends AIServiceInterface {
  constructor() {
    super();
    this.primaryBackend = null;
    this.fallbackBackend = null;
    this.initializeBackends();
  }

  /**
   * Initialize backends based on environment and availability
   */
  initializeBackends() {
    // Prefer dynamic (Supabase) backend first, then fall back to static
    this.primaryBackend = dynamicAISuggestionService || aiSuggestionService;
    this.fallbackBackend = aiSuggestionService;
  }

  /**
   * Execute with fallback
   */
  async executeWithFallback(primaryFn, fallbackFn) {
    try {
      if (primaryFn) {
        return await primaryFn();
      }
    } catch (error) {
      console.warn('Primary AI backend failed, using fallback:', error.message);
    }

    try {
      if (fallbackFn) {
        return await fallbackFn();
      }
    } catch (fallbackError) {
      console.error('Both AI backends failed:', fallbackError.message);
      return [];
    }
  }

  /**
   * Get search suggestions with fallback
   */
  async getSearchSuggestions(searchTerm, context = {}) {
    return this.executeWithFallback(
      () => this.primaryBackend?.getSearchSuggestions?.(searchTerm, context),
      () => this.fallbackBackend?.getSearchSuggestions?.(searchTerm, context)
    );
  }

  /**
   * Get product suggestions with fallback
   */
  async getProductSuggestions(productTitle, context = {}) {
    return this.executeWithFallback(
      () => this.primaryBackend?.getProductSuggestions?.(productTitle, context),
      () => this.fallbackBackend?.getProductSuggestions?.(productTitle, context)
    );
  }

  /**
   * Get community post suggestions with fallback
   */
  async getCommunityPostSuggestions(postContent, postType, context = {}) {
    return this.executeWithFallback(
      () => this.primaryBackend?.getCommunityPostSuggestions?.(postContent, postType, context),
      () => this.fallbackBackend?.getCommunityPostSuggestions?.(postContent, postType, context)
    );
  }

  /**
   * Get dynamic suggestions with fallback
   */
  async getDynamicSuggestions(input, context = {}) {
    return this.executeWithFallback(
      () => this.primaryBackend?.getDynamicSuggestions?.(input, context),
      () => this.fallbackBackend?.getDynamicSuggestions?.(input, context)
    );
  }

  /**
   * Get placeholder text suggestions
   */
  getPlaceholders(context = {}) {
    try {
      return this.primaryBackend?.getPlaceholders?.(context) || this.fallbackBackend?.getPlaceholders?.(context) || {};
    } catch (error) {
      console.warn('Failed to get placeholders:', error.message);
      return {};
    }
  }
}

/**
 * Shared AI utility functions
 * Used by all AI services to reduce code duplication
 */
export const aiServiceUtils = {
  /**
   * Validate and parse AI response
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
   * Extract keywords from text
   */
  extractKeywords(text, limit = 5) {
    if (!text) return [];
    const words = text.toLowerCase().split(/\s+/);
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'is', 'are', 'was', 'be']);
    
    const keywords = words
      .filter(w => w.length > 2 && !stopWords.has(w))
      .slice(0, limit);
    
    return [...new Set(keywords)];
  },

  /**
   * Detect sentiment of text
   */
  detectSentiment(text) {
    if (!text) return 'neutral';
    
    const positiveWords = /happy|great|awesome|love|excellent|amazing|wonderful|fantastic/i;
    const negativeWords = /sad|bad|hate|awful|terrible|horrible|worst|angry/i;
    
    if (positiveWords.test(text)) return 'positive';
    if (negativeWords.test(text)) return 'negative';
    return 'neutral';
  },

  /**
   * Extract topics from text
   */
  extractTopics(text) {
    if (!text) return [];
    
    const topicPatterns = {
      business: /business|startup|company|marketing|sales|revenue/i,
      technology: /tech|software|app|code|development|ai|machine learning/i,
      lifestyle: /travel|fitness|health|wellness|cooking|fashion/i,
      education: /learning|course|training|education|skill/i,
      entertainment: /movie|music|game|entertainment|show/i,
    };
    
    return Object.entries(topicPatterns)
      .filter(([_, pattern]) => pattern.test(text))
      .map(([topic]) => topic);
  }
};

// Create and export singleton instance
export const unifiedAIService = new UnifiedAIService();

export { AIServiceInterface };
