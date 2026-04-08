import { createBrowserSupabaseClient } from '@/lib/supabase'

/**
 * Dynamic AI Suggestion Service
 * Generates suggestions based on actual platform content and user behavior
 */
class DynamicAISuggestionService {
  constructor() {
    this.cache = new Map()
    this.cacheExpiry = 5 * 60 * 1000 // 5 minutes
  }

  /**
   * Get dynamic suggestions based on platform content
   */
  async getDynamicSuggestions(text, context = 'general', elementType = 'input', userId = null) {
    const cacheKey = `${context}-${elementType}-${text.slice(0, 20)}-${userId}`
    
    // Check cache first
    const cached = this.cache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < this.cacheExpiry) {
      return cached.data
    }

    try {
      let suggestions = []

      if (elementType === 'textarea') {
        suggestions = await this.getTextareaSuggestions(text, context, userId)
      } else {
        suggestions = await this.getInputSuggestions(text, context, userId)
      }

      // Cache the results
      this.cache.set(cacheKey, {
        data: suggestions,
        timestamp: Date.now()
      })

      return this.correctSuggestions(suggestions)
    } catch (error) {
      console.error('Dynamic AI suggestions error:', error)
      const fallbackSuggestions = await this.getFallbackSuggestions(text, context, elementType)
      return this.correctSuggestions(fallbackSuggestions)
    }
  }

  /**
   * Get intelligent placeholder text based on context and element type
   */
  getIntelligentPlaceholder(context = 'general', elementType = 'input', fieldName = '') {
    const fieldLower = fieldName.toLowerCase()
    const contextLower = context.toLowerCase()
    
    // Professional headline placeholders
    if (fieldLower.includes('headline') || fieldLower.includes('title') || contextLower.includes('headline')) {
      return this.getHeadlinePlaceholders()
    }
    
    // Bio/About section placeholders
    if (fieldLower.includes('bio') || fieldLower.includes('about') || fieldLower.includes('description') || contextLower.includes('about')) {
      return elementType === 'textarea' ? this.getBioPlaceholders() : this.getShortBioPlaceholders()
    }
    
    // Position/Role placeholders
    if (fieldLower.includes('position') || fieldLower.includes('role') || fieldLower.includes('job')) {
      return this.getPositionPlaceholders()
    }
    
    // Company/Organization placeholders
    if (fieldLower.includes('company') || fieldLower.includes('organization') || fieldLower.includes('employer')) {
      return this.getCompanyPlaceholders()
    }
    
    // Skills placeholders
    if (fieldLower.includes('skill') || fieldLower.includes('expertise') || fieldLower.includes('specialization')) {
      return this.getSkillsPlaceholders()
    }
    
    // Post/Content placeholders
    if (fieldLower.includes('post') || fieldLower.includes('content') || contextLower.includes('post')) {
      return elementType === 'textarea' ? this.getPostPlaceholders() : this.getShortPostPlaceholders()
    }
    
    // Comment placeholders
    if (fieldLower.includes('comment') || contextLower.includes('comment')) {
      return this.getCommentPlaceholders()
    }
    
    // Message placeholders
    if (fieldLower.includes('message') || contextLower.includes('message')) {
      return elementType === 'textarea' ? this.getMessagePlaceholders() : this.getShortMessagePlaceholders()
    }
    
    // Default professional placeholders
    return elementType === 'textarea' ? this.getDefaultTextareaPlaceholders() : this.getDefaultInputPlaceholders()
  }

  /**
   * Get professional headline placeholder examples
   */
  getHeadlinePlaceholders() {
    const placeholders = [
      "Software Engineer | Building scalable web applications",
      "Marketing Manager | Helping brands grow through data-driven strategies",
      "Product Designer | Creating user-centered experiences that matter",
      "Data Scientist | Turning data into actionable business insights",
      "Business Development Manager | Connecting solutions with opportunities",
      "UX Researcher | Understanding users to build better products",
      "Full-Stack Developer | Passionate about clean code and innovation",
      "Digital Marketing Specialist | ROI-focused campaign strategist",
      "Senior Consultant | Helping businesses transform and scale",
      "Entrepreneur | Building the future of sustainable technology"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get bio/about section placeholder examples for textarea
   */
  getBioPlaceholders() {
    const placeholders = [
      "Passionate software engineer with 5+ years of experience building scalable web applications. I specialize in React, Node.js, and cloud architecture. When I'm not coding, you'll find me mentoring junior developers or exploring the latest in AI and machine learning. Always excited to connect with fellow tech enthusiasts and discuss innovative solutions.",
      
      "Results-driven marketing professional with a proven track record of growing brands through data-driven strategies. I've helped companies increase their ROI by 300% through targeted digital campaigns and customer journey optimization. I believe in the power of storytelling combined with analytics to create meaningful connections between brands and their audiences.",
      
      "Product designer with a human-centered approach to solving complex problems. I've led design initiatives at both startups and Fortune 500 companies, always focusing on creating intuitive experiences that users love. My work spans from user research and prototyping to design systems and team leadership.",
      
      "Experienced business development professional passionate about building strategic partnerships that drive growth. I've successfully negotiated deals worth over $50M and helped early-stage companies scale to unicorn status. I thrive on connecting the right people with the right opportunities at the right time."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get short bio placeholder examples for input fields
   */
  getShortBioPlaceholders() {
    const placeholders = [
      "Software engineer passionate about building scalable solutions",
      "Marketing strategist helping brands grow through data-driven insights",
      "UX designer creating intuitive experiences users love",
      "Data scientist turning complex data into business value",
      "Entrepreneur building innovative solutions for real-world problems",
      "Consultant helping businesses transform and scale effectively",
      "Product manager bridging user needs with business goals",
      "Sales professional connecting solutions with opportunities"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get position/role placeholder examples
   */
  getPositionPlaceholders() {
    const placeholders = [
      "Senior Software Engineer",
      "Product Marketing Manager",
      "Lead UX Designer",
      "Data Science Manager",
      "Business Development Director",
      "Senior Product Manager",
      "Full-Stack Developer",
      "Digital Marketing Specialist",
      "Solutions Architect",
      "Growth Marketing Manager"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get company placeholder examples
   */
  getCompanyPlaceholders() {
    const placeholders = [
      "Tech Innovations Inc.",
      "Digital Solutions LLC",
      "Growth Partners",
      "Startup Accelerator",
      "Enterprise Software Co.",
      "Creative Agency",
      "Consulting Group",
      "Data Analytics Corp.",
      "SaaS Platform",
      "E-commerce Solutions"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get skills placeholder examples
   */
  getSkillsPlaceholders() {
    const placeholders = [
      "JavaScript, React, Node.js, AWS",
      "Digital Marketing, SEO, Google Analytics, PPC",
      "Product Strategy, User Research, Design Thinking",
      "Python, Machine Learning, Data Visualization, SQL",
      "Business Development, Sales Strategy, CRM, Negotiation",
      "Project Management, Agile, Scrum, Team Leadership",
      "UX/UI Design, Figma, User Testing, Prototyping",
      "Content Marketing, Social Media, Brand Strategy"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get post content placeholders for textarea
   */
  getPostPlaceholders() {
    const placeholders = [
      "Excited to share insights from our latest project... What we learned about user behavior completely changed our approach to product development. The key was listening to our customers and iterating based on real feedback rather than assumptions.",
      
      "Reflecting on my career journey and the lessons learned along the way... The most valuable skill I've developed isn't technical - it's the ability to communicate complex ideas in simple terms. This has opened more doors than any certification or degree.",
      
      "Just finished an incredible conference on the future of AI in business... The potential applications are mind-blowing, but what excites me most is how we can use these tools to solve real human problems and create more meaningful work experiences.",
      
      "Team collaboration tip that's been game-changing for us... We started doing 'learning lunch sessions' where each team member shares something new they've discovered. It's amazing how much collective knowledge we have when we actually share it."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get short post placeholders for input fields
   */
  getShortPostPlaceholders() {
    const placeholders = [
      "What's one lesson you've learned this week?",
      "Excited to announce our new product launch...",
      "Looking for recommendations on the best...",
      "Grateful for an amazing team that makes...",
      "Just finished reading an insightful book about...",
      "Celebrating a major milestone with my...",
      "Anyone else fascinated by the potential of...",
      "Shoutout to everyone who supported our..."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get comment placeholder examples
   */
  getCommentPlaceholders() {
    const placeholders = [
      "Great insights! I especially resonated with your point about...",
      "Thanks for sharing this perspective. It reminds me of...",
      "Congratulations on this achievement! Your hard work really shows...",
      "This is exactly what I needed to hear today. Thank you for...",
      "I'd love to connect and discuss this further...",
      "Have you considered the impact of... on this approach?",
      "Your experience aligns perfectly with what we're seeing in...",
      "Appreciate you sharing this valuable resource!"
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get message placeholders for textarea
   */
  getMessagePlaceholders() {
    const placeholders = [
      "Hi [Name], I came across your profile and was impressed by your work in [field]. I'd love to connect and explore potential collaboration opportunities. I believe our expertise could complement each other well, especially in [specific area].",
      
      "Hello! I noticed we share similar interests in [topic]. I'm currently working on [project/initiative] and would appreciate your insights based on your experience with [relevant experience]. Would you be open to a brief conversation?",
      
      "Hi [Name], thank you for accepting my connection request. I'm reaching out because I admire your work in [industry/field]. I'm currently [current situation] and would value your perspective on [specific question or topic]."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get short message placeholders for input fields
   */
  getShortMessagePlaceholders() {
    const placeholders = [
      "Hi! I'd love to connect and learn about your work in...",
      "Thanks for the connection! Excited to follow your journey...",
      "Great to meet you at [event]. Looking forward to staying in touch...",
      "Your recent post about [topic] was incredibly insightful...",
      "Hello! I'm interested in discussing potential collaboration...",
      "Hi [Name], would love to connect with a fellow [industry] professional..."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get default textarea placeholders
   */
  getDefaultTextareaPlaceholders() {
    const placeholders = [
      "Share your thoughts, insights, or experiences... What's on your professional mind today?",
      "Tell your story... What unique perspective or experience would you like to share with your network?",
      "Describe your professional journey, achievements, or lessons learned along the way...",
      "Share an update about your current projects, goals, or exciting developments in your field..."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get default input placeholders
   */
  getDefaultInputPlaceholders() {
    const placeholders = [
      "What's your professional focus?",
      "Describe your expertise...",
      "Share your current role...",
      "What are you passionate about?",
      "Tell us about your specialty...",
      "Your professional interest..."
    ]
    
    return placeholders[Math.floor(Math.random() * placeholders.length)]
  }

  /**
   * Get suggestions for textarea elements (long content)
   */
  async getTextareaSuggestions(text, context, userId) {
    const suggestions = []
    
    // Analyze platform content for inspiration
    const [trendingTopics, popularPosts, userInterests] = await Promise.all([
      this.getTrendingTopics(),
      this.getPopularPosts(),
      userId ? this.getUserInterests(userId) : null
    ])

    // Generate content-based suggestions
    if (context.includes('post') || context.includes('content')) {
      suggestions.push(...await this.generatePostSuggestions(text, trendingTopics, popularPosts, userInterests))
    } else if (context.includes('description') || context.includes('about')) {
      suggestions.push(...await this.generateDescriptionSuggestions(text, userInterests))
    } else {
      suggestions.push(...await this.generateGeneralLongSuggestions(text, trendingTopics))
    }

    return this.correctSuggestions(suggestions.slice(0, 3))
  }

  /**
   * Get suggestions for input elements (short content)
   */
  async getInputSuggestions(text, context, userId) {
    const suggestions = []
    
    if (context.includes('title') || context.includes('headline')) {
      const trendingTopics = await this.getTrendingTopics()
      suggestions.push(...this.generateTitleSuggestions(text, trendingTopics))
    } else if (context.includes('tag') || context.includes('skill')) {
      const popularTags = await this.getPopularTags()
      suggestions.push(...this.generateTagSuggestions(text, popularTags))
    } else {
      suggestions.push(...this.generateGeneralShortSuggestions(text))
    }

    return this.correctSuggestions(suggestions.slice(0, 3))
  }

  /**
   * Get trending topics from platform content
   */
  async getTrendingTopics() {
    try {
      const supabase = createBrowserSupabaseClient()
      const { data: posts } = await supabase
        .from('posts')
        .select('content, tags, created_at')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .limit(100)

      const topics = new Map()
      
      posts?.forEach(post => {
        // Extract topics from content
        const words = post.content.toLowerCase().match(/\b\w{4,}\b/g) || []
        words.forEach(word => {
          if (!this.isStopWord(word)) {
            topics.set(word, (topics.get(word) || 0) + 1)
          }
        })

        // Add tags
        post.tags?.forEach(tag => {
          topics.set(tag.toLowerCase(), (topics.get(tag.toLowerCase()) || 0) + 2)
        })
      })

      return Array.from(topics.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([topic]) => topic)
    } catch (error) {
      return ['entrepreneurship', 'business', 'innovation', 'leadership', 'growth']
    }
  }

  /**
   * Get popular posts for inspiration
   */
  async getPopularPosts() {
    try {
      const supabase = createBrowserSupabaseClient()
      const { data: posts } = await supabase
        .from('posts')
        .select('content, post_type')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .limit(50)

      return posts || []
    } catch (error) {
      return []
    }
  }

  /**
   * Get user interests based on their activity
   */
  async getUserInterests(userId) {
    try {
      const supabase = createBrowserSupabaseClient()
      const [userPosts, userShop] = await Promise.all([
        supabase
          .from('posts')
          .select('content, tags, post_type')
          .eq('user_id', userId)
          .limit(20),
        supabase
          .from('shops')
          .select('shop_categories, shop_description')
          .eq('user_id', userId)
          .single()
      ])

      const interests = new Set()
      
      // Extract from user posts
      userPosts.data?.forEach(post => {
        post.tags?.forEach(tag => interests.add(tag.toLowerCase()))
        
        // Extract keywords from content
        const keywords = post.content.toLowerCase().match(/\b\w{4,}\b/g) || []
        keywords.slice(0, 5).forEach(keyword => {
          if (!this.isStopWord(keyword)) interests.add(keyword)
        })
      })

      // Extract from shop categories
      if (userShop.data?.shop_categories) {
        userShop.data.shop_categories.forEach(cat => interests.add(cat.toLowerCase()))
      }

      return Array.from(interests).slice(0, 10)
    } catch (error) {
      return []
    }
  }

  /**
   * Get popular tags from the platform
   */
  async getPopularTags() {
    try {
      const supabase = createBrowserSupabaseClient()
      const { data: posts } = await supabase
        .from('posts')
        .select('tags')
        .not('tags', 'is', null)
        .limit(200)

      const tagCounts = new Map()
      posts?.forEach(post => {
        post.tags?.forEach(tag => {
          tagCounts.set(tag.toLowerCase(), (tagCounts.get(tag.toLowerCase()) || 0) + 1)
        })
      })

      return Array.from(tagCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([tag]) => tag)
    } catch (error) {
      return ['business', 'entrepreneur', 'women', 'empowerment', 'success']
    }
  }

  /**
   * Generate post suggestions based on platform content
   */
  async generatePostSuggestions(text, trendingTopics, popularPosts, userInterests) {
    const suggestions = []
    const textLower = text.toLowerCase()
    
    // First check for professional/career content
    const isProfessionalContent = /\b(software|developer|engineer|experience|year|work|career|professional|expertise|skills|technology|programming|coding|project|team|lead|manage|senior|junior)\b/.test(textLower)
    
    if (isProfessionalContent) {
      return await this.generateProfessionalSuggestions(text, textLower, false)
    }
    
    // Detect celebration and greeting patterns
    const isBirthday = /\b(happy birthday|birthday|bday)\b/.test(textLower)
    const isCelebration = /\b(happy|congratulations|congrats|celebrate|festival|diwali|christmas|new year|anniversary)\b/.test(textLower)
    const isGreeting = /\b(hello|hi|good morning|good evening|good night|hey)\b/.test(textLower)
    const isWish = /\b(wish|wishing|best wishes|good luck)\b/.test(textLower)
    
    // Generate dynamic celebration-specific suggestions based on actual input
    if (isBirthday) {
      const celebrationWords = text.match(/\b(birthday|bday|celebrate|party|special|day)\b/gi) || ['birthday']
      const celebrationContext = celebrationWords[0]
      suggestions.push(
        `Hope your ${celebrationContext} is filled with joy and wonderful memories! 🎉`,
        `Wishing you an amazing ${celebrationContext} and all the best ahead!`,
        `May this ${celebrationContext} bring you happiness and exciting opportunities! 🎂`
      )
    } else if (isCelebration) {
      const eventWords = text.match(/\b(celebration|festival|anniversary|achievement|success|milestone|diwali|christmas|new year)\b/gi) || ['celebration']
      const eventType = eventWords[0]
      suggestions.push(
        `Wishing you joy and prosperity during this ${eventType}! ✨`,
        `Hope your ${eventType} is filled with happiness and meaningful moments!`,
        `May this ${eventType} bring you and your loved ones great fortune! 🎊`
      )
    } else if (isGreeting) {
      const greetingWords = text.match(/\b(hello|hi|good morning|good evening|good night|hey|greetings)\b/gi) || ['greeting']
      const timeContext = text.match(/\b(morning|evening|night|day)\b/gi)?.[0] || 'day'
      suggestions.push(
        `Hope you're having an amazing ${timeContext}!`,
        `Great to connect with you this ${timeContext}!`,
        `Wishing you a wonderful and productive ${timeContext} ahead!`
      )
    } else if (isWish) {
      const wishContext = text.match(/\b(wish|wishing|hope|luck|success|best|good)\b/gi) || ['wish']
      const mainWish = wishContext[0]
      suggestions.push(
        `Sending positive energy and ${mainWish}es your way!`,
        `Hope everything aligns perfectly for your ${mainWish}es!`,
        `You've got the strength and vision to achieve your ${mainWish}es! 💪`
      )
    } else {
      // Find relevant trending topics
      const relevantTopics = trendingTopics.filter(topic => 
        textLower.includes(topic) || topic.includes(textLower.split(' ')[0])
      ).slice(0, 3)

      // Generate dynamic suggestions based on trending topics and user input
      if (relevantTopics.length > 0) {
        const topic = relevantTopics[0]
        const userContext = text.split(' ').filter(word => word.length > 3).slice(0, 2).join(' ')
        const actionWord = /\b(building|creating|developing|working|exploring|learning)\b/.test(textLower) ? 
          text.match(/\b(building|creating|developing|working|exploring|learning)\b/i)?.[0] || 'exploring' : 'exploring'
        
        suggestions.push(
          `The ${topic} space offers exciting possibilities for ${userContext || 'innovation'}.`,
          `${actionWord.charAt(0).toUpperCase() + actionWord.slice(1)} in ${topic} with focus on ${userContext || 'growth'}.`,
          `${topic} continues to evolve - excited about ${userContext || 'new opportunities'}.`
        )
      }

      // Generate dynamic suggestions based on user interests and input
      if (userInterests?.length > 0 && suggestions.length === 0) {
        const interest = userInterests[0]
        const inputContext = text.split(' ').filter(word => word.length > 3).slice(0, 2)
        const contextPhrase = inputContext.length > 0 ? inputContext.join(' ') : 'this field'
        
        suggestions.push(
          `My ${interest} experience has been valuable, especially with ${contextPhrase}.`,
          `Continuously learning and growing in the ${interest} space through ${contextPhrase}.`
        )
      }

      // Generate dynamic contextual suggestions based on input
      if (suggestions.length === 0) {
        const words = text.split(' ')
        const contextHint = words.length > 1 ? words[0] : 'update'
        suggestions.push(
          `Excited to share insights about ${contextHint}.`,
          `Looking forward to discussing ${contextHint} further.`,
          `Open to connecting with others interested in ${contextHint}.`
        )
      }
    }

    return suggestions.slice(0, 3)
  }

  /**
   * Generate dynamic description suggestions based on user input
   */
  async generateDescriptionSuggestions(text, userInterests) {
    const suggestions = []
    const textLower = text.toLowerCase()
    const words = text.split(' ').filter(word => word.length > 3)
    
    // Extract key concepts from the text
    const technologies = this.extractTechnologies(text)
    const roles = this.extractRoles(text)
    const industries = this.extractIndustries(text)
    
    // Generate context-aware suggestions
    if (technologies.length > 0) {
      suggestions.push(
        `Focused on ${technologies.join(', ')} and innovative technology solutions.`,
        `Passionate about leveraging ${technologies[0]} to create meaningful impact.`
      )
    } else if (roles.length > 0) {
      suggestions.push(
        `Dedicated ${roles[0]} focused on delivering excellence and driving growth.`,
        `Experienced ${roles[0]} passionate about building innovative solutions.`
      )
    } else if (industries.length > 0) {
      suggestions.push(
        `Specialized in ${industries.join(' and ')} with focus on transformative results.`,
        `Passionate about driving innovation in the ${industries[0]} space.`
      )
    }

    // Use user interests if available
    if (userInterests?.length > 0 && suggestions.length < 2) {
      suggestions.push(
        `Specializing in ${userInterests.slice(0, 2).join(' and ')} with commitment to excellence.`
      )
    }
    
    // Dynamic fallback based on input content
    if (suggestions.length === 0) {
      const mainConcept = words.length > 0 ? words[0] : 'innovation'
      suggestions.push(
        `Focused on ${mainConcept} and continuous growth.`,
        `Passionate about creating impact through ${mainConcept}.`,
        `Always learning and evolving in ${mainConcept}.`
      )
    }

    return suggestions.slice(0, 3)
  }

  /**
   * Generate professional career-focused suggestions with dynamic content analysis
   */
  async generateProfessionalSuggestions(text, textLower, isTextarea = false) {
    const suggestions = []
    const words = text.split(' ')
    const yearMatch = text.match(/(\d+)\s*(year|yr)/i)
    const experienceYears = yearMatch ? parseInt(yearMatch[1]) : 0
    
    // Extract context from existing text for dynamic suggestions
    const technologies = this.extractTechnologies(text)
    const roles = this.extractRoles(text)
    const industries = this.extractIndustries(text)
    
    // Generate dynamic suggestions based on detected content
    if (/\b(software|developer|engineer|programming|coding|tech)\b/.test(textLower)) {
      if (experienceYears > 0) {
        if (isTextarea) {
          // Completely dynamic long suggestions based on user's actual input (300+ chars)
          const userWords = text.split(' ').filter(word => word.length > 3)
          const keyTerms = userWords.slice(0, 4) // Extract first 4 meaningful words
          const mainFocus = keyTerms[0] || 'professional'
          const expertise = keyTerms[1] || 'development'
          const specialization = keyTerms[2] || 'technology'
          const experience = keyTerms[3] || 'solutions'
          
          suggestions.push(
            `Over ${experienceYears} years working with ${this.correctGrammar(mainFocus)} ${this.correctGrammar(expertise)}, I've developed deep expertise in ${this.correctGrammar(specialization)} and ${this.correctGrammar(experience)}. My journey has been shaped by hands-on experience with diverse projects and challenges. Each opportunity has contributed to my understanding of how ${this.correctGrammar(expertise)} can drive meaningful results. I'm particularly focused on ${this.correctGrammar(specialization)} approaches that deliver ${this.correctGrammar(experience)} while maintaining high standards. This experience has taught me the importance of balancing technical excellence with practical implementation, always keeping the end goal in mind.`,
            
            `My ${experienceYears}-year career in ${this.correctGrammar(mainFocus)} ${this.correctGrammar(expertise)} has been defined by continuous growth and adaptation. Working extensively with ${this.correctGrammar(specialization)} and ${this.correctGrammar(experience)}, I've gained valuable insights into what makes projects successful. The combination of ${this.correctGrammar(mainFocus)} ${this.correctGrammar(expertise)} and ${this.correctGrammar(specialization)} has become my core strength. I'm passionate about applying this knowledge to create ${this.correctGrammar(experience)} that make a real difference. Each project teaches me something new about ${this.correctGrammar(expertise)}, and I'm always excited to tackle the next challenge in ${this.correctGrammar(specialization)}.`,
            
            `Throughout ${experienceYears} years in ${this.correctGrammar(expertise)}, my focus on ${this.correctGrammar(mainFocus)} ${this.correctGrammar(specialization)} has been the foundation of my professional growth. I've learned that successful ${this.correctGrammar(experience)} require a deep understanding of both ${this.correctGrammar(expertise)} fundamentals and ${this.correctGrammar(specialization)} best practices. My experience with ${this.correctGrammar(mainFocus)} projects has shown me the importance of ${this.correctGrammar(specialization)} in delivering quality ${this.correctGrammar(experience)}. I approach each new challenge with curiosity about how ${this.correctGrammar(expertise)} can be applied to solve real problems through ${this.correctGrammar(specialization)}.`
          )
        } else {
          // Completely dynamic suggestions based on user's actual input
          const userWords = text.split(' ').filter(word => word.length > 3 && !['with', 'more', 'than', 'year', 'years', 'experience'].includes(word.toLowerCase()))
          const cleanUserContext = await this.cleanUserInput(userWords.join(' '))
          const userContext = cleanUserContext || (technologies.length > 0 ? technologies[0] : roles.length > 0 ? roles[0] : 'software development')
          const actionWord = /\b(building|creating|developing|working|leading|managing|designing)\b/.test(text.toLowerCase()) ? 
            text.match(/\b(building|creating|developing|working|leading|managing|designing)\b/i)?.[0] || 'working' : 'working'
          
          suggestions.push(
            `${experienceYears} years ${actionWord} with ${userContext}.`,
            `${experienceYears} years of ${userContext} expertise.`,
            `${this.capitalizeFirst(actionWord)} in ${userContext} for ${experienceYears} years.`
          )
        }
      } else {
        if (isTextarea) {
          // Dynamic textarea suggestions from user's actual words
          const userTerms = text.split(' ').filter(word => word.length > 2 && !['am', 'is', 'are', 'the', 'and', 'with', 'more', 'than'].includes(word.toLowerCase()))
          const cleanedTerms = await Promise.all(userTerms.map(async term => await this.cleanUserInput(term))).then(terms => terms.filter(term => term && term.length > 2))
          const primarySkill = cleanedTerms[0] || 'software'
          const secondarySkill = cleanedTerms[1] || 'developer' 
          const approach = cleanedTerms[2] || 'solutions'
          
          suggestions.push(
            `As a ${primarySkill} ${secondarySkill}, I focus on ${approach} that create meaningful impact. My work with ${primarySkill} has taught me the importance of understanding both technical requirements and user needs. I approach each project by analyzing how ${secondarySkill} can best serve the intended ${approach}. This methodology has proven effective across different contexts, allowing me to deliver ${approach} that are both functional and valuable. My experience with ${primarySkill} continues to inform my approach to new challenges in ${secondarySkill}.`,
            
            `My work in ${primarySkill} ${secondarySkill} centers around creating effective ${approach} through careful analysis and implementation. I've found that the most successful projects combine ${primarySkill} expertise with a clear understanding of ${approach} requirements. Each new challenge in ${secondarySkill} teaches me more about how to approach ${approach} development. I'm committed to continuous learning in ${primarySkill} while staying focused on delivering quality ${approach}. This balance between ${primarySkill} knowledge and practical ${secondarySkill} application drives my professional approach.`
          )
        } else {
          // Purely dynamic based on what user actually typed
          const userKeywords = text.split(' ').filter(word => word.length > 2 && !['am', 'is', 'are', 'the', 'and', 'with'].includes(word.toLowerCase()))
          const cleanedKeywords = await Promise.all(userKeywords.map(async word => await this.cleanUserInput(word))).then(words => words.filter(word => word && word.length > 2))
          const mainContext = cleanedKeywords.length > 0 ? cleanedKeywords[0] : 'software developer'
          const actionContext = cleanedKeywords.length > 1 ? cleanedKeywords[1] : 'development'
          
          suggestions.push(
            `${this.capitalizeFirst(mainContext)} focused on ${actionContext}.`,
            `Exploring ${actionContext} through ${mainContext}.`
          )
        }
      }
    }
    
    // Business/Professional experience
    else if (/\b(business|management|leadership|strategy)\b/.test(textLower)) {
      if (isTextarea) {
        // Dynamic business suggestions from user's actual input
        const businessTerms = text.split(' ').filter(word => word.length > 3 && !['with', 'more', 'than', 'year', 'years'].includes(word.toLowerCase()))
        const focus1 = businessTerms[0] || 'professional'
        const focus2 = businessTerms[1] || 'business'
        const focus3 = businessTerms[2] || 'management'
        const focus4 = businessTerms[3] || 'strategy'
        
        suggestions.push(
          `My ${focus1} experience has been shaped by work in ${focus2} and ${focus3}. Through various projects involving ${focus4}, I've developed a comprehensive understanding of how ${focus1} ${focus2} operates. Each opportunity in ${focus3} has contributed to my knowledge of ${focus4} implementation. I'm particularly interested in how ${focus1} approaches can enhance ${focus2} outcomes. My work consistently focuses on ${focus3} that drives measurable ${focus4} results.`,
          
          `Throughout my career in ${focus1} ${focus2}, I've focused on ${focus3} and ${focus4} development. Working with diverse ${focus1} projects has taught me about effective ${focus2} practices. My approach to ${focus3} emphasizes practical ${focus4} that create value. I've learned that successful ${focus1} initiatives require understanding both ${focus2} fundamentals and ${focus3} execution. This experience in ${focus4} continues to inform my professional approach to ${focus1} challenges.`
        )
      } else {
        // Completely dynamic from user input only
        const userTerms = text.split(' ').filter(word => word.length > 3 && !['with', 'more', 'than', 'year', 'years'].includes(word.toLowerCase()))
        const primaryContext = userTerms[0] || 'professional'
        const secondaryContext = userTerms[1] || userTerms[0] || 'business'
        const actionContext = userTerms.length > 2 ? userTerms[2] : userTerms[0]
        
        suggestions.push(
          `${this.capitalizeFirst(primaryContext)} ${this.correctGrammar(secondaryContext)} with ${this.correctGrammar(actionContext)} focus.`,
          `${this.capitalizeFirst(secondaryContext)} ${this.correctGrammar(primaryContext)} driving ${this.correctGrammar(actionContext)}.`
        )
      }
    }
    
    // Dynamic fallback based on extracted context
    else if (suggestions.length === 0) {
      const context = technologies.concat(roles).concat(industries).join(', ')
      if (isTextarea && context) {
        suggestions.push(
          `My professional journey has been shaped by diverse experiences across ${context}. Each role and project has contributed to my growth, teaching me valuable lessons about collaboration, innovation, and the importance of staying curious. I'm committed to continuous learning and believe that the best solutions emerge when we combine technical expertise with a deep understanding of human needs and market dynamics.`
        )
      } else if (context) {
        // Extract specific terms from user's actual input
        const inputWords = text.split(' ').filter(word => word.length > 3)
        const keyContext = inputWords.length > 0 ? inputWords.slice(0, 2).join(' and ') : context
        suggestions.push(
          `Bringing expertise in ${context} to advance ${keyContext}.`,
          `Leveraging experience in ${keyContext} to create meaningful impact.`
        )
      }
    }
    
    return suggestions.slice(0, isTextarea ? 3 : 4)
  }

  /**
   * Extract technologies mentioned in text
   */
  extractTechnologies(text) {
    const techKeywords = [
      'javascript', 'python', 'java', 'react', 'node', 'angular', 'vue', 'typescript',
      'php', 'ruby', 'go', 'rust', 'swift', 'kotlin', 'flutter', 'django', 'laravel',
      'express', 'nestjs', 'mongodb', 'postgresql', 'mysql', 'redis', 'aws', 'azure',
      'docker', 'kubernetes', 'git', 'jenkins', 'terraform', 'graphql', 'rest api'
    ]
    
    return techKeywords.filter(tech => 
      text.toLowerCase().includes(tech)
    ).slice(0, 3)
  }

  /**
   * Extract professional roles mentioned in text
   */
  extractRoles(text) {
    const roleKeywords = [
      'software engineer', 'developer', 'architect', 'team lead', 'manager', 'director',
      'cto', 'ceo', 'founder', 'consultant', 'analyst', 'designer', 'product manager',
      'project manager', 'scrum master', 'devops engineer', 'data scientist', 'ml engineer'
    ]
    
    return roleKeywords.filter(role => 
      text.toLowerCase().includes(role)
    ).slice(0, 2)
  }

  /**
   * Extract industries mentioned in text
   */
  extractIndustries(text) {
    const industryKeywords = [
      'fintech', 'healthcare', 'education', 'e-commerce', 'retail', 'banking',
      'insurance', 'automotive', 'gaming', 'media', 'entertainment', 'travel',
      'logistics', 'manufacturing', 'agriculture', 'real estate', 'construction',
      'consulting', 'telecommunications', 'energy', 'biotechnology', 'aerospace',
      'fashion', 'food', 'hospitality', 'sports', 'nonprofit', 'government'
    ]
    
    return industryKeywords.filter(industry => 
      text.toLowerCase().includes(industry)
    ).slice(0, 2)
  }

  /**
   * Extract experience level from text
   */
  extractExperienceLevel(text) {
    const textLower = text.toLowerCase()
    
    if (textLower.includes('senior') || textLower.includes('sr.')) return 'Senior'
    if (textLower.includes('lead') || textLower.includes('principal')) return 'Lead'
    if (textLower.includes('director') || textLower.includes('head of')) return 'Director'
    if (textLower.includes('manager') || textLower.includes('mgr')) return 'Manager'
    if (textLower.includes('junior') || textLower.includes('jr.')) return 'Junior'
    if (textLower.includes('entry') || textLower.includes('associate')) return 'Associate'
    if (textLower.includes('executive') || textLower.includes('exec')) return 'Executive'
    if (textLower.includes('chief') || textLower.includes('ceo') || textLower.includes('cto') || textLower.includes('cfo')) return 'Chief'
    
    // Extract years of experience
    const yearMatch = text.match(/(\d+)\s*(year|yr)/i)
    if (yearMatch) {
      const years = parseInt(yearMatch[1])
      if (years >= 10) return 'Senior'
      if (years >= 5) return 'Experienced'
      if (years >= 2) return 'Mid-level'
      return 'Junior'
    }
    
    return null
  }

  /**
   * Extract professional skills from text
   */
  extractProfessionalSkills(text) {
    const skillKeywords = [
      'leadership', 'management', 'strategy', 'innovation', 'growth', 'analytics',
      'communication', 'teamwork', 'problem solving', 'project management',
      'business development', 'customer success', 'user experience', 'product strategy',
      'digital transformation', 'data analysis', 'machine learning', 'artificial intelligence',
      'cloud computing', 'cybersecurity', 'agile', 'scrum', 'devops', 'automation'
    ]
    
    return skillKeywords.filter(skill => 
      text.toLowerCase().includes(skill)
    ).slice(0, 3)
  }

  /**
   * Extract company context from text
   */
  extractCompanyContext(text) {
    const textLower = text.toLowerCase()
    
    if (textLower.includes('startup') || textLower.includes('early stage')) return 'Startup'
    if (textLower.includes('enterprise') || textLower.includes('fortune')) return 'Enterprise'
    if (textLower.includes('saas') || textLower.includes('software as a service')) return 'SaaS'
    if (textLower.includes('agency') || textLower.includes('consultancy')) return 'Agency'
    if (textLower.includes('freelance') || textLower.includes('independent')) return 'Freelance'
    if (textLower.includes('nonprofit') || textLower.includes('ngo')) return 'Nonprofit'
    if (textLower.includes('government') || textLower.includes('public sector')) return 'Government'
    if (textLower.includes('remote') || textLower.includes('distributed')) return 'Remote-first'
    
    return null
  }

  /**
   * Generate dynamic long suggestions for textarea (300+ characters)
   */
  async generateGeneralLongSuggestions(text, trendingTopics) {
    const textLower = text.toLowerCase()
    const suggestions = []
    
    // Check if this is professional content for textarea
    const isProfessionalContent = /\b(software|developer|engineer|experience|year|work|career|professional|expertise|skills|technology|programming|coding|project|team|lead|manage|senior|junior)\b/.test(textLower)
    
    if (isProfessionalContent) {
      return await this.generateProfessionalSuggestions(text, textLower, true)
    }
    
    // Extract context from user's input
    const words = text.split(' ').filter(word => word.length > 3)
    const contextWords = words.slice(0, 3)
    
    // Generate completely dynamic suggestions based on user's actual input
    if (textLower.includes('passion') || textLower.includes('love')) {
      const passionTerms = text.split(' ').filter(word => word.length > 3)
      const subject = passionTerms.find(word => !['passion', 'passionate', 'love', 'loving'].includes(word.toLowerCase())) || passionTerms[0] || 'work'
      const context = passionTerms.slice(1, 3).join(' ') || 'development'
      
      suggestions.push(
        `My passion for ${subject} drives everything I do in ${context}. This enthusiasm shapes how I approach ${subject} and influences my commitment to ${context}. Working with ${subject} has taught me that genuine passion creates meaningful results in ${context}. I find that when you're truly passionate about ${subject}, it shows in every aspect of your ${context} work. This passion for ${subject} continues to motivate my growth in ${context} and inspires me to pursue excellence in everything related to ${subject}.`
      )
    }
    
    if (textLower.includes('journey') || textLower.includes('path')) {
      const journeyTerms = text.split(' ').filter(word => word.length > 3 && !['journey', 'path'].includes(word.toLowerCase()))
      const focus = journeyTerms[0] || 'professional'
      const area = journeyTerms[1] || 'development'
      const goal = journeyTerms[2] || 'growth'
      
      suggestions.push(
        `My ${focus} journey has been shaped by experiences in ${area} and ${goal}. Each step in this ${focus} path has taught me about ${area} and its impact on ${goal}. The ${focus} journey continues to evolve through new challenges in ${area} and opportunities for ${goal}. I've learned that ${focus} development requires dedication to both ${area} learning and ${goal} achievement. This ongoing ${focus} journey in ${area} keeps me motivated to pursue ${goal} at every opportunity.`
      )
    }
    
    if (textLower.includes('team') || textLower.includes('collaboration')) {
      const teamTerms = text.split(' ').filter(word => word.length > 3 && !['team', 'collaboration', 'collaborative'].includes(word.toLowerCase()))
      const workType = teamTerms[0] || 'project'
      const focus = teamTerms[1] || 'development'
      const outcome = teamTerms[2] || 'results'
      
      suggestions.push(
        `Working in ${workType} teams has taught me about effective ${focus} and achieving ${outcome}. My experience with ${workType} collaboration shows how ${focus} benefits from diverse perspectives and shared ${outcome}. Team-based ${workType} work requires understanding both individual ${focus} contributions and collective ${outcome}. I've learned that successful ${workType} teams combine strong ${focus} with clear communication about ${outcome}. This approach to ${workType} collaboration continues to inform how I contribute to ${focus} and ${outcome}.`
      )
    }
    
    if (textLower.includes('innovation') || textLower.includes('creative')) {
      const innovationTerms = text.split(' ').filter(word => word.length > 3 && !['innovation', 'innovative', 'creative', 'creativity'].includes(word.toLowerCase()))
      const method = innovationTerms[0] || 'approach'
      const application = innovationTerms[1] || 'solutions'
      const impact = innovationTerms[2] || 'results'
      
      suggestions.push(
        `Innovation in ${method} drives my work with ${application} and ${impact}. I focus on ${method} that creates meaningful ${application} and measurable ${impact}. My approach to ${method} innovation emphasizes practical ${application} that deliver real ${impact}. Working with innovative ${method} has taught me about effective ${application} and their ${impact}. This focus on ${method} innovation continues to guide my work in ${application} and ${impact}.`
      )
    }
    
    // If no specific context found, generate based on trending topics or general professional content
    if (suggestions.length === 0 && trendingTopics && trendingTopics.length > 0) {
      const topic = trendingTopics[0]
      suggestions.push(
        `The ${topic} landscape is constantly evolving, presenting both exciting opportunities and complex challenges that require thoughtful navigation. I'm particularly interested in how emerging trends in this space are reshaping traditional approaches and creating new possibilities for innovation. Staying ahead in ${topic} means not just keeping up with current developments, but also anticipating future trends and understanding how they might impact the broader ecosystem. It's about building bridges between where we are today and where we need to be tomorrow.`
      )
    }
    
    // Ultimate fallback with dynamic context
    if (suggestions.length === 0) {
      const dynamicContext = contextWords.length > 0 ? contextWords.join(', ') : 'growth and learning'
      suggestions.push(
        `Reflecting on ${dynamicContext}, I'm reminded of how much our perspectives can evolve when we remain open to new experiences and continuous learning. Every interaction, every challenge, every success contributes to a larger narrative of personal and professional development. I believe in the power of authentic connections, meaningful conversations, and the shared journey of discovery that comes when we're willing to be vulnerable, curious, and committed to making a positive difference in the world around us.`
      )
    }

    return suggestions.slice(0, 3)
  }

  /**
   * Generate LinkedIn-style professional headline suggestions
   */
  generateTitleSuggestions(text, trendingTopics) {
    const suggestions = []
    const textLower = text.toLowerCase()
    const words = text.split(' ')
    
    // Extract professional context from input
    const experienceLevel = this.extractExperienceLevel(text)
    const industries = this.extractIndustries(text)
    const technologies = this.extractTechnologies(text)
    const skills = this.extractProfessionalSkills(text)
    const companyType = this.extractCompanyContext(text)
    
    // LinkedIn-style headline patterns for software/tech professionals
    if (textLower.includes('software') || textLower.includes('tech') || textLower.includes('developer') || textLower.includes('engineer')) {
      const mainTech = technologies.length > 0 ? this.toTitleCase(technologies[0]) : 'Software'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('lead') ? 'Lead' : '')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} ${mainTech} Engineer${companyContext} | Building scalable solutions`.trim(),
        `${mainTech} Developer | Transforming ideas into code | ${level || 'Tech'} Professional`.trim(),
        `${level} ${mainTech} Specialist | Helping businesses innovate through technology`.trim(),
        `Full-Stack ${mainTech} Developer | Passionate about clean code and user experience`.trim(),
        `${mainTech} Architect | ${experienceLevel || 'Experienced'} in building enterprise solutions`.trim()
      )
    } else if (textLower.includes('market') || textLower.includes('brand') || textLower.includes('digital')) {
      const specialization = text.includes('digital') ? 'Digital' : text.includes('content') ? 'Content' : text.includes('social') ? 'Social Media' : 'Brand'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('director') ? 'Director' : 'Marketing')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} ${specialization} Marketing Manager${companyContext} | Driving growth through data-driven strategies`,
        `${specialization} Strategist | Helping brands connect with their audience | ${level || 'Marketing'} Professional`,
        `${level} ${specialization} Specialist | Transforming marketing into measurable results`,
        `${specialization} Marketing Director | Building brands that matter | Growth-focused leader`,
        `Digital Marketing Expert | ${specialization} Strategy & Analytics | Helping businesses scale`
      )
    } else if (textLower.includes('product') || textLower.includes('pm')) {
      const productArea = text.includes('design') ? 'Design' : text.includes('strategy') ? 'Strategy' : text.includes('growth') ? 'Growth' : 'Management'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('lead') ? 'Lead' : 'Product')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} Product Manager${companyContext} | Building products users love`,
        `Product ${productArea} Leader | Turning vision into reality | Customer-focused innovator`,
        `${level} Product ${productArea} Manager | Driving product excellence through data`,
        `Product Manager | ${productArea} & Strategy | Helping teams build better products`,
        `Senior Product Leader | ${productArea} Expert | Scaling products for growth`
      )
    } else if (textLower.includes('data') || textLower.includes('analyt')) {
      const dataSpecialty = text.includes('scientist') ? 'Scientist' : text.includes('engineer') ? 'Engineer' : text.includes('machine learning') || text.includes('ml') ? 'ML Engineer' : 'Analyst'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('lead') ? 'Lead' : 'Data')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} Data ${dataSpecialty}${companyContext} | Turning data into actionable insights`,
        `Data ${dataSpecialty} | Machine Learning & Analytics | Helping businesses make data-driven decisions`,
        `${level} ${dataSpecialty} | Business Intelligence Expert | Transforming data into growth`,
        `Data Science Professional | ${dataSpecialty} & Analytics | Building predictive models`,
        `${level} Analytics ${dataSpecialty} | Data-driven decision making | Statistical modeling expert`
      )
    } else if (textLower.includes('design') || textLower.includes('ux')) {
      const designType = text.includes('ux') ? 'UX' : text.includes('ui') ? 'UI' : text.includes('visual') ? 'Visual' : text.includes('graphic') ? 'Graphic' : 'Product'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('lead') ? 'Lead' : textLower.includes('director') ? 'Director' : '')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} ${designType} Designer${companyContext} | Creating user-centered experiences`.trim(),
        `${designType} ${level || 'Designer'} | Human-centered design advocate | Making products intuitive`.trim(),
        `${level} ${designType} Professional | Design systems & user research | Craft-focused designer`.trim(),
        `${designType} Design Lead | Bridging user needs with business goals | Design thinking expert`,
        `Senior ${designType} Designer | User experience advocate | Turning insights into beautiful interfaces`
      )
    } else if (textLower.includes('sales') || textLower.includes('business dev')) {
      const salesArea = text.includes('account') ? 'Account Management' : text.includes('business') ? 'Business Development' : text.includes('enterprise') ? 'Enterprise Sales' : 'Sales'
      const level = experienceLevel || (textLower.includes('senior') ? 'Senior' : textLower.includes('director') ? 'Director' : textLower.includes('manager') ? 'Manager' : 'Sales')
      const companyContext = companyType ? ` | ${companyType}` : ''
      
      suggestions.push(
        `${level} ${salesArea} Executive${companyContext} | Driving revenue growth through strategic partnerships`,
        `${salesArea} Professional | Building relationships that drive results | Revenue growth specialist`,
        `${level} ${salesArea} Leader | Helping businesses achieve their goals | Customer success advocate`,
        `Enterprise Sales Manager | ${salesArea} Expert | Turning prospects into long-term partners`,
        `${salesArea} Director | Revenue optimization & team leadership | Building winning sales strategies`
      )
    } else if (textLower.includes('entrepreneur') || textLower.includes('founder')) {
      const businessType = industries.length > 0 ? industries[0] : (companyType || 'startup')
      const focus = skills.length > 0 ? skills[0] : 'innovation'
      
      suggestions.push(
        `Founder & CEO | Building the future of ${businessType} | ${focus} enthusiast`,
        `Serial Entrepreneur | ${businessType} innovator | Helping businesses scale and grow`,
        `Startup Founder | ${businessType} expert | Turning ideas into successful ventures`,
        `Business Owner | ${businessType} industry leader | Passionate about ${focus} and growth`,
        `Entrepreneur | ${businessType} visionary | Building solutions that matter`
      )
    } else if (textLower.includes('consult') || textLower.includes('advisor')) {
      const consultingArea = industries.length > 0 ? industries[0] : (skills.length > 0 ? skills[0] : 'business')
      const level = experienceLevel || 'Senior'
      
      suggestions.push(
        `${level} ${this.toTitleCase(consultingArea)} Consultant | Helping businesses transform and grow`,
        `Strategic ${this.toTitleCase(consultingArea)} Advisor | Driving operational excellence`,
        `${this.toTitleCase(consultingArea)} Consulting Expert | Solutions-focused problem solver`,
        `Independent ${this.toTitleCase(consultingArea)} Consultant | Strategic planning & execution`,
        `${level} Business Advisor | ${this.toTitleCase(consultingArea)} specialist | Growth catalyst`
      )
    } else {
      // Dynamic suggestions based on trending topics and input
      const titleCased = this.toTitleCase(text)
      
      if (trendingTopics.length > 0 && text.length > 2) {
        const relevantTopic = trendingTopics.find(topic => 
          topic.includes(textLower) || textLower.includes(topic)
        )
        
        if (relevantTopic) {
          suggestions.push(
            `${titleCased} in ${this.toTitleCase(relevantTopic)}`,
            `${this.toTitleCase(relevantTopic)} ${titleCased}`,
            `Senior ${titleCased}`
          )
        } else {
          suggestions.push(
            `${titleCased} Lead`,
            `Senior ${titleCased}`,
            `${titleCased} Manager`
          )
        }
      } else if (text.length > 2) {
        suggestions.push(
          `${titleCased} Specialist`,
          `Senior ${titleCased}`,
          `${titleCased} Consultant`
        )
      }
    }
    
    return suggestions.slice(0, 3).filter(s => s.toLowerCase() !== text.toLowerCase())
  }

  /**
   * Generate dynamic tag suggestions based on input and popular tags
   */
  generateTagSuggestions(text, popularTags) {
    const suggestions = []
    const textLower = text.toLowerCase()
    
    // Find closely related tags first
    const exactMatches = popularTags.filter(tag => 
      tag.startsWith(textLower) && tag !== textLower
    ).slice(0, 2)
    
    suggestions.push(...exactMatches)
    
    // Find partial matches if we need more suggestions
    if (suggestions.length < 3) {
      const partialMatches = popularTags.filter(tag => 
        (tag.includes(textLower) || textLower.includes(tag)) && 
        !exactMatches.includes(tag) && tag !== textLower
      ).slice(0, 3 - suggestions.length)
      
      suggestions.push(...partialMatches)
    }
    
    // Add contextual suggestions based on input content
    if (suggestions.length < 3) {
      const contextualTags = this.getContextualTags(textLower)
      const remainingSlots = 3 - suggestions.length
      suggestions.push(...contextualTags.slice(0, remainingSlots))
    }
    
    return suggestions.filter(Boolean)
  }

  /**
   * Get contextual tags based on input content
   */
  getContextualTags(textLower) {
    const contextualTags = []
    
    if (textLower.includes('tech') || textLower.includes('software')) {
      contextualTags.push('technology', 'innovation', 'digital')
    } else if (textLower.includes('business') || textLower.includes('entrepreneur')) {
      contextualTags.push('entrepreneurship', 'startup', 'growth')
    } else if (textLower.includes('market') || textLower.includes('sales')) {
      contextualTags.push('marketing', 'strategy', 'growth')
    } else if (textLower.includes('design') || textLower.includes('creative')) {
      contextualTags.push('creativity', 'innovation', 'design')
    } else if (textLower.includes('lead') || textLower.includes('manage')) {
      contextualTags.push('leadership', 'management', 'teamwork')
    } else {
      contextualTags.push('professional', 'career', 'development')
    }
    
    return contextualTags
  }

  /**
   * Generate general short suggestions based on context and input
   */
  generateGeneralShortSuggestions(text) {
    const textLower = text.toLowerCase()
    const words = text.split(' ')
    const lastWord = words[words.length - 1]
    
    // Dynamic suggestions based on what's being typed
    const suggestions = []
    
    // If it's a single word, suggest common completions
    if (words.length === 1 && text.length > 2) {
      suggestions.push(...this.getWordCompletions(textLower))
    }
    
    // Dynamic context-aware suggestions based on actual user input
    if (textLower.includes('develop') || textLower.includes('build')) {
      const techStack = this.extractTechnologies(text)
      const mainTech = techStack.length > 0 ? techStack[0] : 'Software'
      suggestions.push(`${this.toTitleCase(mainTech)} Developer`, `${this.toTitleCase(text)} Specialist`, `Senior ${this.toTitleCase(text)}`)
    } else if (textLower.includes('market') || textLower.includes('sell')) {
      const inputWords = text.split(' ')
      const context = inputWords.length > 1 ? inputWords.slice(-1)[0] : 'Marketing'
      suggestions.push(`${this.toTitleCase(context)} Strategist`, `${this.toTitleCase(text)} Manager`, `${this.toTitleCase(context)} Specialist`)
    } else if (textLower.includes('design') || textLower.includes('creat')) {
      const designContext = text.includes('ux') ? 'UX' : text.includes('ui') ? 'UI' : 'Creative'
      suggestions.push(`${designContext} Designer`, `${this.toTitleCase(text)} Director`, `${designContext} Specialist`)
    } else if (textLower.includes('teach') || textLower.includes('educat')) {
      const subject = text.split(' ').find(word => word.length > 4) || 'Learning'
      suggestions.push(`${this.toTitleCase(subject)} Specialist`, `${this.toTitleCase(text)} Consultant`, `${this.toTitleCase(subject)} Expert`)
    } else if (textLower.includes('consult') || textLower.includes('advic')) {
      const industry = this.extractIndustries(text)
      const industryContext = industry.length > 0 ? industry[0] : 'Business'
      suggestions.push(`${this.toTitleCase(industryContext)} Consultant`, `${this.toTitleCase(text)} Advisor`, `${this.toTitleCase(industryContext)} Specialist`)
    } else if (textLower.includes('manag') || textLower.includes('lead')) {
      const managementArea = text.split(' ').find(word => word.length > 3 && !word.includes('manag')) || 'Team'
      suggestions.push(`${this.toTitleCase(managementArea)} Leader`, `${this.toTitleCase(text)} Manager`, `Senior ${this.toTitleCase(managementArea)}`)
    } else {
      // Generic contextual suggestions based on text analysis
      if (text.length > 5) {
        const titleCased = this.toTitleCase(text)
        suggestions.push(
          `${titleCased} Specialist`,
          `Senior ${titleCased}`,
          `${titleCased} Consultant`
        )
      }
    }
    
    return suggestions.slice(0, 3).filter(s => s.toLowerCase() !== text.toLowerCase())
  }

  /**
   * Get dynamic word completions based on partial input
   */
  getWordCompletions(partialWord) {
    const completions = []
    
    // Business and professional terms
    const businessTerms = [
      'administrator', 'analyst', 'architect', 'associate', 'consultant', 'coordinator',
      'developer', 'director', 'engineer', 'executive', 'manager', 'specialist',
      'strategist', 'supervisor', 'technician', 'administrator', 'representative'
    ]
    
    // Industry-specific terms
    const industryTerms = [
      'marketing', 'finance', 'technology', 'healthcare', 'education', 'retail',
      'manufacturing', 'consulting', 'nonprofit', 'hospitality', 'agriculture',
      'construction', 'transportation', 'telecommunications', 'entertainment'
    ]
    
    // Skills and expertise areas
    const skillTerms = [
      'leadership', 'communication', 'project', 'business', 'customer', 'digital',
      'creative', 'technical', 'strategic', 'operational', 'financial', 'human',
      'quality', 'research', 'sales', 'support', 'training', 'innovation'
    ]
    
    // Find matching terms
    const allTerms = [...businessTerms, ...industryTerms, ...skillTerms]
    const matches = allTerms.filter(term => 
      term.startsWith(partialWord) && term !== partialWord
    )
    
    // If no direct matches, try fuzzy matching
    if (matches.length === 0) {
      const fuzzyMatches = allTerms.filter(term => 
        term.includes(partialWord) && term.length > partialWord.length
      )
      completions.push(...fuzzyMatches.slice(0, 3))
    } else {
      completions.push(...matches.slice(0, 3))
    }
    
    return completions.map(term => this.toTitleCase(term))
  }

  /**
   * Fallback suggestions when dynamic content fails
   */
  async getFallbackSuggestions(text, context, elementType) {
    if (elementType === 'textarea') {
      // Generate dynamic long suggestions even for fallback
      return await this.generateGeneralLongSuggestions(text, [])
    }
    
    // Dynamic fallback based on context
    if (context.includes('title') || context.includes('headline')) {
      return this.generateGeneralShortSuggestions(text)
    }
    
    // Always return dynamic suggestions based on input
    return this.generateGeneralShortSuggestions(text)
  }

  /**
   * Utility functions
   */
  isStopWord(word) {
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'am', 'is',
      'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
      'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'about', 'from', 'into'
    ])
    return stopWords.has(word.toLowerCase())
  }

  toTitleCase(str) {
    return str.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    )
  }

  /**
   * Capitalize first letter of a string
   */
  capitalizeFirst(str) {
    if (!str || typeof str !== 'string') return str
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  /**
   * Clean and validate user input terms before using in suggestions
   */
  async cleanUserInput(text) {
    if (!text || typeof text !== 'string') return text
    
    // First apply dynamic grammar corrections
    let cleaned = await this.correctGrammar(text)
    
    // Ensure minimum length for meaningful terms
    if (cleaned.length < 2) return 'development'
    
    // Remove common filler words and keep meaningful terms
    const meaningfulWords = cleaned.split(' ').filter(word => 
      word.length > 2 && 
      !this.isStopWord(word) &&
      !['with', 'more', 'than', 'year', 'years', 'experience', 'am'].includes(word.toLowerCase())
    )
    
    // Return the cleaned meaningful words or fallback
    return meaningfulWords.length > 0 ? meaningfulWords.join(' ') : 'professional development'
  }

  /**
   * Dynamic grammar and spelling correction using intelligent algorithms
   */
  async correctGrammar(text) {
    if (!text || typeof text !== 'string') return text
    
    let corrected = text.trim()
    
    try {
      // Try to use a grammar checking API (like LanguageTool API)
      corrected = await this.checkWithLanguageAPI(text)
    } catch (error) {
      // Fallback to intelligent local correction
      corrected = this.intelligentLocalCorrection(text)
    }
    
    return corrected
  }

  /**
   * Check grammar using LanguageTool API (free grammar checking service)
   */
  async checkWithLanguageAPI(text) {
    try {
      const response = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          text: text,
          language: 'en-US',
          enabledOnly: 'false'
        })
      })
      
      if (!response.ok) {
        throw new Error('API request failed')
      }
      
      const data = await response.json()
      let corrected = text
      
      // Apply corrections from API response (in reverse order to maintain positions)
      if (data.matches && data.matches.length > 0) {
        const sortedMatches = data.matches.sort((a, b) => b.offset - a.offset)
        
        for (const match of sortedMatches) {
          if (match.replacements && match.replacements.length > 0) {
            const replacement = match.replacements[0].value
            const start = match.offset
            const end = start + match.length
            
            corrected = corrected.substring(0, start) + replacement + corrected.substring(end)
          }
        }
      }
      
      return corrected
    } catch (error) {
      console.log('LanguageTool API unavailable, using local correction')
      throw error
    }
  }

  /**
   * Intelligent local correction using pattern recognition and context analysis
   */
  intelligentLocalCorrection(text) {
    let corrected = text.trim()
    
    // Dynamic spell checking using Levenshtein distance for common professional terms
    corrected = this.dynamicSpellCheck(corrected)
    
    // Dynamic grammar rules based on context
    corrected = this.applyContextualGrammar(corrected)
    
    // Fix article usage dynamically
    corrected = this.fixArticleUsage(corrected)
    
    // Fix pluralization based on numbers
    corrected = this.fixPluralization(corrected)
    
    return corrected
  }

  /**
   * Dynamic spell checking using similarity algorithms
   */
  dynamicSpellCheck(text) {
    // Comprehensive professional vocabulary database
    const professionalTerms = [
      // Technology & Engineering
      'software', 'developer', 'programming', 'development', 'engineering', 'technology',
      'javascript', 'python', 'react', 'nodejs', 'angular', 'vue', 'typescript', 'java',
      'database', 'framework', 'algorithm', 'architecture', 'microservices', 'api',
      'cloud', 'aws', 'azure', 'docker', 'kubernetes', 'devops', 'agile', 'scrum',
      'frontend', 'backend', 'fullstack', 'mobile', 'web', 'application', 'system',
      'cybersecurity', 'artificial', 'intelligence', 'machine', 'learning', 'blockchain',
      
      // Business & Management
      'management', 'business', 'marketing', 'strategy', 'analysis', 'analytics',
      'consultant', 'specialist', 'administrator', 'executive', 'manager', 'director',
      'leadership', 'entrepreneurship', 'innovation', 'transformation', 'optimization',
      'operations', 'finance', 'accounting', 'sales', 'revenue', 'growth', 'scaling',
      'strategic', 'planning', 'execution', 'performance', 'productivity', 'efficiency',
      'collaboration', 'communication', 'negotiation', 'presentation', 'networking',
      
      // Professional Skills & Roles
      'experience', 'professional', 'expertise', 'specialist', 'competency', 'proficiency',
      'project', 'solution', 'implementation', 'deployment', 'maintenance', 'support',
      'research', 'development', 'testing', 'quality', 'assurance', 'documentation',
      'training', 'mentoring', 'coaching', 'supervision', 'coordination', 'facilitation',
      'analysis', 'evaluation', 'assessment', 'optimization', 'improvement', 'enhancement',
      
      // Industry Terms
      'healthcare', 'education', 'finance', 'retail', 'manufacturing', 'consulting',
      'nonprofit', 'government', 'startup', 'enterprise', 'saas', 'fintech', 'edtech',
      'logistics', 'supply', 'chain', 'procurement', 'vendor', 'partnership', 'alliance',
      
      // Soft Skills & Attributes
      'creative', 'innovative', 'analytical', 'strategic', 'tactical', 'methodical',
      'collaborative', 'communicative', 'adaptable', 'flexible', 'resilient', 'proactive',
      'detail-oriented', 'results-driven', 'customer-focused', 'team-oriented', 'self-motivated',
      'problem-solving', 'decision-making', 'critical-thinking', 'time-management',
      
      // Common Professional Terms
      'organization', 'corporation', 'company', 'department', 'division', 'subsidiary',
      'acquisition', 'merger', 'partnership', 'collaboration', 'integration', 'expansion',
      'compliance', 'regulation', 'governance', 'audit', 'risk', 'security', 'privacy',
      'sustainability', 'diversity', 'inclusion', 'culture', 'values', 'mission', 'vision'
    ]
    
    const words = text.split(/\b/)
    const correctedWords = words.map(word => {
      const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '')
      
      if (cleanWord.length < 3 || professionalTerms.includes(cleanWord)) {
        return word
      }
      
      // Find the best match using Levenshtein distance
      let bestMatch = cleanWord
      let minDistance = Infinity
      
      for (const term of professionalTerms) {
        const distance = this.levenshteinDistance(cleanWord, term)
        const similarity = 1 - (distance / Math.max(cleanWord.length, term.length))
        
        // If similarity is high (> 0.7) and distance is small, consider it a match
        if (similarity > 0.7 && distance < minDistance && distance <= 2) {
          minDistance = distance
          bestMatch = term
        }
      }
      
      // Preserve original capitalization
      if (bestMatch !== cleanWord) {
        return this.preserveCapitalization(word, bestMatch)
      }
      
      return word
    })
    
    return correctedWords.join('')
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  levenshteinDistance(str1, str2) {
    const matrix = []
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i]
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1]
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          )
        }
      }
    }
    
    return matrix[str2.length][str1.length]
  }

  /**
   * Preserve original capitalization pattern
   */
  preserveCapitalization(original, corrected) {
    if (original.length === 0) return corrected
    
    let result = ''
    for (let i = 0; i < corrected.length && i < original.length; i++) {
      if (original[i] === original[i].toUpperCase()) {
        result += corrected[i].toUpperCase()
      } else {
        result += corrected[i].toLowerCase()
      }
    }
    
    // Add any remaining characters from corrected word
    if (corrected.length > original.length) {
      result += corrected.slice(original.length)
    }
    
    return result
  }

  /**
   * Apply contextual grammar rules for professional content
   */
  applyContextualGrammar(text) {
    let corrected = text
    
    // Fix common grammar patterns
    corrected = corrected
      .replace(/\bthen\b/g, (match, offset, string) => {
        // Check if it should be "than" based on context
        const beforeMatch = string.substring(Math.max(0, offset - 20), offset)
        if (/\b(more|less|better|worse|greater|smaller|higher|lower)\s*$/i.test(beforeMatch)) {
          return 'than'
        }
        return match
      })
    
    // Fix compound words and common professional terms
    corrected = corrected
      .replace(/\balot\b/gi, 'a lot')
      .replace(/\baswell\b/gi, 'as well')
      .replace(/\binorder\b/gi, 'in order')
      .replace(/\binfact\b/gi, 'in fact')
      .replace(/\bthankyou\b/gi, 'thank you')
      .replace(/\bupdate\b/gi, 'update')
      .replace(/\bsetup\b/gi, 'set up')
      .replace(/\bloginto\b/gi, 'log into')
      .replace(/\blogin\b/gi, 'log in')
    
    // Professional title corrections
    corrected = corrected
      .replace(/\bCEO\b/g, 'CEO')
      .replace(/\bCTO\b/g, 'CTO')
      .replace(/\bCFO\b/g, 'CFO')
      .replace(/\bVP\b/g, 'VP')
      .replace(/\bUI\b/g, 'UI')
      .replace(/\bUX\b/g, 'UX')
      .replace(/\bAPI\b/g, 'API')
      .replace(/\bAI\b/g, 'AI')
      .replace(/\bML\b/g, 'ML')
    
    // Fix common professional phrase patterns
    corrected = corrected
      .replace(/\bexperienced in\b/gi, 'experienced in')
      .replace(/\bspecialized in\b/gi, 'specialized in')
      .replace(/\bfocused on\b/gi, 'focused on')
      .replace(/\bpassionate about\b/gi, 'passionate about')
      .replace(/\bdedicated to\b/gi, 'dedicated to')
      .replace(/\bcommitted to\b/gi, 'committed to')
    
    // Fix verb tense consistency for professional descriptions
    corrected = corrected
      .replace(/\bI works on\b/gi, 'I work on')
      .replace(/\bI develops\b/gi, 'I develop')
      .replace(/\bI manages\b/gi, 'I manage')
      .replace(/\bI leads\b/gi, 'I lead')
      .replace(/\bI helps\b/gi, 'I help')
    
    // Fix preposition usage in professional contexts
    corrected = corrected
      .replace(/\bexpertise on\b/gi, 'expertise in')
      .replace(/\bexperience on\b/gi, 'experience in')
      .replace(/\bspecialize on\b/gi, 'specialize in')
      .replace(/\bfocus in\b/gi, 'focus on')
      .replace(/\bwork in the field on\b/gi, 'work in the field of')
    
    return corrected
  }

  /**
   * Fix article usage (a vs an) dynamically
   */
  fixArticleUsage(text) {
    return text.replace(/\ba\s+([aeiouAEIOU])/g, 'an $1')
              .replace(/\bA\s+([aeiouAEIOU])/g, 'An $1')
  }

  /**
   * Fix pluralization based on numbers and context
   */
  fixPluralization(text) {
    return text.replace(/\b(\d+)\s+(year|month|day|hour|minute)\b/gi, (match, num, unit) => {
      const number = parseInt(num)
      const isCapitalized = unit[0] === unit[0].toUpperCase()
      
      let pluralUnit = number === 1 ? unit : unit + 's'
      if (isCapitalized) {
        pluralUnit = pluralUnit.charAt(0).toUpperCase() + pluralUnit.slice(1)
      }
      
      return `${num} ${pluralUnit}`
    })
  }

  /**
   * Check and correct suggestions for grammar and spelling
   */
  async correctSuggestions(suggestions) {
    const correctedSuggestions = await Promise.all(
      suggestions.map(async (suggestion) => {
        if (typeof suggestion !== 'string') return suggestion
        
        let corrected = await this.correctGrammar(suggestion)
        
        // Fix double spaces
        corrected = corrected.replace(/\s+/g, ' ').trim()
        
        // Ensure proper sentence capitalization (capitalize first letter and after periods)
        corrected = corrected.replace(/(^|\. )([a-z])/g, (match, prefix, letter) => {
          return prefix + letter.toUpperCase()
        })
        
        // Capitalize "I" when it appears alone
        corrected = corrected.replace(/\bi\b/g, 'I')
        
        // Ensure proper punctuation at the end
        if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
          corrected += '.'
        }
        
        return corrected
      })
    )
    
    return correctedSuggestions
  }

  /**
   * Get professional LinkedIn-style suggestions with enhanced training
   */
  async getLinkedInStyleSuggestions(text, context = 'headline', elementType = 'input', userId = null) {
    // Enhanced context detection for LinkedIn-style suggestions
    const enhancedContext = this.detectLinkedInContext(text, context)
    
    if (enhancedContext === 'headline' || context.includes('headline') || context.includes('title')) {
      return this.generateTitleSuggestions(text, await this.getTrendingTopics())
    } else if (enhancedContext === 'about' || context.includes('about') || context.includes('bio')) {
      return elementType === 'textarea' ? 
        await this.generateGeneralLongSuggestions(text, await this.getTrendingTopics()) :
        this.generateGeneralShortSuggestions(text)
    } else if (enhancedContext === 'post' || context.includes('post')) {
      const [trendingTopics, popularPosts, userInterests] = await Promise.all([
        this.getTrendingTopics(),
        this.getPopularPosts(),
        userId ? this.getUserInterests(userId) : null
      ])
      return this.generatePostSuggestions(text, trendingTopics, popularPosts, userInterests)
    } else {
      return this.getDynamicSuggestions(text, context, elementType, userId)
    }
  }

  /**
   * Detect LinkedIn-specific context from input
   */
  detectLinkedInContext(text, context) {
    const textLower = text.toLowerCase()
    
    // Professional headline indicators
    if (textLower.includes('at ') || textLower.includes(' | ') || 
        /\b(helping|building|creating|leading|managing)\b/.test(textLower)) {
      return 'headline'
    }
    
    // About section indicators
    if (textLower.includes('passionate') || textLower.includes('experience') || 
        textLower.includes('specializ') || textLower.includes('expert')) {
      return 'about'
    }
    
    // Post content indicators
    if (textLower.includes('excited') || textLower.includes('sharing') || 
        textLower.includes('thoughts') || textLower.includes('insights')) {
      return 'post'
    }
    
    return context
  }
}

export default new DynamicAISuggestionService()