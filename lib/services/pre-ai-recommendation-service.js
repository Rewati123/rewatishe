/**
 * Pre-AI Recommendation Service
 * Provides intelligent suggestions across the platform without external AI APIs
 * Uses rule-based logic, user patterns, and content analysis
 */

class PreAIRecommendationService {
  constructor() {
    this.cache = new Map()
    this.userPatterns = new Map()
    this.contentAnalyzer = new ContentAnalyzer()
  }

  // ===== POST CREATION RECOMMENDATIONS =====

  /**
   * Get LinkedIn-style post creation recommendations
   */
  getPostCreationRecommendations(context = {}) {
    const { userProfile, recentPosts = [], time, industry, postType = 'update' } = context
    
    const recommendations = []

    // Content type recommendations
    if (postType === 'update') {
      recommendations.push(...this.getContentTypeRecommendations(userProfile))
    }

    // Timing recommendations
    recommendations.push(...this.getOptimalPostingTimeRecommendations(time, userProfile))

    // Industry-specific suggestions
    if (industry || userProfile?.industry) {
      recommendations.push(...this.getIndustrySpecificSuggestions(industry || userProfile.industry))
    }

    // Engagement boosting tips
    recommendations.push(...this.getEngagementBoostingTips(recentPosts))

    // Hashtag recommendations
    recommendations.push(...this.getHashtagRecommendations(userProfile, postType))

    return {
      recommendations: recommendations.slice(0, 5), // Limit to top 5
      category: 'post_creation',
      priority: 'medium'
    }
  }

  getContentTypeRecommendations(userProfile) {
    const contentTypes = [
      {
        type: 'industry_insight',
        title: 'Share an industry insight',
        description: 'Share your perspective on recent trends in your field',
        example: 'Just noticed how AI is transforming customer service...',
        engagement_boost: '+40%'
      },
      {
        type: 'behind_scenes',
        title: 'Show behind the scenes',
        description: 'Give your audience a peek into your work process',
        example: 'Working late on this exciting project...',
        engagement_boost: '+25%'
      },
      {
        type: 'ask_question',
        title: 'Ask your network a question',
        description: 'Questions get 3x more comments than statements',
        example: 'What\'s the biggest challenge you\'re facing with...?',
        engagement_boost: '+60%'
      },
      {
        type: 'celebrate_achievement',
        title: 'Celebrate a win',
        description: 'People love celebrating success stories',
        example: 'Thrilled to announce that our team just...',
        engagement_boost: '+35%'
      }
    ]

    return contentTypes.map(type => ({
      ...type,
      category: 'content_type',
      actionable: true
    }))
  }

  getOptimalPostingTimeRecommendations(currentTime, userProfile) {
    const recommendations = []
    const hour = new Date(currentTime || Date.now()).getHours()
    const day = new Date(currentTime || Date.now()).getDay()

    // Best times based on general engagement data
    const optimalTimes = {
      business: { hours: [8, 12, 17], days: [1, 2, 3, 4] }, // Mon-Thu, 8AM, 12PM, 5PM
      personal: { hours: [7, 12, 18, 20], days: [0, 6] }, // Weekend, 7AM, 12PM, 6PM, 8PM
      global: { hours: [9, 13, 16], days: [1, 2, 3] } // Tue-Thu, 9AM, 1PM, 4PM
    }

    const profileType = userProfile?.role === 'vendor' ? 'business' : 'personal'
    const optimal = optimalTimes[profileType]

    if (!optimal.hours.includes(hour)) {
      const nextOptimal = optimal.hours.find(h => h > hour) || optimal.hours[0]
      recommendations.push({
        type: 'timing',
        title: 'Consider posting later for better reach',
        description: `Posts at ${nextOptimal}:00 typically get 30% more engagement`,
        category: 'timing',
        actionable: true,
        suggestion: `Wait until ${nextOptimal}:00 for optimal engagement`
      })
    }

    if (!optimal.days.includes(day)) {
      recommendations.push({
        type: 'timing',
        title: 'Weekend posts have different engagement',
        description: 'Weekend posts get more personal engagement but less business reach',
        category: 'timing',
        actionable: false
      })
    }

    return recommendations
  }

  getIndustrySpecificSuggestions(industry) {
    const industryTips = {
      technology: [
        'Share code snippets or tech tips',
        'Discuss emerging technologies',
        'Comment on tech news and trends',
        'Show your development process'
      ],
      marketing: [
        'Share campaign results and insights',
        'Discuss marketing trends',
        'Provide tips and strategies',
        'Showcase creative work'
      ],
      design: [
        'Show your design process',
        'Share before/after comparisons',
        'Discuss design principles',
        'Feature client work (with permission)'
      ],
      business: [
        'Share business insights',
        'Discuss leadership challenges',
        'Provide industry analysis',
        'Share growth strategies'
      ],
      default: [
        'Share professional insights',
        'Discuss industry trends',
        'Provide valuable tips',
        'Show your expertise'
      ]
    }

    const tips = industryTips[industry.toLowerCase()] || industryTips.default

    return tips.map((tip, index) => ({
      type: 'industry_tip',
      title: tip,
      description: `Industry-specific content performs 45% better`,
      category: 'industry',
      actionable: true,
      priority: index === 0 ? 'high' : 'medium'
    }))
  }

  getEngagementBoostingTips(recentPosts = []) {
    const tips = [
      {
        type: 'add_media',
        title: 'Add an image or video',
        description: 'Posts with media get 2.3x more engagement',
        condition: () => true
      },
      {
        type: 'use_hashtags',
        title: 'Add 3-5 relevant hashtags',
        description: 'Hashtags increase discoverability by 70%',
        condition: () => true
      },
      {
        type: 'tag_people',
        title: 'Tag relevant people or companies',
        description: 'Tagged posts get 6x more engagement',
        condition: () => true
      },
      {
        type: 'ask_question',
        title: 'End with a question',
        description: 'Questions generate 3x more comments',
        condition: () => true
      },
      {
        type: 'add_emoji',
        title: 'Use emojis strategically',
        description: 'Posts with emojis get 25% more engagement',
        condition: () => true
      }
    ]

    return tips
      .filter(tip => tip.condition())
      .map(tip => ({
        ...tip,
        category: 'engagement',
        actionable: true
      }))
  }

  getHashtagRecommendations(userProfile, postType) {
    const trendingHashtags = {
      business: ['#entrepreneurship', '#business', '#leadership', '#innovation', '#growth'],
      technology: ['#tech', '#innovation', '#coding', '#ai', '#future'],
      design: ['#design', '#creative', '#ui', '#ux', '#branding'],
      marketing: ['#marketing', '#digital', '#social', '#content', '#strategy'],
      default: ['#professional', '#networking', '#career', '#industry', '#success']
    }

    const industry = userProfile?.industry?.toLowerCase() || 'default'
    const hashtags = trendingHashtags[industry] || trendingHashtags.default

    return [{
      type: 'hashtags',
      title: 'Trending hashtags for your industry',
      description: `${hashtags.slice(0, 3).join(', ')} are trending in ${industry}`,
      suggestions: hashtags,
      category: 'hashtags',
      actionable: true
    }]
  }

  // ===== COMMENT RECOMMENDATIONS =====

  getCommentRecommendations(context = {}) {
    const { postContent, postAuthor, userProfile, conversationHistory = [] } = context

    const recommendations = []

    // Comment type suggestions
    recommendations.push(...this.getCommentTypeRecommendations(postContent))

    // Engagement recommendations
    recommendations.push(...this.getCommentEngagementTips())

    // Professional tone suggestions
    if (userProfile?.role === 'vendor' || postAuthor?.role === 'vendor') {
      recommendations.push(...this.getProfessionalCommentTips())
    }

    return {
      recommendations: recommendations.slice(0, 4),
      category: 'commenting',
      priority: 'medium'
    }
  }

  getCommentTypeRecommendations(postContent) {
    const contentAnalysis = this.contentAnalyzer.analyzePost(postContent)
    
    const recommendations = []

    if (contentAnalysis.isQuestion) {
      recommendations.push({
        type: 'answer_question',
        title: 'Provide a helpful answer',
        description: 'Direct answers get the most appreciation',
        example: 'Based on my experience...',
        category: 'comment_type'
      })
    }

    if (contentAnalysis.isAchievement) {
      recommendations.push({
        type: 'congratulate',
        title: 'Congratulate the achievement',
        description: 'Positive engagement builds stronger connections',
        example: 'Congratulations! This is fantastic...',
        category: 'comment_type'
      })
    }

    if (contentAnalysis.hasInsight) {
      recommendations.push({
        type: 'add_perspective',
        title: 'Add your perspective',
        description: 'Share your experience or viewpoint',
        example: 'I\'ve found that...',
        category: 'comment_type'
      })
    }

    return recommendations
  }

  getCommentEngagementTips() {
    return [
      {
        type: 'be_specific',
        title: 'Be specific and detailed',
        description: 'Detailed comments get 2x more likes',
        example: 'Instead of "Great post!", explain what specifically resonated with you',
        category: 'engagement'
      },
      {
        type: 'ask_follow_up',
        title: 'Ask a follow-up question',
        description: 'Questions encourage further discussion',
        example: 'What made you decide to take this approach?',
        category: 'engagement'
      }
    ]
  }

  getProfessionalCommentTips() {
    return [
      {
        type: 'professional_tone',
        title: 'Maintain professional tone',
        description: 'Professional comments reflect your brand',
        category: 'professionalism'
      },
      {
        type: 'add_value',
        title: 'Add value to the conversation',
        description: 'Share insights, resources, or experiences',
        category: 'professionalism'
      }
    ]
  }

  // ===== PROFILE RECOMMENDATIONS =====

  getProfileRecommendations(userProfile = {}) {
    const recommendations = []
    const completionScore = this.calculateProfileCompleteness(userProfile)

    // Profile completion recommendations
    if (completionScore < 100) {
      recommendations.push(...this.getProfileCompletionRecommendations(userProfile))
    }

    // Profile optimization recommendations
    recommendations.push(...this.getProfileOptimizationRecommendations(userProfile))

    // Professional branding recommendations
    if (userProfile.role === 'vendor') {
      recommendations.push(...this.getProfessionalBrandingRecommendations(userProfile))
    }

    return {
      recommendations: recommendations.slice(0, 6),
      completionScore,
      category: 'profile',
      priority: completionScore < 70 ? 'high' : 'medium'
    }
  }

  calculateProfileCompleteness(profile) {
    const fields = {
      full_name: 10,
      headline: 15,
      bio: 20,
      avatar_url: 15,
      cover_url: 10,
      location: 10,
      website_url: 5,
      social_links: 15
    }

    let score = 0
    Object.entries(fields).forEach(([field, weight]) => {
      if (profile[field] && profile[field].toString().length > 0) {
        score += weight
      }
    })

    return Math.min(score, 100)
  }

  getProfileCompletionRecommendations(profile) {
    const recommendations = []

    if (!profile.avatar_url) {
      recommendations.push({
        type: 'add_photo',
        title: 'Add a professional photo',
        description: 'Profiles with photos get 14x more views',
        action: 'upload_avatar',
        priority: 'high',
        category: 'completion'
      })
    }

    if (!profile.headline || profile.headline.length < 10) {
      recommendations.push({
        type: 'write_headline',
        title: 'Write a compelling headline',
        description: 'Headlines help people understand what you do',
        action: 'edit_headline',
        example: 'e.g., "Helping women entrepreneurs build successful online businesses"',
        priority: 'high',
        category: 'completion'
      })
    }

    if (!profile.bio || profile.bio.length < 50) {
      recommendations.push({
        type: 'write_bio',
        title: 'Add a detailed bio',
        description: 'Complete bios increase profile engagement by 30%',
        action: 'edit_bio',
        priority: 'medium',
        category: 'completion'
      })
    }

    if (!profile.location) {
      recommendations.push({
        type: 'add_location',
        title: 'Add your location',
        description: 'Location helps with local networking opportunities',
        action: 'edit_location',
        priority: 'medium',
        category: 'completion'
      })
    }

    return recommendations
  }

  getProfileOptimizationRecommendations(profile) {
    const recommendations = []

    // SEO optimization
    if (profile.bio && !this.contentAnalyzer.hasKeywords(profile.bio)) {
      recommendations.push({
        type: 'optimize_keywords',
        title: 'Add relevant keywords to your bio',
        description: 'Keywords help people find your profile',
        category: 'optimization',
        suggestions: this.getIndustryKeywords(profile.industry)
      })
    }

    // Social proof
    if (!profile.website_url && profile.role === 'vendor') {
      recommendations.push({
        type: 'add_website',
        title: 'Add your website or portfolio',
        description: 'External links provide credibility',
        category: 'optimization'
      })
    }

    return recommendations
  }

  getProfessionalBrandingRecommendations(profile) {
    return [
      {
        type: 'consistent_branding',
        title: 'Maintain consistent branding',
        description: 'Use the same photo and colors across platforms',
        category: 'branding'
      },
      {
        type: 'showcase_expertise',
        title: 'Showcase your expertise',
        description: 'Highlight your unique skills and experience',
        category: 'branding'
      }
    ]
  }

  // ===== LISTING RECOMMENDATIONS =====

  getListingRecommendations(listingData = {}, shopProfile = {}) {
    const recommendations = []

    // Basic optimization
    recommendations.push(...this.getBasicListingOptimization(listingData))

    // SEO recommendations
    recommendations.push(...this.getListingSEORecommendations(listingData))

    // Pricing recommendations
    if (listingData.price) {
      recommendations.push(...this.getPricingRecommendations(listingData))
    }

    // Image recommendations
    recommendations.push(...this.getImageRecommendations(listingData))

    return {
      recommendations: recommendations.slice(0, 8),
      category: 'listing',
      priority: 'high'
    }
  }

  getBasicListingOptimization(listing) {
    const recommendations = []

    if (!listing.title || listing.title.length < 10) {
      recommendations.push({
        type: 'improve_title',
        title: 'Write a descriptive title',
        description: 'Detailed titles get 40% more clicks',
        example: 'Instead of "T-shirt", use "Comfortable Cotton T-shirt for Women - Available in 5 Colors"',
        category: 'optimization',
        priority: 'high'
      })
    }

    if (!listing.description || listing.description.length < 100) {
      recommendations.push({
        type: 'expand_description',
        title: 'Add detailed description',
        description: 'Comprehensive descriptions increase conversions by 30%',
        suggestions: [
          'Material and quality details',
          'Size and dimension information',
          'Usage instructions or care tips',
          'What makes your product unique'
        ],
        category: 'optimization',
        priority: 'high'
      })
    }

    if (!listing.tags || listing.tags.length < 3) {
      recommendations.push({
        type: 'add_tags',
        title: 'Add relevant tags',
        description: 'Tags help customers find your products',
        suggestions: this.generateProductTags(listing),
        category: 'optimization',
        priority: 'medium'
      })
    }

    return recommendations
  }

  getListingSEORecommendations(listing) {
    const recommendations = []

    // Keyword optimization
    if (listing.title && !this.contentAnalyzer.hasKeywords(listing.title)) {
      recommendations.push({
        type: 'optimize_title_keywords',
        title: 'Include search keywords in title',
        description: 'Keywords in titles improve search ranking',
        suggestions: this.getProductKeywords(listing.category),
        category: 'seo'
      })
    }

    // Meta description
    if (!listing.meta_description) {
      recommendations.push({
        type: 'add_meta_description',
        title: 'Add SEO meta description',
        description: 'Meta descriptions appear in search results',
        example: 'A compelling 150-160 character description that includes your main keywords',
        category: 'seo'
      })
    }

    return recommendations
  }

  getPricingRecommendations(listing) {
    const recommendations = []
    
    // Competitive pricing analysis (simplified)
    const priceAnalysis = this.analyzePricing(listing.price, listing.category)
    
    if (priceAnalysis.isHigher) {
      recommendations.push({
        type: 'pricing_analysis',
        title: 'Your price is above market average',
        description: 'Consider highlighting premium features to justify the price',
        suggestions: [
          'Emphasize quality and materials',
          'Highlight unique features',
          'Offer value-added services'
        ],
        category: 'pricing'
      })
    }

    if (priceAnalysis.isLower) {
      recommendations.push({
        type: 'pricing_opportunity',
        title: 'Pricing opportunity identified',
        description: 'You could potentially increase your price',
        category: 'pricing'
      })
    }

    // Bundle recommendations
    recommendations.push({
      type: 'create_bundles',
      title: 'Consider creating product bundles',
      description: 'Bundles can increase average order value by 25%',
      category: 'pricing'
    })

    return recommendations
  }

  getImageRecommendations(listing) {
    const recommendations = []
    const imageCount = listing.images?.length || 0

    if (imageCount === 0) {
      recommendations.push({
        type: 'add_images',
        title: 'Add product images',
        description: 'Products with images sell 10x better',
        priority: 'critical',
        category: 'images'
      })
    } else if (imageCount < 3) {
      recommendations.push({
        type: 'add_more_images',
        title: 'Add more product images',
        description: 'Products with 5+ images have higher conversion rates',
        suggestions: [
          'Show different angles',
          'Include close-up details',
          'Show the product in use',
          'Add lifestyle photos'
        ],
        category: 'images'
      })
    }

    return recommendations
  }

  // ===== MARKETING TIPS FOR VENDORS =====

  getMarketingTips(shopProfile = {}, salesData = {}) {
    const tips = []

    // Basic marketing strategies
    tips.push(...this.getBasicMarketingStrategies())

    // Social media tips
    tips.push(...this.getSocialMediaTips(shopProfile))

    // Customer retention tips
    tips.push(...this.getCustomerRetentionTips(salesData))

    // Sales optimization tips
    tips.push(...this.getSalesOptimizationTips(salesData))

    return {
      tips: tips.slice(0, 10),
      category: 'marketing',
      priority: 'high'
    }
  }

  getBasicMarketingStrategies() {
    return [
      {
        type: 'content_marketing',
        title: 'Start content marketing',
        description: 'Share valuable content to attract customers',
        tactics: [
          'Write blog posts about your industry',
          'Create how-to guides for your products',
          'Share behind-the-scenes content',
          'Post customer success stories'
        ],
        expectedROI: '300%',
        difficulty: 'Medium',
        timeframe: '2-3 months'
      },
      {
        type: 'email_marketing',
        title: 'Build an email list',
        description: 'Email marketing has the highest ROI of all marketing channels',
        tactics: [
          'Create a newsletter signup form',
          'Offer a discount for first-time subscribers',
          'Send weekly product updates',
          'Share exclusive offers with subscribers'
        ],
        expectedROI: '4400%',
        difficulty: 'Easy',
        timeframe: '1 month'
      },
      {
        type: 'influencer_collaboration',
        title: 'Partner with micro-influencers',
        description: 'Micro-influencers have higher engagement rates',
        tactics: [
          'Find influencers in your niche',
          'Offer product exchanges',
          'Create affiliate programs',
          'Collaborate on content creation'
        ],
        expectedROI: '520%',
        difficulty: 'Medium',
        timeframe: '1-2 months'
      }
    ]
  }

  getSocialMediaTips(shopProfile) {
    return [
      {
        type: 'consistent_posting',
        title: 'Post consistently on social media',
        description: 'Consistent posting increases engagement by 70%',
        tactics: [
          'Create a content calendar',
          'Post at optimal times for your audience',
          'Use relevant hashtags',
          'Engage with your followers regularly'
        ],
        platforms: ['Instagram', 'Facebook', 'LinkedIn'],
        difficulty: 'Easy',
        timeframe: 'Ongoing'
      },
      {
        type: 'user_generated_content',
        title: 'Encourage user-generated content',
        description: 'UGC has 6.9x higher engagement than brand content',
        tactics: [
          'Create a branded hashtag',
          'Run contests and giveaways',
          'Feature customer photos',
          'Offer incentives for sharing'
        ],
        difficulty: 'Medium',
        timeframe: '2-4 weeks'
      }
    ]
  }

  getCustomerRetentionTips(salesData) {
    return [
      {
        type: 'loyalty_program',
        title: 'Create a customer loyalty program',
        description: 'Loyal customers spend 67% more than new ones',
        tactics: [
          'Offer points for purchases',
          'Provide exclusive discounts',
          'Create VIP tiers',
          'Send personalized offers'
        ],
        difficulty: 'Medium',
        timeframe: '1-2 months'
      },
      {
        type: 'follow_up_emails',
        title: 'Send follow-up emails after purchase',
        description: 'Follow-ups can increase repeat purchases by 25%',
        tactics: [
          'Send thank you emails',
          'Ask for product reviews',
          'Suggest complementary products',
          'Provide care instructions'
        ],
        difficulty: 'Easy',
        timeframe: '1 week'
      }
    ]
  }

  getSalesOptimizationTips(salesData) {
    return [
      {
        type: 'ab_test_prices',
        title: 'A/B test your pricing',
        description: 'Small price changes can significantly impact sales',
        tactics: [
          'Test different price points',
          'Try bundle pricing',
          'Experiment with discounts',
          'Monitor conversion rates'
        ],
        difficulty: 'Medium',
        timeframe: '2-4 weeks'
      },
      {
        type: 'optimize_checkout',
        title: 'Optimize your checkout process',
        description: 'Checkout optimization can reduce cart abandonment by 35%',
        tactics: [
          'Simplify the checkout form',
          'Offer multiple payment options',
          'Display security badges',
          'Provide guest checkout option'
        ],
        difficulty: 'Hard',
        timeframe: '1-2 months'
      }
    ]
  }

  // ===== UTILITY METHODS =====

  generateProductTags(listing) {
    const category = listing.category?.toLowerCase() || ''
    const title = listing.title?.toLowerCase() || ''
    
    const categoryTags = {
      clothing: ['fashion', 'style', 'apparel', 'clothing', 'wear'],
      electronics: ['tech', 'electronic', 'gadget', 'device', 'technology'],
      home: ['home', 'decor', 'furniture', 'living', 'interior'],
      beauty: ['beauty', 'cosmetics', 'skincare', 'makeup', 'wellness'],
      default: ['quality', 'handmade', 'unique', 'special', 'premium']
    }

    return categoryTags[category] || categoryTags.default
  }

  getProductKeywords(category) {
    const keywords = {
      clothing: ['women clothing', 'fashion', 'trendy', 'comfortable', 'stylish'],
      electronics: ['electronic device', 'technology', 'gadget', 'digital', 'smart'],
      home: ['home decor', 'furniture', 'interior design', 'living space', 'decoration'],
      beauty: ['beauty product', 'cosmetics', 'skincare', 'natural', 'organic'],
      default: ['handmade', 'quality', 'unique', 'artisan', 'special']
    }

    return keywords[category?.toLowerCase()] || keywords.default
  }

  getIndustryKeywords(industry) {
    const keywords = {
      technology: ['software', 'development', 'innovation', 'digital', 'tech'],
      marketing: ['marketing', 'branding', 'strategy', 'growth', 'digital'],
      design: ['design', 'creative', 'visual', 'ui', 'ux'],
      business: ['business', 'entrepreneur', 'leadership', 'strategy', 'growth'],
      default: ['professional', 'expert', 'experienced', 'skilled', 'qualified']
    }

    return keywords[industry?.toLowerCase()] || keywords.default
  }

  analyzePricing(price, category) {
    // Simplified pricing analysis
    // In a real implementation, this would compare against market data
    const averagePrices = {
      clothing: 50,
      electronics: 200,
      home: 100,
      beauty: 30,
      default: 75
    }

    const averagePrice = averagePrices[category?.toLowerCase()] || averagePrices.default
    const variance = 0.2 // 20% variance threshold

    return {
      isHigher: price > averagePrice * (1 + variance),
      isLower: price < averagePrice * (1 - variance),
      marketAverage: averagePrice,
      suggestion: price > averagePrice ? 'highlight_value' : 'consider_increase'
    }
  }
}

// Content analyzer helper class
class ContentAnalyzer {
  analyzePost(content) {
    if (!content) return {}

    const lowerContent = content.toLowerCase()
    
    return {
      isQuestion: lowerContent.includes('?') || lowerContent.includes('what') || lowerContent.includes('how'),
      isAchievement: lowerContent.includes('excited') || lowerContent.includes('proud') || lowerContent.includes('announce'),
      hasInsight: lowerContent.includes('learned') || lowerContent.includes('discovered') || lowerContent.includes('found'),
      sentiment: this.analyzeSentiment(content),
      length: content.length,
      hasHashtags: content.includes('#'),
      hasMentions: content.includes('@')
    }
  }

  analyzeSentiment(content) {
    const positiveWords = ['great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'excited']
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'disappointed', 'frustrated']
    
    const lowerContent = content.toLowerCase()
    const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length
    const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length
    
    if (positiveCount > negativeCount) return 'positive'
    if (negativeCount > positiveCount) return 'negative'
    return 'neutral'
  }

  hasKeywords(text) {
    // Simple keyword detection - checks for industry terms
    const commonKeywords = ['expert', 'professional', 'experienced', 'skilled', 'specialist']
    const lowerText = text.toLowerCase()
    return commonKeywords.some(keyword => lowerText.includes(keyword))
  }
}

// Export singleton instance
export default new PreAIRecommendationService()
