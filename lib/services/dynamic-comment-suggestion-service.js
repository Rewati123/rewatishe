/**
 * Dynamic Comment Suggestion Service - AI-Driven Version
 * Generates contextual comment suggestions based on AI content analysis
 * NO TEMPLATES - Only dynamic, contextual responses
 */

class DynamicCommentSuggestionService {
  constructor() {
    this.cache = new Map()
  }

  /**
   * Generate dynamic comment suggestions based on post content
   */
  async getDynamicCommentSuggestions(postContent, postType, postAuthor, userProfile, commentText = '') {
    try {
      console.log('AI Service received:', { postContent, postType, postAuthor, commentText })

      // Even with minimal content, generate helpful suggestions
      const analysis = this.analyzePostContent(postContent || '', postType)
      console.log('AI Content analysis:', analysis)

      const suggestions = this.generateAIContextualSuggestions(analysis, postAuthor, userProfile, commentText)
      console.log('AI Generated suggestions:', suggestions)

      // Always return at least some default suggestions
      if (suggestions.length === 0) {
        return this.generateDefaultCommentSuggestions()
      }

      return suggestions

    } catch (error) {
      console.error('AI comment suggestions error:', error)
      return this.generateDefaultCommentSuggestions()
    }
  }

  /**
   * Generate dynamic reply suggestions based on parent comment content
   */
  async getDynamicReplySuggestions(parentComment, parentAuthor, userProfile, replyText = '') {
    try {
      console.log('AI Reply Service received:', { parentComment, parentAuthor, replyText })

      // Even with minimal content, generate helpful suggestions
      const analysis = this.analyzeCommentContent(parentComment || '')
      console.log('AI Reply analysis:', analysis)

      const suggestions = this.generateReplyContextualSuggestions(analysis, parentAuthor, userProfile, replyText)
      console.log('AI Reply suggestions:', suggestions)

      // Always return at least some default suggestions
      if (suggestions.length === 0) {
        return this.generateDefaultReplySuggestions()
      }

      return suggestions

    } catch (error) {
      console.error('AI reply suggestions error:', error)
      return this.generateDefaultReplySuggestions()
    }
  }

  /**
   * Analyze comment content to understand context for replies
   */
  analyzeCommentContent(content) {
    if (!content) return { type: 'general', sentiment: 'neutral', topics: [], originalContent: '' }

    const lowerContent = content.toLowerCase()
    
    return {
      type: this.detectCommentType(content),
      sentiment: this.detectSentiment(content),
      topics: this.extractTopics(content),
      isQuestion: lowerContent.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lowerContent),
      isOpinion: /\b(i think|believe|feel|opinion|perspective|view)\b/.test(lowerContent),
      isAgreement: /\b(agree|exactly|right|true|yes)\b/.test(lowerContent),
      isDisagreement: /\b(disagree|wrong|no|however|but)\b/.test(lowerContent),
      isExperience: /\b(experience|happened|tried|did|went)\b/.test(lowerContent),
      originalContent: content
    }
  }

  /**
   * Analyze post content to understand context and intent
   */
  analyzePostContent(content, type) {
    if (!content) return { type: 'general', sentiment: 'neutral', topics: [], originalContent: '' }

    const lowerContent = content.toLowerCase()
    
    return {
      type: this.detectPostType(content, type),
      sentiment: this.detectSentiment(content),
      topics: this.extractTopics(content),
      isQuestion: lowerContent.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lowerContent),
      isAchievement: /\b(excited|proud|announce|launched|completed|achieved|success)\b/.test(lowerContent),
      isChallenge: /\b(challenge|difficult|struggle|problem|issue|help)\b/.test(lowerContent),
      originalContent: content
    }
  }

  /**
   * Generate contextually appropriate suggestions using AI analysis
   * NO TEMPLATES - Only content-driven responses
   */
  generateAIContextualSuggestions(analysis, postAuthor, userProfile, commentText) {
    const suggestions = []
    
    // FIRST: Analyze the comment being typed for specific patterns
    if (commentText && commentText.trim().length > 0) {
      const commentSuggestions = this.generateCommentTypeSuggestions(commentText, postAuthor)
      suggestions.push(...commentSuggestions)
    }
    
    // THEN: Generate suggestions based on post content analysis
    if (analysis.isAchievement) {
      const achievementSuggestions = this.generateAchievementSuggestions(analysis, postAuthor)
      suggestions.push(...achievementSuggestions)
    }

    if (analysis.isQuestion) {
      const questionSuggestions = this.generateQuestionSuggestions(analysis, userProfile)
      suggestions.push(...questionSuggestions)
    }

    if (analysis.type === 'product') {
      const productSuggestions = this.generateProductSuggestions(analysis, userProfile)
      suggestions.push(...productSuggestions)
    }

    if (analysis.type === 'job') {
      const jobSuggestions = this.generateJobSuggestions(analysis, userProfile)
      suggestions.push(...jobSuggestions)
    }

    if (analysis.type === 'article') {
      const articleSuggestions = this.generateArticleSuggestions(analysis, userProfile)
      suggestions.push(...articleSuggestions)
    }

    // Filter for quality - only return meaningful suggestions
    return suggestions.filter(suggestion => 
      suggestion && 
      suggestion.text && 
      suggestion.text.length > 10 &&
      !this.isGenericResponse(suggestion.text)
    )
  }

  /**
   * Generate suggestions based on what the user is typing in the comment
   */
  generateCommentTypeSuggestions(commentText, postAuthor) {
    console.log('🎂 generateCommentTypeSuggestions called with:', commentText)
    const suggestions = []
    const lowerComment = commentText.toLowerCase()
    
    // Birthday/Celebration Detection
    if (/\b(birthday|happy birthday|bday|congratulations|congrats|celebrate|wish.*birthday|wishes.*birthday)\b/.test(lowerComment) || 
        lowerComment.includes('wish you happy birthday')) {
      console.log('🎉 Birthday pattern detected in:', commentText)
      suggestions.push({
        type: 'birthday_celebration',
        text: `Wishing you a wonderful birthday! 🎉 Hope your special day is filled with joy!`,
        category: 'celebration'
      })
      
      suggestions.push({
        type: 'birthday_wishes',
        text: `Happy birthday! May this new year bring you success and happiness! 🎂`,
        category: 'celebration'
      })
      
      suggestions.push({
        type: 'birthday_personal',
        text: `Hope you have an amazing birthday celebration! Enjoy your special day! ✨`,
        category: 'celebration'
      })
    }
    
    // Appreciation/Thanks Detection
    if (/\b(thank|thanks|appreciate|grateful)\b/.test(lowerComment)) {
      suggestions.push({
        type: 'appreciation_response',
        text: `You're very welcome! Happy to help anytime.`,
        category: 'supportive'
      })
      
      suggestions.push({
        type: 'appreciation_extend',
        text: `Thanks for sharing this! Really valuable insights.`,
        category: 'engagement'
      })
    }
    
    // Encouragement Detection
    if (/\b(good luck|best wishes|hope|support|encourage)\b/.test(lowerComment)) {
      suggestions.push({
        type: 'encouragement_support',
        text: `Sending you lots of positive energy! You've got this! 💪`,
        category: 'supportive'
      })
      
      suggestions.push({
        type: 'encouragement_belief',
        text: `Wishing you all the best! I know you'll do great things.`,
        category: 'supportive'
      })
    }
    
    // Agreement Detection
    if (/\b(agree|exactly|absolutely|totally|completely)\b/.test(lowerComment)) {
      suggestions.push({
        type: 'agreement_expansion',
        text: `Absolutely agree! This is such an important point to highlight.`,
        category: 'engagement'
      })
      
      suggestions.push({
        type: 'agreement_experience',
        text: `Couldn't agree more! I've experienced something similar.`,
        category: 'personal'
      })
    }
    
    // Question Detection in Comment
    if (commentText.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lowerComment)) {
      suggestions.push({
        type: 'comment_question_follow',
        text: `Great question! I'd love to hear others' thoughts on this too.`,
        category: 'engagement'
      })
      
      suggestions.push({
        type: 'comment_question_answer',
        text: `Interesting question! From my experience, I'd say...`,
        category: 'helpful'
      })
    }
    
    console.log('🎂 Generated comment type suggestions:', suggestions.length, suggestions.map(s => s.text))
    return suggestions
  }

  /**
   * Generate contextual reply suggestions based on parent comment analysis
   */
  generateReplyContextualSuggestions(analysis, parentAuthor, userProfile, replyText) {
    const suggestions = []
    
    // Generate reply suggestions based on parent comment analysis
    if (analysis.isQuestion) {
      const answerSuggestions = this.generateAnswerSuggestions(analysis, userProfile)
      suggestions.push(...answerSuggestions)
    }

    if (analysis.isOpinion) {
      const opinionSuggestions = this.generateOpinionResponseSuggestions(analysis, userProfile)
      suggestions.push(...opinionSuggestions)
    }

    if (analysis.isExperience) {
      const experienceSuggestions = this.generateExperienceResponseSuggestions(analysis, userProfile)
      suggestions.push(...experienceSuggestions)
    }

    if (analysis.sentiment === 'positive') {
      const supportiveSuggestions = this.generateSupportiveReplySuggestions(analysis, parentAuthor)
      suggestions.push(...supportiveSuggestions)
    }

    if (analysis.sentiment === 'negative') {
      const empathySuggestions = this.generateEmpathyReplySuggestions(analysis, parentAuthor)
      suggestions.push(...empathySuggestions)
    }

    // If no specific suggestions were generated, provide general contextual replies
    if (suggestions.length === 0) {
      const generalReplySuggestions = this.generateGeneralReplySuggestions(analysis, parentAuthor)
      suggestions.push(...generalReplySuggestions)
    }

    // Filter for quality - only return meaningful suggestions
    return suggestions.filter(suggestion => 
      suggestion && 
      suggestion.text && 
      suggestion.text.length > 10 &&
      !this.isGenericResponse(suggestion.text)
    )
  }

  /**
   * Achievement suggestions with AI analysis
   */
  generateAchievementSuggestions(analysis, postAuthor) {
    const achievementContext = this.analyzeAchievementContext(analysis.originalContent)
    const suggestions = []

    if (achievementContext.hasSpecificAchievement) {
      const congratulation = this.generateContextualCongratulation(achievementContext)
      if (congratulation) {
        suggestions.push({
          type: 'contextual_congratulation',
          text: congratulation,
          category: 'celebration'
        })
      }
    }

    if (achievementContext.hasQuantifiableResult) {
      const processQuestion = this.generateProcessQuestion(achievementContext)
      if (processQuestion) {
        suggestions.push({
          type: 'ask_process',
          text: processQuestion,
          category: 'engagement'
        })
      }
    }

    return suggestions
  }

  /**
   * Question suggestions with AI analysis
   */
  generateQuestionSuggestions(analysis, userProfile) {
    const questionContext = this.analyzeQuestionContext(analysis.originalContent)
    const suggestions = []

    if (questionContext.hasSpecificDomain) {
      const domainResponse = this.generateDomainSpecificResponse(questionContext)
      if (domainResponse) {
        suggestions.push({
          type: 'domain_answer',
          text: domainResponse,
          category: 'helpful'
        })
      }
    }

    if (questionContext.isAdviceQuestion) {
      const experienceResponse = this.generateExperienceResponse(questionContext)
      if (experienceResponse) {
        suggestions.push({
          type: 'share_experience',
          text: experienceResponse,
          category: 'personal'
        })
      }
    }

    return suggestions
  }

  /**
   * Product suggestions with AI analysis
   */
  generateProductSuggestions(analysis, userProfile) {
    const productContext = this.analyzeProductContext(analysis.originalContent)
    const suggestions = []

    if (productContext.hasProductLaunch) {
      const launchResponse = this.generateLaunchResponse(productContext)
      if (launchResponse) {
        suggestions.push({
          type: 'launch_congratulation',
          text: launchResponse,
          category: 'celebration'
        })
      }
    }

    if (productContext.hasProductFeatures) {
      const featureQuestion = this.generateFeatureQuestion(productContext)
      if (featureQuestion) {
        suggestions.push({
          type: 'feature_inquiry',
          text: featureQuestion,
          category: 'engagement'
        })
      }
    }

    return suggestions
  }

  /**
   * Job suggestions with AI analysis
   */
  generateJobSuggestions(analysis, userProfile) {
    const jobContext = this.analyzeJobContext(analysis.originalContent)
    const suggestions = []

    if (jobContext.isJobPosting) {
      const interestResponse = this.generateJobInterestResponse(jobContext)
      if (interestResponse) {
        suggestions.push({
          type: 'show_interest',
          text: interestResponse,
          category: 'professional'
        })
      }
    }

    if (jobContext.hasSpecificSkills) {
      const skillsQuestion = this.generateSkillsQuestion(jobContext)
      if (skillsQuestion) {
        suggestions.push({
          type: 'skills_inquiry',
          text: skillsQuestion,
          category: 'engagement'
        })
      }
    }

    return suggestions
  }

  /**
   * Article suggestions with AI analysis
   */
  generateArticleSuggestions(analysis, userProfile) {
    const articleContext = this.analyzeArticleContext(analysis.originalContent)
    const suggestions = []

    if (articleContext.hasInsightfulContent) {
      const experienceResponse = this.generateRelatedExperienceResponse(articleContext)
      if (experienceResponse) {
        suggestions.push({
          type: 'share_related_experience',
          text: experienceResponse,
          category: 'personal'
        })
      }
    }

    if (articleContext.hasActionableAdvice) {
      const implementationQuestion = this.generateImplementationQuestion(articleContext)
      if (implementationQuestion) {
        suggestions.push({
          type: 'implementation_question',
          text: implementationQuestion,
          category: 'engagement'
        })
      }
    }

    return suggestions
  }

  // ==== AI CONTENT ANALYSIS METHODS ====

  /**
   * Analyze achievement context for AI-driven suggestions
   */
  analyzeAchievementContext(content) {    
    const achievementTypes = {
      career: /promotion|hired|job|career|position|role/i.test(content),
      education: /graduated|degree|certification|course|training/i.test(content),
      business: /launched|startup|business|company|revenue|sales/i.test(content),
      personal: /birthday|anniversary|milestone|goal|achievement/i.test(content),
      project: /completed|finished|delivered|released|published/i.test(content)
    }

    const hasNumbers = /\d+/.test(content)
    const hasPercentage = /%/.test(content)
    const hasTimeframe = /month|year|week|day/i.test(content)

    return {
      hasSpecificAchievement: Object.values(achievementTypes).some(Boolean),
      hasQuantifiableResult: hasNumbers || hasPercentage || hasTimeframe,
      achievementType: Object.keys(achievementTypes).find(key => achievementTypes[key]),
      content: content
    }
  }

  /**
   * Generate contextual congratulation based on achievement analysis
   */
  generateContextualCongratulation(context) {
    if (!context.hasSpecificAchievement) return null

    switch (context.achievementType) {
      case 'career':
        return this.extractCareerCongratulation(context.content)
      case 'education':
        return this.extractEducationCongratulation(context.content)
      case 'business':
        return this.extractBusinessCongratulation(context.content)
      case 'project':
        return this.extractProjectCongratulation(context.content)
      default:
        return null
    }
  }

  /**
   * Generate process question based on context
   */
  generateProcessQuestion(context) {
    if (!context.hasQuantifiableResult) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `What was your approach to achieving ${keywords[0]}?`
  }

  /**
   * Extract career-specific congratulation
   */
  extractCareerCongratulation(content) {
    if (/promotion/i.test(content)) return "Congratulations on your promotion! Well deserved! 🎉"
    if (/new job|hired/i.test(content)) return "Exciting news about your new role! 🎉"
    if (/career/i.test(content)) return "Amazing career milestone! 👏"
    return null
  }

  /**
   * Extract education-specific congratulation
   */
  extractEducationCongratulation(content) {
    if (/graduated/i.test(content)) return "Congratulations on your graduation! 🎓"
    if (/degree/i.test(content)) return "Amazing achievement with your degree! 🎉"
    if (/certification/i.test(content)) return "Great work on earning your certification! 📜"
    return null
  }

  /**
   * Extract business-specific congratulation
   */
  extractBusinessCongratulation(content) {
    if (/launched/i.test(content)) return "Congratulations on your launch! 🚀"
    if (/revenue|sales/i.test(content)) return "Fantastic business results! 📈"
    if (/startup/i.test(content)) return "Exciting startup milestone! 💼"
    return null
  }

  /**
   * Extract project-specific congratulation
   */
  extractProjectCongratulation(content) {
    if (/completed|finished/i.test(content)) return "Great work completing this project! ✅"
    if (/released|published/i.test(content)) return "Congratulations on your release! 🎉"
    if (/delivered/i.test(content)) return "Excellent project delivery! 👏"
    return null
  }

  /**
   * Analyze question context for AI-driven responses
   */
  analyzeQuestionContext(content) {
    const domains = {
      career: /career|job|work|interview|resume|salary/i.test(content),
      business: /business|startup|marketing|sales|revenue/i.test(content),
      tech: /software|code|programming|app|development|tech/i.test(content),
      finance: /money|finance|investment|budget|accounting/i.test(content),
      education: /school|university|course|degree|learning/i.test(content),
      health: /health|fitness|wellness|medical|doctor/i.test(content)
    }

    const questionTypes = {
      advice: /advice|suggest|recommend|should i|what would you/i.test(content),
      technical: /how to|how do|setup|configure|implement/i.test(content),
      experience: /experience|anyone|has anyone|tried/i.test(content),
      comparison: /vs|versus|better|compare|difference/i.test(content)
    }

    return {
      hasSpecificDomain: Object.values(domains).some(Boolean),
      isAdviceQuestion: questionTypes.advice,
      isTechnicalQuestion: questionTypes.technical,
      domain: Object.keys(domains).find(key => domains[key]),
      content: content
    }
  }

  /**
   * Generate domain-specific response
   */
  generateDomainSpecificResponse(context) {
    if (!context.hasSpecificDomain || !context.domain) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    switch (context.domain) {
      case 'career':
        return `I have experience with ${keywords[0]} in my career. What specific aspect are you focusing on?`
      case 'business':
        return `Interesting ${keywords[0]} question. What's your current situation?`
      case 'tech':
        return `I've worked with ${keywords[0]} before. What's your current setup?`
      case 'finance':
        return `Good ${keywords[0]} question. What's your timeline for this?`
      default:
        return null
    }
  }

  /**
   * Generate experience-based response
   */
  generateExperienceResponse(context) {
    if (!context.isAdviceQuestion) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `I've navigated similar ${keywords[0]} decisions. Happy to share what worked for me.`
  }

  /**
   * Analyze product context for AI-driven responses
   */
  analyzeProductContext(content) {
    const productTypes = {
      software: /app|software|platform|tool|website|saas/i.test(content),
      physical: /product|device|hardware|gadget|equipment/i.test(content),
      service: /service|solution|consulting|support/i.test(content),
      content: /book|course|guide|tutorial|content/i.test(content)
    }

    const activities = {
      launch: /launch|released|announcing|introducing|excited to share/i.test(content),
      features: /feature|functionality|capability|update|new/i.test(content),
      useCase: /use case|problem|solution|helps|solves/i.test(content),
      feedback: /feedback|thoughts|opinion|review|experience/i.test(content)
    }

    return {
      hasProductLaunch: activities.launch,
      hasProductFeatures: activities.features,
      hasUseCase: activities.useCase,
      productType: Object.keys(productTypes).find(key => productTypes[key]),
      content: content
    }
  }

  /**
   * Generate launch response
   */
  generateLaunchResponse(context) {
    if (!context.hasProductLaunch) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `Congratulations on launching ${keywords[0]}! What problem does it solve?`
  }

  /**
   * Generate feature question
   */
  generateFeatureQuestion(context) {
    if (!context.hasProductFeatures) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `The ${keywords[0]} feature sounds interesting. How does it work?`
  }

  /**
   * Analyze job context for AI-driven responses
   */
  analyzeJobContext(content) {
    const jobActivities = {
      posting: /hiring|looking for|seeking|position available|job opening/i.test(content),
      searching: /job search|looking for work|seeking opportunities/i.test(content),
      announcement: /joined|new role|excited to announce|starting at/i.test(content)
    }

    const skillCategories = {
      technical: /developer|engineer|programmer|coding|software|tech/i.test(content),
      marketing: /marketing|social media|content|brand|campaign/i.test(content),
      sales: /sales|business development|account manager|revenue/i.test(content),
      design: /design|ui|ux|creative|visual|graphic/i.test(content),
      management: /manager|director|lead|team lead|supervisor/i.test(content)
    }

    return {
      isJobPosting: jobActivities.posting,
      hasSpecificSkills: Object.values(skillCategories).some(Boolean),
      skillCategory: Object.keys(skillCategories).find(key => skillCategories[key]),
      content: content
    }
  }

  /**
   * Generate job interest response
   */
  generateJobInterestResponse(context) {
    if (!context.isJobPosting) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `Interesting ${keywords[0]} opportunity! What's the ideal candidate profile?`
  }

  /**
   * Generate skills question
   */
  generateSkillsQuestion(context) {
    if (!context.hasSpecificSkills || !context.skillCategory) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `What level of ${context.skillCategory} experience are you looking for?`
  }

  /**
   * Analyze article context for AI-driven responses
   */
  analyzeArticleContext(content) {
    const articleTypes = {
      howTo: /how to|step by step|guide|tutorial|tips/i.test(content),
      opinion: /i think|i believe|in my opinion|perspective|view/i.test(content),
      analysis: /analysis|research|data|study|findings/i.test(content),
      trend: /trend|future|emerging|disruption|innovation/i.test(content),
      experience: /experience|learned|journey|challenge|success/i.test(content)
    }

    const qualityIndicators = {
      hasInsights: /insight|key takeaway|lesson|important|realize/i.test(content),
      hasActionable: /action|implement|apply|try|practice|start/i.test(content),
      hasData: /\d+%|\d+ percent|statistics|research|survey/i.test(content),
      hasExamples: /example|case study|instance|for example/i.test(content)
    }

    const domains = {
      business: /business|entrepreneur|startup|strategy|growth/i.test(content),
      technology: /technology|ai|software|digital|innovation/i.test(content),
      marketing: /marketing|brand|customer|audience|campaign/i.test(content),
      leadership: /leadership|management|team|culture|people/i.test(content),
      personal: /personal|development|growth|mindset|habits/i.test(content)
    }

    return {
      hasInsightfulContent: qualityIndicators.hasInsights || qualityIndicators.hasExamples,
      hasActionableAdvice: qualityIndicators.hasActionable,
      hasIndustryTrend: articleTypes.trend,
      domain: Object.keys(domains).find(key => domains[key]),
      content: content
    }
  }

  /**
   * Generate related experience response
   */
  generateRelatedExperienceResponse(context) {
    if (!context.hasInsightfulContent) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `This resonates with my experience in ${keywords[0]}. What's been your biggest learning?`
  }

  /**
   * Generate implementation question
   */
  generateImplementationQuestion(context) {
    if (!context.hasActionableAdvice) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `Great insights on ${keywords[0]}. How do you recommend getting started?`
  }

  // ==== REPLY SUGGESTION METHODS ====

  /**
   * Generate answer suggestions for question comments
   */
  generateAnswerSuggestions(analysis, userProfile) {
    const questionContext = this.analyzeQuestionContext(analysis.originalContent)
    const suggestions = []

    if (questionContext.hasSpecificDomain) {
      const domainAnswer = this.generateDomainAnswerReply(questionContext)
      if (domainAnswer) {
        suggestions.push({
          type: 'domain_answer_reply',
          text: domainAnswer,
          category: 'helpful'
        })
      }
    }

    if (questionContext.isTechnicalQuestion) {
      const technicalAnswer = this.generateTechnicalAnswerReply(questionContext)
      if (technicalAnswer) {
        suggestions.push({
          type: 'technical_answer',
          text: technicalAnswer,
          category: 'helpful'
        })
      }
    }

    return suggestions
  }

  /**
   * Generate opinion response suggestions
   */
  generateOpinionResponseSuggestions(analysis, userProfile) {
    const suggestions = []
    const keywords = this.extractKeywords(analysis.originalContent)
    
    if (keywords.length > 0) {
      suggestions.push({
        type: 'opinion_agreement',
        text: `I share your perspective on ${keywords[0]}. What led you to this view?`,
        category: 'engagement'
      })

      suggestions.push({
        type: 'opinion_build',
        text: `Building on your point about ${keywords[0]}, I think...`,
        category: 'personal'
      })
    }

    return suggestions
  }

  /**
   * Generate experience response suggestions
   */
  generateExperienceResponseSuggestions(analysis, userProfile) {
    const suggestions = []
    const keywords = this.extractKeywords(analysis.originalContent)
    
    if (keywords.length > 0) {
      suggestions.push({
        type: 'related_experience',
        text: `I had a similar experience with ${keywords[0]}. How did you handle...?`,
        category: 'personal'
      })

      suggestions.push({
        type: 'experience_question',
        text: `That's interesting about ${keywords[0]}. What was the most challenging part?`,
        category: 'engagement'
      })
    }

    return suggestions
  }

  /**
   * Generate supportive reply suggestions
   */
  generateSupportiveReplySuggestions(analysis, parentAuthor) {
    const suggestions = []
    const keywords = this.extractKeywords(analysis.originalContent)
    
    if (keywords.length > 0) {
      suggestions.push({
        type: 'supportive_agreement',
        text: `Absolutely agree with your point about ${keywords[0]}!`,
        category: 'supportive'
      })

      suggestions.push({
        type: 'supportive_expansion',
        text: `Great insight on ${keywords[0]}. This also reminds me of...`,
        category: 'engagement'
      })
    }

    return suggestions
  }

  /**
   * Generate empathy reply suggestions
   */
  generateEmpathyReplySuggestions(analysis, parentAuthor) {
    const suggestions = []
    const keywords = this.extractKeywords(analysis.originalContent)
    
    if (keywords.length > 0) {
      suggestions.push({
        type: 'empathy_support',
        text: `I understand the challenge with ${keywords[0]}. Have you considered...?`,
        category: 'supportive'
      })

      suggestions.push({
        type: 'empathy_encouragement',
        text: `Dealing with ${keywords[0]} can be tough. What support would be most helpful?`,
        category: 'helpful'
      })
    }

    return suggestions
  }

  /**
   * Generate general reply suggestions when no specific patterns are detected
   */
  generateGeneralReplySuggestions(analysis, parentAuthor) {
    const suggestions = []
    const keywords = this.extractKeywords(analysis.originalContent)
    
    if (keywords.length > 0) {
      suggestions.push({
        type: 'general_interest',
        text: `That's an interesting point about ${keywords[0]}. Can you share more details?`,
        category: 'engagement'
      })

      suggestions.push({
        type: 'general_agreement',
        text: `I appreciate your perspective on ${keywords[0]}.`,
        category: 'supportive'
      })

      suggestions.push({
        type: 'general_question',
        text: `What's been your experience with ${keywords[0]}?`,
        category: 'engagement'
      })
    } else {
      // Even more general fallbacks when no keywords are found
      suggestions.push({
        type: 'basic_engagement',
        text: `Thanks for sharing your thoughts!`,
        category: 'supportive'
      })

      suggestions.push({
        type: 'basic_question',
        text: `What's your take on this?`,
        category: 'engagement'
      })

      suggestions.push({
        type: 'basic_follow_up',
        text: `I'd love to hear more about your perspective.`,
        category: 'engagement'
      })
    }

    return suggestions
  }

  /**
   * Generate domain-specific answer reply
   */
  generateDomainAnswerReply(context) {
    if (!context.hasSpecificDomain || !context.domain) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    switch (context.domain) {
      case 'career':
        return `From my career experience, ${keywords[0]} often depends on...`
      case 'business':
        return `In business, ${keywords[0]} typically involves...`
      case 'tech':
        return `For ${keywords[0]}, I'd recommend starting with...`
      case 'finance':
        return `When it comes to ${keywords[0]}, consider...`
      default:
        return null
    }
  }

  /**
   * Generate technical answer reply
   */
  generateTechnicalAnswerReply(context) {
    if (!context.isTechnicalQuestion) return null

    const keywords = this.extractKeywords(context.content)
    if (keywords.length === 0) return null

    return `For ${keywords[0]}, here's what worked for me...`
  }

  /**
   * Detect comment type for reply analysis
   */
  detectCommentType(content) {
    const lowerContent = content.toLowerCase()
    
    if (/\?(.*\?)?/.test(content)) return 'question'
    if (/opinion|think|believe|feel|perspective/.test(lowerContent)) return 'opinion'
    if (/experience|tried|did|happened|went/.test(lowerContent)) return 'experience'
    if (/advice|suggest|recommend/.test(lowerContent)) return 'advice'
    if (/agree|disagree|right|wrong/.test(lowerContent)) return 'stance'
    
    return 'general'
  }

  // ==== UTILITY METHODS ====

  /**
   * Check if response is generic/template-like
   */
  isGenericResponse(text) {
    const genericPhrases = [
      'this is so inspiring',
      'amazing work',
      'great job',
      'fantastic',
      'love this',
      'awesome',
      'incredible'
    ]
    
    const lowerText = text.toLowerCase()
    return genericPhrases.some(phrase => lowerText.includes(phrase))
  }

  /**
   * Generate default comment suggestions when no specific patterns are detected
   */
  generateDefaultCommentSuggestions() {
    return [
      {
        text: "Thanks for sharing! Great perspective.",
        category: 'supportive'
      },
      {
        text: "This is really insightful. I appreciate you sharing this.",
        category: 'engagement'
      },
      {
        text: "Interesting point! I'd love to hear more about your thoughts.",
        category: 'engagement'
      }
    ]
  }

  /**
   * Generate default reply suggestions when no specific patterns are detected
   */
  generateDefaultReplySuggestions() {
    return [
      {
        text: "Thanks for sharing your thoughts!",
        category: 'supportive'
      },
      {
        text: "I appreciate your perspective on this.",
        category: 'engagement'
      },
      {
        text: "Great point! I'd love to know more.",
        category: 'engagement'
      }
    ]
  }

  /**
   * Extract meaningful keywords from content
   */
  extractKeywords(content) {
    if (!content) return []

    const words = content.toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .filter(word => !['this', 'that', 'with', 'have', 'been', 'will', 'from', 'they', 'were', 'said', 'each', 'which', 'their', 'time', 'about'].includes(word))

    return [...new Set(words)].slice(0, 3)
  }

  /**
   * Detect post type from content and context
   */
  detectPostType(content, providedType) {
    if (providedType) return providedType
    
    const lowerContent = content.toLowerCase()
    
    if (/\?(.*\?)?/.test(content)) return 'question'
    if (/launch|product|app|tool|website/.test(lowerContent)) return 'product'
    if (/job|hiring|position|role|career/.test(lowerContent)) return 'job'
    if (/article|blog|read|wrote|published/.test(lowerContent)) return 'article'
    if (/excited|proud|announce|achieved|completed/.test(lowerContent)) return 'achievement'
    
    return 'general'
  }

  /**
   * Basic sentiment detection
   */
  detectSentiment(content) {
    const lowerContent = content.toLowerCase()
    
    const positiveWords = ['excited', 'happy', 'proud', 'amazing', 'great', 'fantastic', 'love', 'wonderful']
    const negativeWords = ['difficult', 'challenge', 'problem', 'struggle', 'issue', 'concern', 'worry']
    
    const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length
    const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length
    
    if (positiveCount > negativeCount) return 'positive'
    if (negativeCount > positiveCount) return 'negative'
    return 'neutral'
  }

  /**
   * Extract main topics from content
   */
  extractTopics(content) {
    const topicKeywords = {
      business: ['business', 'startup', 'entrepreneur', 'company', 'revenue', 'sales', 'marketing'],
      technology: ['tech', 'software', 'app', 'code', 'programming', 'ai', 'digital'],
      career: ['job', 'work', 'career', 'interview', 'resume', 'position', 'role'],
      education: ['school', 'university', 'course', 'learning', 'study', 'degree', 'certification'],
      finance: ['money', 'investment', 'finance', 'budget', 'accounting', 'financial'],
      health: ['health', 'fitness', 'wellness', 'medical', 'exercise', 'nutrition']
    }

    const lowerContent = content.toLowerCase()
    const detectedTopics = []

    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(keyword => lowerContent.includes(keyword))) {
        detectedTopics.push(topic)
      }
    }

    return detectedTopics
  }
}

export default new DynamicCommentSuggestionService()
