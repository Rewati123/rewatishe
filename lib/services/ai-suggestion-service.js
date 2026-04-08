"use client"

/**
 * AI-Powered Post Suggestion Service
 * Provides personalized content suggestions based on user profile and activity
 */

class AISuggestionService {
  constructor() {
    this.suggestions = {
      general: [
        "Share a professional milestone you achieved this week",
        "Ask your network for advice on a current challenge",
        "Share an industry insight or trend you've noticed recently",
        "Celebrate a team member or colleague's achievement",
        "Ask for recommendations on tools or resources",
        "Share a lesson learned from a recent project",
        "Post about a networking event or conference you attended",
        "Share tips that helped you grow professionally",
        "Ask a thought-provoking question about your industry",
        "Share a behind-the-scenes look at your work process"
      ],
      achievement: [
        "Completed a challenging project that taught me...",
        "Reached a milestone in my career journey today",
        "Successfully led a team through a difficult situation",
        "Earned a certification that will help me...",
        "Closed a significant deal that demonstrates...",
        "Launched a product that solves...",
        "Received recognition for my work in...",
        "Overcame a professional challenge by..."
      ],
      insight: [
        "The biggest lesson I learned about leadership is...",
        "Here's what I wish I knew earlier in my career:",
        "3 trends that will shape our industry in the next year:",
        "The most underrated skill in business today is...",
        "What successful remote work really looks like:",
        "The future of customer experience lies in...",
        "Why diversity drives better business outcomes:",
        "How to build resilience in uncertain times:"
      ],
      question: [
        "What's the best career advice you've ever received?",
        "How do you stay motivated during challenging times?",
        "What tools or apps have transformed your productivity?",
        "Which skills should professionals prioritize learning?",
        "How do you maintain work-life balance in a demanding role?",
        "What's your approach to continuous learning?",
        "How do you build meaningful professional relationships?",
        "What trends are you watching in our industry?"
      ],
      thoughtLeadership: [
        "The future of work is being redefined by...",
        "Here's how AI is transforming our industry:",
        "The key to successful digital transformation:",
        "Why company culture matters more than ever:",
        "Building sustainable business practices that...",
        "The evolution of customer expectations means...",
        "Innovation happens when we...",
        "The next big opportunity in our field is..."
      ]
    }

    this.industrySpecific = {
      technology: [
        "The impact of quantum computing on software development",
        "Why cybersecurity should be everyone's responsibility",
        "The role of edge computing in IoT solutions",
        "How low-code platforms are democratizing development",
        "The ethics of AI in decision-making systems"
      ],
      marketing: [
        "The shift from third-party to first-party data strategies",
        "Why authentic storytelling beats perfect content",
        "The rise of community-driven marketing approaches",
        "How to measure brand sentiment in the digital age",
        "The future of personalization without compromising privacy"
      ],
      finance: [
        "The impact of DeFi on traditional banking",
        "ESG investing: trend or fundamental shift?",
        "How fintech is democratizing financial services",
        "The role of data analytics in risk management",
        "Cryptocurrency adoption in corporate treasury"
      ],
      healthcare: [
        "The promise and challenges of telemedicine",
        "How AI is revolutionizing diagnostic accuracy",
        "The importance of health data interoperability",
        "Patient experience in the digital health era",
        "The future of preventive care and wellness"
      ]
    }

    this.timeBasedSuggestions = {
      monday: [
        "Starting the week with a new perspective on...",
        "Monday motivation: Here's what drives me to...",
        "Setting intentions for a productive week ahead",
        "Reflecting on last week's wins and learnings"
      ],
      friday: [
        "Friday reflection: The biggest lesson this week was...",
        "Wrapping up the week with gratitude for...",
        "What made this week successful was...",
        "Looking forward to the weekend and..."
      ],
      endOfMonth: [
        "Monthly reflection: Key achievements and learnings",
        "Goals for the upcoming month include...",
        "The biggest challenge this month taught me...",
        "Celebrating progress made this month on..."
      ],
      endOfYear: [
        "Looking back on a year of growth and learning",
        "The most significant professional development this year",
        "Key trends that shaped our industry this year",
        "Setting ambitious goals for the year ahead"
      ]
    }
  }

  /**
   * Get personalized suggestions based on user profile and context
   * @param {Object} userProfile - User profile data
   * @param {Object} context - Additional context (time, recent activity, etc.)
   * @returns {Array} Array of personalized suggestions
   */
  getPersonalizedSuggestions(userProfile = {}, context = {}) {
    const suggestions = []
    const { postType = 'general', industry, role, recentActivity } = context

    // Add general suggestions based on post type
    if (this.suggestions[postType]) {
      suggestions.push(...this.getRandomItems(this.suggestions[postType], 3))
    } else {
      suggestions.push(...this.getRandomItems(this.suggestions.general, 3))
    }

    // Add industry-specific suggestions
    if (industry && this.industrySpecific[industry.toLowerCase()]) {
      suggestions.push(...this.getRandomItems(this.industrySpecific[industry.toLowerCase()], 2))
    }

    // Add time-based suggestions
    const timeContext = this.getTimeContext()
    if (timeContext && this.timeBasedSuggestions[timeContext]) {
      suggestions.push(...this.getRandomItems(this.timeBasedSuggestions[timeContext], 1))
    }

    // Add role-specific suggestions
    if (role) {
      suggestions.push(...this.getRoleSpecificSuggestions(role))
    }

    // Personalize with user data
    const personalizedSuggestions = suggestions.map(suggestion => 
      this.personalizeSuggestion(suggestion, userProfile)
    )

    return this.shuffleArray(personalizedSuggestions).slice(0, 8)
  }

  /**
   * Get suggestions based on current time context
   * @returns {string|null} Time context key
   */
  getTimeContext() {
    const now = new Date()
    const dayOfWeek = now.getDay()
    const dayOfMonth = now.getDate()
    const month = now.getMonth()
    const isEndOfMonth = dayOfMonth >= 28
    const isEndOfYear = month === 11 && dayOfMonth >= 25

    if (isEndOfYear) return 'endOfYear'
    if (isEndOfMonth) return 'endOfMonth'
    if (dayOfWeek === 1) return 'monday'
    if (dayOfWeek === 5) return 'friday'
    return null
  }

  /**
   * Get role-specific suggestions
   * @param {string} role - User's role/position
   * @returns {Array} Role-specific suggestions
   */
  getRoleSpecificSuggestions(role) {
    const roleMap = {
      'manager': [
        "Leading by example: What this means to me",
        "How I approach difficult team conversations",
        "Building trust within remote teams"
      ],
      'developer': [
        "The code review process that changed my perspective",
        "Debugging techniques that save time and sanity",
        "Why clean code matters more than clever code"
      ],
      'designer': [
        "User research insights that surprised me",
        "The design decision that taught me the most",
        "Balancing creativity with business constraints"
      ],
      'consultant': [
        "The client feedback that changed my approach",
        "How to deliver difficult recommendations effectively",
        "Building long-term relationships in consulting"
      ]
    }

    const normalizedRole = role.toLowerCase()
    for (const [key, suggestions] of Object.entries(roleMap)) {
      if (normalizedRole.includes(key)) {
        return this.getRandomItems(suggestions, 1)
      }
    }

    return []
  }

  /**
   * Personalize a suggestion with user data
   * @param {string} suggestion - Base suggestion
   * @param {Object} userProfile - User profile data
   * @returns {string} Personalized suggestion
   */
  personalizeSuggestion(suggestion, userProfile) {
    let personalized = suggestion

    // Replace placeholders with user-specific data
    if (userProfile.industry) {
      personalized = personalized.replace(/our industry/g, `the ${userProfile.industry} industry`)
    }

    if (userProfile.company) {
      personalized = personalized.replace(/my company/g, userProfile.company)
    }

    if (userProfile.role) {
      personalized = personalized.replace(/my role/g, `my role as ${userProfile.role}`)
    }

    return personalized
  }

  /**
   * Get random items from an array
   * @param {Array} array - Source array
   * @param {number} count - Number of items to return
   * @returns {Array} Random items
   */
  getRandomItems(array, count) {
    const shuffled = this.shuffleArray([...array])
    return shuffled.slice(0, Math.min(count, array.length))
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   * @param {Array} array - Array to shuffle
   * @returns {Array} Shuffled array
   */
  shuffleArray(array) {
    const shuffled = [...array]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled
  }

  /**
   * Get trending topics and hashtags
   * @returns {Array} Trending topics
   */
  getTrendingTopics() {
    return [
      { tag: 'AI', description: 'Artificial Intelligence and Machine Learning' },
      { tag: 'RemoteWork', description: 'Remote and hybrid work trends' },
      { tag: 'Sustainability', description: 'Environmental and social responsibility' },
      { tag: 'DigitalTransformation', description: 'Technology adoption and change' },
      { tag: 'Leadership', description: 'Management and leadership insights' },
      { tag: 'Innovation', description: 'Creative solutions and new ideas' },
      { tag: 'Networking', description: 'Professional relationship building' },
      { tag: 'CareerGrowth', description: 'Professional development and advancement' }
    ]
  }

  /**
   * Get content suggestions based on recent engagement
   * @param {Array} recentPosts - User's recent posts
   * @param {Object} engagementData - Engagement metrics
   * @returns {Array} Engagement-based suggestions
   */
  getEngagementBasedSuggestions(recentPosts = [], engagementData = {}) {
    const suggestions = []

    // Analyze successful post types
    const successfulTypes = this.analyzeSuccessfulContent(recentPosts, engagementData)
    
    if (successfulTypes.includes('question')) {
      suggestions.push("Your questions generate great engagement! Try asking about industry trends.")
    }

    if (successfulTypes.includes('insight')) {
      suggestions.push("Your insights resonate well. Share more thought leadership content.")
    }

    if (successfulTypes.includes('achievement')) {
      suggestions.push("Celebrating wins works well for you. Share another professional milestone.")
    }

    return suggestions
  }

  /**
   * Analyze which content types perform best for the user
   * @param {Array} recentPosts - Recent posts
   * @param {Object} engagementData - Engagement metrics
   * @returns {Array} Successful post types
   */
  analyzeSuccessfulContent(recentPosts, engagementData) {
    // Simplified analysis - in real implementation, this would use ML algorithms
    const typePerformance = {}
    
    recentPosts.forEach(post => {
      const engagement = engagementData[post.id] || { likes: 0, comments: 0, shares: 0 }
      const score = engagement.likes + (engagement.comments * 2) + (engagement.shares * 3)
      
      if (!typePerformance[post.type]) {
        typePerformance[post.type] = { total: 0, count: 0 }
      }
      
      typePerformance[post.type].total += score
      typePerformance[post.type].count += 1
    })

    // Return types sorted by average performance
    return Object.entries(typePerformance)
      .map(([type, data]) => ({ type, average: data.total / data.count }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 3)
      .map(item => item.type)
  }

  /**
   * Get optimal posting time suggestions
   * @param {Object} userActivity - User's historical activity data
   * @returns {Object} Posting time recommendations
   */
  getOptimalPostingTimes(userActivity = {}) {
    // Default recommendations based on general LinkedIn data
    const defaultTimes = {
      bestDays: ['Tuesday', 'Wednesday', 'Thursday'],
      bestHours: ['8-10 AM', '12-2 PM', '5-6 PM'],
      timezone: 'local'
    }

    // In a real implementation, this would analyze user's historical data
    return {
      ...defaultTimes,
      personalized: userActivity.bestTimes || defaultTimes.bestHours,
      recommendation: "Based on general LinkedIn engagement patterns, consider posting during business hours on weekdays."
    }
  }
}

// Create singleton instance
const aiSuggestionService = new AISuggestionService()

export default aiSuggestionService
