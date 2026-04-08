/**
 * =====================================================================================
 * CONTENT MODERATION HOOK - SHECONOMY PLATFORM
 * =====================================================================================
 * React hook for easy content moderation integration
 * Provides real-time content validation and user feedback
 * =====================================================================================
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import contentModerationService from '@/lib/services/content-moderation-service';
import { toast } from 'sonner';

export const useContentModeration = (options = {}) => {
  const {
    autoCheck = true,
    debounceMs = 500,
    showToasts = true,
    strictMode = false
  } = options;

  const [moderationState, setModerationState] = useState({
    isChecking: false,
    lastResult: null,
    violations: [],
    isAllowed: true,
    riskLevel: 'safe'
  });

  const [debounceTimer, setDebounceTimer] = useState(null);

  /**
   * Check content for violations
   */
  const checkContent = useCallback(async (content, contentType = 'general') => {
    if (!content || typeof content !== 'string') {
      setModerationState(prev => ({
        ...prev,
        isAllowed: true,
        violations: [],
        riskLevel: 'safe',
        lastResult: null
      }));
      return { isAllowed: true };
    }

    setModerationState(prev => ({ ...prev, isChecking: true }));

    try {
      let result;
      
      switch (contentType) {
        case 'product':
          result = await contentModerationService.moderateProduct(content);
          break;
        case 'shop':
          result = await contentModerationService.moderateShop(content);
          break;
        case 'post':
          result = await contentModerationService.moderatePost(content);
          break;
        case 'profile':
          result = await contentModerationService.moderateProfile(content);
          break;
        default:
          result = contentModerationService.quickCheck(content);
      }

      setModerationState(prev => ({
        ...prev,
        isChecking: false,
        lastResult: result,
        violations: result.violations || [],
        isAllowed: result.isAllowed,
        riskLevel: result.riskLevel || 'safe'
      }));

      // Show user feedback if enabled
      if (showToasts && !result.isAllowed) {
        const severityLevel = result.riskLevel;
        switch (severityLevel) {
          case 'low_risk':
            toast.warning('Content may need review - please check for compliance');
            break;
          case 'medium_risk':
            toast.error('Content contains prohibited material - please revise');
            break;
          case 'high_risk':
          case 'critical_risk':
            toast.error('Content violates platform policies and cannot be published');
            break;
        }
      }

      return result;
    } catch (error) {
      console.error('Content moderation error:', error);
      setModerationState(prev => ({
        ...prev,
        isChecking: false,
        lastResult: null,
        // In strict mode, block content on error; otherwise allow
        isAllowed: !strictMode
      }));

      if (showToasts) {
        toast.error('Unable to verify content - please try again');
      }

      return { isAllowed: !strictMode, error: error.message };
    }
  }, [showToasts, strictMode]);

  /**
   * Debounced content check for real-time validation
   */
  const checkContentDebounced = useCallback((content, contentType = 'general') => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      checkContent(content, contentType);
    }, debounceMs);

    setDebounceTimer(timer);
  }, [checkContent, debounceMs, debounceTimer]);

  /**
   * Quick validation for form fields
   */
  const validateField = useCallback((value) => {
    if (!value) return { isValid: true };
    
    const result = contentModerationService.quickCheck(value);
    return {
      isValid: result.isAllowed,
      hasViolations: result.hasViolations,
      violationCount: result.violationCount,
      maxSeverity: result.maxSeverity
    };
  }, []);

  /**
   * Get violation details for user guidance
   */
  const getViolationGuidance = useCallback(() => {
    if (!moderationState.violations.length) return null;

    return moderationState.violations.map(violation => ({
      category: violation.category,
      severity: violation.severity,
      guidance: getGuidanceMessage(violation),
      keywords: violation.matched_keywords || []
    }));
  }, [moderationState.violations]);

  /**
   * Check if content can be published
   */
  const canPublish = useMemo(() => {
    return moderationState.isAllowed && !moderationState.isChecking;
  }, [moderationState.isAllowed, moderationState.isChecking]);

  /**
   * Get user-friendly status message
   */
  const getStatusMessage = useCallback(() => {
    if (moderationState.isChecking) {
      return 'Checking content...';
    }

    if (!moderationState.lastResult) {
      return 'Content not checked';
    }

    if (moderationState.isAllowed) {
      return 'Content approved';
    }

    switch (moderationState.riskLevel) {
      case 'low_risk':
        return 'Content may need minor adjustments';
      case 'medium_risk':
        return 'Content requires revision';
      case 'high_risk':
        return 'Content contains prohibited material';
      case 'critical_risk':
        return 'Content violates platform policies';
      default:
        return 'Content status unknown';
    }
  }, [moderationState]);

  /**
   * Get status color for UI indicators
   */
  const getStatusColor = useCallback(() => {
    if (moderationState.isChecking) return 'blue';
    if (moderationState.isAllowed) return 'green';
    
    switch (moderationState.riskLevel) {
      case 'low_risk':
        return 'yellow';
      case 'medium_risk':
        return 'orange';
      case 'high_risk':
      case 'critical_risk':
        return 'red';
      default:
        return 'gray';
    }
  }, [moderationState]);

  /**
   * Reset moderation state
   */
  const reset = useCallback(() => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      setDebounceTimer(null);
    }
    
    setModerationState({
      isChecking: false,
      lastResult: null,
      violations: [],
      isAllowed: true,
      riskLevel: 'safe'
    });
  }, [debounceTimer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [debounceTimer]);

  return {
    // State
    isChecking: moderationState.isChecking,
    isAllowed: moderationState.isAllowed,
    violations: moderationState.violations,
    riskLevel: moderationState.riskLevel,
    canPublish,
    
    // Actions
    checkContent,
    checkContentDebounced,
    validateField,
    reset,
    
    // Utils
    getViolationGuidance,
    getStatusMessage,
    getStatusColor,
    
    // Raw data
    lastResult: moderationState.lastResult
  };
};

/**
 * Get user-friendly guidance message for violations
 */
function getGuidanceMessage(violation) {
  const guidanceMap = {
    'butcheries': 'Animal products and meat processing services are not permitted on this platform.',
    'counterfeit': 'Only authentic, licensed merchandise is allowed. Verify product authenticity.',
    'cryptocurrency': 'Cryptocurrency trading and digital currency services require special licensing.',
    'explosives': 'Any explosive materials or related services are strictly prohibited for safety reasons.',
    'gmo': 'Genetically modified organisms require special handling and disclosure.',
    'hazardous_chemicals': 'Hazardous chemicals and acids pose safety risks and are not permitted.',
    'liquor': 'Alcohol and intoxicating substances are restricted and require proper licensing.',
    'lock_breaking': 'Lock-breaking devices and security bypass tools are prohibited.',
    'lotteries': 'Lottery and gambling services require special licensing and regulatory approval.',
    'adult_content': 'Adult content and pornographic material are not permitted on this platform.',
    'drugs': 'Prescription drugs and controlled substances are strictly prohibited.',
    'spying': 'Surveillance equipment and spying devices are not allowed for privacy protection.',
    'tobacco': 'Tobacco products and smoking devices are prohibited on this platform.',
    'pirated_content': 'Only original, licensed content is permitted. Verify copyright ownership.',
    'ewaste': 'Electronic waste and scrap materials require special handling and certification.'
  };

  return guidanceMap[violation.category] || 'This content may violate platform policies. Please review and revise.';
}

/**
 * Hook for prohibited categories information
 */
export const useProhibitedCategories = () => {
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const allCategories = contentModerationService.getProhibitedCategories();
    setCategories(allCategories);
  }, []);

  const filteredCategories = useMemo(() => {
    if (!searchTerm) return categories;
    return contentModerationService.searchProhibitedCategories(searchTerm);
  }, [categories, searchTerm]);

  return {
    categories: filteredCategories,
    searchTerm,
    setSearchTerm,
    totalCount: categories.length
  };
};

/**
 * Hook for moderation reports
 */
export const useModerationReport = () => {
  const generateReport = useCallback((contentData, moderationResult) => {
    return contentModerationService.generateModerationReport(contentData, moderationResult);
  }, []);

  return { generateReport };
};