/**
 * =====================================================================================
 * CONTENT MODERATION SERVICE - SHECONOMY PLATFORM
 * =====================================================================================
 * Comprehensive content moderation system for products, services, and user content
 * Automatically detects and flags prohibited items based on the platform's guidelines
 * =====================================================================================
 */

import { 
  prohibitedCategories, 
  prohibitedPatterns, 
  severityLevels,
  checkProhibitedContent,
  getSeverityScore 
} from '@/lib/data/prohibited-items';

class ContentModerationService {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 10 * 60 * 1000; // 10 minutes
  }

  /**
   * Moderate product/service listing content
   */
  async moderateProduct(productData) {
    const { title, description, category, tags, specifications } = productData;
    
    // Combine all text content for analysis
    const contentToCheck = [
      title,
      description,
      category,
      ...(tags || []),
      ...(specifications ? Object.values(specifications) : [])
    ].filter(Boolean).join(' ');

    const violations = checkProhibitedContent(contentToCheck);
    const severityScore = getSeverityScore(violations);

    const result = {
      isAllowed: violations === null,
      violations: violations || [],
      severityScore,
      action: this.getRecommendedAction(severityScore),
      riskLevel: this.getRiskLevel(severityScore),
      checkedContent: {
        title: checkProhibitedContent(title),
        description: checkProhibitedContent(description),
        category: checkProhibitedContent(category),
        tags: tags ? checkProhibitedContent(tags.join(' ')) : null
      }
    };

    // Log high-risk content for review
    if (severityScore >= 3) {
      this.logHighRiskContent(productData, result);
    }

    return result;
  }

  /**
   * Moderate shop/business content
   */
  async moderateShop(shopData) {
    const { name, description, category, business_type, services } = shopData;
    
    const contentToCheck = [
      name,
      description,
      category,
      business_type,
      ...(services || [])
    ].filter(Boolean).join(' ');

    const violations = checkProhibitedContent(contentToCheck);
    const severityScore = getSeverityScore(violations);

    return {
      isAllowed: violations === null,
      violations: violations || [],
      severityScore,
      action: this.getRecommendedAction(severityScore),
      riskLevel: this.getRiskLevel(severityScore)
    };
  }

  /**
   * Moderate post content
   */
  async moderatePost(postData) {
    const { content, title, hashtags, images } = postData;
    
    const contentToCheck = [
      content,
      title,
      ...(hashtags || [])
    ].filter(Boolean).join(' ');

    const violations = checkProhibitedContent(contentToCheck);
    const severityScore = getSeverityScore(violations);

    // Additional checks for images (if image analysis is available)
    const imageViolations = images ? await this.checkImageContent(images) : [];

    return {
      isAllowed: violations === null && imageViolations.length === 0,
      violations: [...(violations || []), ...imageViolations],
      severityScore: Math.max(severityScore, getSeverityScore(imageViolations)),
      action: this.getRecommendedAction(severityScore),
      riskLevel: this.getRiskLevel(severityScore)
    };
  }

  /**
   * Moderate user profile content
   */
  async moderateProfile(profileData) {
    const { bio, headline, skills, experience, education } = profileData;
    
    const contentToCheck = [
      bio,
      headline,
      ...(skills || []),
      ...(experience ? experience.map(exp => `${exp.title} ${exp.description}`).flat() : []),
      ...(education ? education.map(edu => `${edu.degree} ${edu.institution}`).flat() : [])
    ].filter(Boolean).join(' ');

    const violations = checkProhibitedContent(contentToCheck);
    const severityScore = getSeverityScore(violations);

    return {
      isAllowed: violations === null,
      violations: violations || [],
      severityScore,
      action: this.getRecommendedAction(severityScore),
      riskLevel: this.getRiskLevel(severityScore)
    };
  }

  /**
   * Quick content check for real-time validation
   */
  quickCheck(content) {
    if (!content || typeof content !== 'string') return { isAllowed: true };
    
    const cacheKey = content.toLowerCase().slice(0, 100);
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheExpiry) {
      return cached.result;
    }

    const violations = checkProhibitedContent(content);
    const result = {
      isAllowed: violations === null,
      hasViolations: violations !== null,
      violationCount: violations ? violations.length : 0,
      maxSeverity: violations ? Math.max(...violations.map(v => severityLevels[v.severity]?.level || 1)) : 0
    };

    // Cache the result
    this.cache.set(cacheKey, {
      result,
      timestamp: Date.now()
    });

    return result;
  }

  /**
   * Get recommended action based on severity score
   */
  getRecommendedAction(severityScore) {
    switch (severityScore) {
      case 0:
        return 'allow';
      case 1:
        return 'warn_and_allow';
      case 2:
        return 'require_review';
      case 3:
        return 'block_and_suspend';
      case 4:
        return 'ban_and_report';
      default:
        return 'require_review';
    }
  }

  /**
   * Get risk level description
   */
  getRiskLevel(severityScore) {
    switch (severityScore) {
      case 0:
        return 'safe';
      case 1:
        return 'low_risk';
      case 2:
        return 'medium_risk';
      case 3:
        return 'high_risk';
      case 4:
        return 'critical_risk';
      default:
        return 'unknown';
    }
  }

  /**
   * Check image content (placeholder for future image analysis)
   */
  async checkImageContent(images) {
    // Placeholder for image moderation using AI services
    // This would integrate with services like Google Vision AI, AWS Rekognition, etc.
    return [];
  }

  /**
   * Log high-risk content for manual review
   */
  logHighRiskContent(content, moderationResult) {
    console.warn('🚨 High-risk content detected:', {
      timestamp: new Date().toISOString(),
      content: content,
      violations: moderationResult.violations,
      severityScore: moderationResult.severityScore,
      action: moderationResult.action
    });

    // In production, this would send to a moderation queue or alert system
  }

  /**
   * Get prohibited categories for display
   */
  getProhibitedCategories() {
    return prohibitedCategories.map(cat => ({
      id: cat.id,
      category: cat.category,
      title: cat.title,
      description: cat.description,
      severity: cat.severity,
      severityInfo: severityLevels[cat.severity]
    }));
  }

  /**
   * Search prohibited categories by keyword
   */
  searchProhibitedCategories(searchTerm) {
    if (!searchTerm) return [];
    
    const term = searchTerm.toLowerCase();
    return prohibitedCategories.filter(cat => 
      cat.category.toLowerCase().includes(term) ||
      cat.title.toLowerCase().includes(term) ||
      cat.description.toLowerCase().includes(term) ||
      cat.keywords.some(keyword => keyword.toLowerCase().includes(term))
    );
  }

  /**
   * Generate content moderation report
   */
  generateModerationReport(contentData, moderationResult) {
    return {
      timestamp: new Date().toISOString(),
      contentId: contentData.id || 'unknown',
      contentType: contentData.type || 'unknown',
      moderationResult,
      recommendations: this.getRecommendations(moderationResult),
      appealable: moderationResult.severityScore <= 2,
      reviewRequired: moderationResult.severityScore >= 2
    };
  }

  /**
   * Get recommendations based on moderation result
   */
  getRecommendations(moderationResult) {
    const recommendations = [];
    
    if (moderationResult.violations.length === 0) {
      recommendations.push("Content appears to comply with platform guidelines.");
      return recommendations;
    }

    moderationResult.violations.forEach(violation => {
      switch (violation.severity) {
        case 'low':
          recommendations.push(`Consider revising content related to ${violation.category} to ensure full compliance.`);
          break;
        case 'medium':
          recommendations.push(`Content related to ${violation.category} requires modification before publication.`);
          break;
        case 'high':
          recommendations.push(`Content contains ${violation.category} which is prohibited. Remove all related content.`);
          break;
        case 'critical':
          recommendations.push(`Content contains ${violation.category} which violates platform policies and may have legal implications.`);
          break;
      }
    });

    return recommendations;
  }

  /**
   * Clear moderation cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      maxSize: 1000, // Arbitrary limit
      hitRate: this.cacheHits / (this.cacheHits + this.cacheMisses) || 0
    };
  }
}

// Create and export singleton instance
const contentModerationService = new ContentModerationService();

export default contentModerationService;
export { ContentModerationService };