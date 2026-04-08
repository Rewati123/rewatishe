import { supabase } from '@/lib/supabase'
import { OpenAISuggestionService } from './openai-suggestion-service'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export class EnhancedAISupportService {
  /**
   * Main support method that includes error handling and suggestions fallback
   */
  static async handleSupportQuery(query, userType, userId, context = {}) {
    try {
      // Get user profile for context
      const userProfile = await this.getUserProfile(userId)
      const fullContext = { ...context, profile: userProfile }

      // First attempt: Get AI response and categorization
      const [aiResponse, issueCategory] = await Promise.all([
        this.getAIResponse(query, userType, fullContext),
        this.categorizeIssue(query, userType)
      ])

      // If AI response is successful, fetch related suggestions
      const suggestions = await this.fetchRelatedSuggestions(query, userType, userProfile, issueCategory)

      // Enhanced response with suggestions
      const enhancedResponse = this.enhanceResponseWithSuggestions(aiResponse, suggestions, issueCategory)

      // Log the interaction
      const interactionId = await this.logSupportInteraction(
        userId, 
        userType, 
        query, 
        enhancedResponse, 
        issueCategory.category,
        issueCategory.priority,
        issueCategory.needsHuman
      )

      return {
        success: true,
        response: enhancedResponse,
        category: issueCategory,
        needsHuman: issueCategory.needsHuman,
        suggestions: suggestions,
        interactionId: interactionId
      }

    } catch (error) {
      console.error('AI Support Error:', error)
      
      // Fallback: Fetch suggestions from database when AI fails
      return await this.handleErrorWithFallback(query, userType, userId, error)
    }
  }

  /**
   * Error handling with database fallback suggestions
   */
  static async handleErrorWithFallback(query, userType, userId, originalError) {
    try {
      const userProfile = await this.getUserProfile(userId)
      
      // Fetch suggestions from database/knowledge base as fallback
      const fallbackSuggestions = await this.getFallbackSuggestions(query, userType, userProfile)
      
      // Generate fallback response with suggestions
      const fallbackResponse = this.generateFallbackResponse(fallbackSuggestions, userType)

      // Log the error interaction
      const interactionId = await this.logSupportInteraction(
        userId, 
        userType, 
        query, 
        fallbackResponse,
        'error_fallback',
        'high',
        true, // Always needs human when AI fails
        originalError.message
      )

      return {
        success: true, // We still provide a response
        response: fallbackResponse,
        category: { 
          category: 'error_fallback', 
          priority: 'high', 
          needsHuman: true 
        },
        needsHuman: true,
        suggestions: fallbackSuggestions,
        isErrorFallback: true,
        interactionId: interactionId
      }

    } catch (fallbackError) {
      console.error('Fallback Error:', fallbackError)
      
      // Ultimate fallback - minimal response
      return {
        success: false,
        response: "I apologize, but I'm experiencing technical difficulties. Please try again or contact human support for immediate assistance.",
        category: { category: 'system_error', priority: 'urgent', needsHuman: true },
        needsHuman: true,
        suggestions: [],
        isErrorFallback: true,
        error: fallbackError.message
      }
    }
  }

  /**
   * Fetch related suggestions from multiple sources
   */
  static async fetchRelatedSuggestions(query, userType, userProfile, issueCategory) {
    const suggestions = {
      knowledgeBase: [],
      relatedProducts: [],
      communityPosts: [],
      businessAdvice: []
    }

    try {
      // Fetch from knowledge base
      suggestions.knowledgeBase = await this.getKnowledgeBaseSuggestions(query, userType, issueCategory.category)
      
      // Fetch context-appropriate suggestions
      if (userType === 'customer') {
        suggestions.relatedProducts = await this.getProductSuggestions(userProfile, issueCategory)
      } else if (userType === 'vendor') {
        suggestions.businessAdvice = await this.getBusinessAdviceSuggestions(query, userProfile)
      }

      // Always fetch community suggestions for engagement
      suggestions.communityPosts = await this.getCommunityPostSuggestions(userProfile)

    } catch (error) {
      console.error('Error fetching suggestions:', error)
    }

    return suggestions
  }

  /**
   * Get suggestions from knowledge base
   */
  static async getKnowledgeBaseSuggestions(query, userType, category) {
    try {
      const { data, error } = await supabase
        .from('support_knowledge_base')
        .select('id, title, content, category, tags')
        .eq('user_type', userType)
        .eq('is_active', true)
        .or(`category.ilike.%${category}%,title.ilike.%${query}%,content.ilike.%${query}%`)
        .limit(3)

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error fetching KB suggestions:', error)
      return []
    }
  }

  /**
   * Get product suggestions using AI service
   */
  static async getProductSuggestions(userProfile, issueCategory) {
    try {
      const context = { 
        issue_category: issueCategory.category,
        issue_priority: issueCategory.priority
      }
      return await OpenAISuggestionService.getProductSuggestions(userProfile, context)
    } catch (error) {
      console.error('Error fetching product suggestions:', error)
      return []
    }
  }

  /**
   * Get business advice suggestions
   */
  static async getBusinessAdviceSuggestions(query, userProfile) {
    try {
      const businessType = userProfile?.business_name || 'general'
      return await OpenAISuggestionService.getBusinessAdvice(businessType, query)
    } catch (error) {
      console.error('Error fetching business advice:', error)
      return []
    }
  }

  /**
   * Get community post suggestions
   */
  static async getCommunityPostSuggestions(userProfile) {
    try {
      return await OpenAISuggestionService.getCommunityPostSuggestions(userProfile, [])
    } catch (error) {
      console.error('Error fetching community suggestions:', error)
      return []
    }
  }

  /**
   * Get fallback suggestions from database
   */
  static async getFallbackSuggestions(query, userType, userProfile) {
    try {
      const keywordSearch = query.toLowerCase()
      
      // Get most popular KB articles for this user type
      const { data: kbSuggestions } = await supabase
        .from('support_knowledge_base')
        .select('id, title, content, category')
        .eq('user_type', userType)
        .eq('is_active', true)
        .order('helpful_count', { ascending: false })
        .limit(5)

      // Get recent similar support interactions
      const { data: recentInteractions } = await supabase
        .from('support_interactions')
        .select('query, ai_response')
        .eq('user_type', userType)
        .order('created_at', { ascending: false })
        .limit(3)

      return {
        knowledgeBase: kbSuggestions || [],
        recentSolutions: recentInteractions || [],
        fallbackAdvice: this.getGenericAdvice(userType)
      }

    } catch (error) {
      console.error('Error fetching fallback suggestions:', error)
      return {
        knowledgeBase: [],
        recentSolutions: [],
        fallbackAdvice: this.getGenericAdvice(userType)
      }
    }
  }

  /**
   * Generate fallback response with suggestions
   */
  static generateFallbackResponse(suggestions, userType) {
    let response = "I apologize, but I encountered an error while processing your request. "
    
    if (suggestions.knowledgeBase && suggestions.knowledgeBase.length > 0) {
      response += "However, I found some helpful resources that might assist you:\n\n"
      suggestions.knowledgeBase.forEach((kb, index) => {
        response += `${index + 1}. **${kb.title}**: ${kb.content.substring(0, 100)}...\n`
      })
    }

    if (suggestions.recentSolutions && suggestions.recentSolutions.length > 0) {
      response += "\n**Recent solutions that helped others:**\n"
      suggestions.recentSolutions.forEach((solution, index) => {
        response += `${index + 1}. ${solution.ai_response.substring(0, 80)}...\n`
      })
    }

    response += "\n**For immediate assistance, please:**\n"
    response += "• Try the suggestions above\n"
    response += "• Contact human support for personalized help\n"
    response += "• Check our knowledge base for more resources\n"

    if (userType === 'vendor') {
      response += "• Join our vendor community for peer support\n"
    }

    return response
  }

  /**
   * Enhance AI response with suggestions
   */
  static enhanceResponseWithSuggestions(aiResponse, suggestions, issueCategory) {
    let enhancedResponse = aiResponse

    // Add relevant suggestions based on category
    if (suggestions.knowledgeBase && suggestions.knowledgeBase.length > 0) {
      enhancedResponse += "\n\n**📚 Related Resources:**\n"
      suggestions.knowledgeBase.slice(0, 2).forEach((kb, index) => {
        enhancedResponse += `${index + 1}. ${kb.title}\n`
      })
    }

    if (suggestions.relatedProducts && suggestions.relatedProducts.length > 0) {
      enhancedResponse += "\n\n**🛍️ You might also like:**\n"
      suggestions.relatedProducts.slice(0, 2).forEach((product, index) => {
        enhancedResponse += `${index + 1}. ${product.title} - ${product.description}\n`
      })
    }

    if (suggestions.businessAdvice && suggestions.businessAdvice.length > 0) {
      enhancedResponse += "\n\n**💡 Business Tip:**\n"
      enhancedResponse += suggestions.businessAdvice[0]?.advice || ""
    }

    return enhancedResponse
  }

  /**
   * Get AI response based on user type
   */
  static async getAIResponse(query, userType, context) {
    switch (userType) {
      case 'customer':
        return await this.getCustomerSupport(query, context)
      case 'vendor':
        return await this.getVendorSupport(query, context)
      case 'admin':
        return await this.getAdminSupport(query, context)
      default:
        return await this.getCustomerSupport(query, context)
    }
  }

  /**
   * Customer support with enhanced context
   */
  static async getCustomerSupport(query, userContext = {}) {
    const prompt = `You are a customer support AI for SHEconomy, a women-focused e-commerce platform. 
    User query: "${query}"
    User context: ${JSON.stringify(userContext)}
    
    Provide helpful, empathetic support. If it's about orders, payments, returns, or technical issues, provide step-by-step guidance.
    Keep responses concise but thorough. Always be supportive and understanding.
    Focus on women's needs and provide inclusive, supportive responses.`

    if (!process.env.OPENAI_API_KEY) {
      return "I'm here to help. Our AI is temporarily unavailable. Please share details (order number, error, steps tried), or check your dashboard for orders, payments, returns.";
    }
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 400
    })
    
    return response.choices[0].message.content
  }

  /**
   * Vendor support with business context
   */
  static async getVendorSupport(query, vendorContext = {}) {
    const prompt = `You are a vendor support AI for SHEconomy marketplace. Help women entrepreneurs with their business questions.
    Vendor query: "${query}"
    Vendor context: ${JSON.stringify(vendorContext)}
    
    Focus on: inventory management, order fulfillment, marketing tips, pricing strategies, customer service, and platform features.
    Provide actionable business advice and platform guidance. Be encouraging and supportive of women entrepreneurs.`

    if (!process.env.OPENAI_API_KEY) {
      return "AI tips are temporarily unavailable. For now: review inventory, orders, marketing, and pricing. Check your shop dashboard analytics for quick wins.";
    }
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: 500
    })
    
    return response.choices[0].message.content
  }

  /**
   * Admin support
   */
  static async getAdminSupport(query, adminContext = {}) {
    const prompt = `You are an admin support AI for SHEconomy platform management.
    Admin query: "${query}"
    Context: ${JSON.stringify(adminContext)}
    
    Help with: user management, platform analytics, policy enforcement, technical troubleshooting, and strategic decisions.
    Provide detailed technical and operational guidance.`

    if (!process.env.OPENAI_API_KEY) {
      return "Admin assistant temporarily offline. Check ticket queues, error logs, and recent deployments. Use the admin dashboard metrics for triage.";
    }
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 600
    })
    
    return response.choices[0].message.content
  }

  /**
   * Categorize issue using AI
   */
  static async categorizeIssue(query, userType = 'customer') {
    const prompt = `Categorize this ${userType} support query: "${query}"
    
    Return JSON with: { category: string, priority: "low"|"medium"|"high", needsHuman: boolean, suggestedActions: string[] }
    
    Consider these categories:
    - Customer: order_issue, payment_problem, account_help, product_question, returns_refunds, technical_issue
    - Vendor: inventory_help, order_management, payment_setup, marketing_advice, technical_support
    - Admin: user_management, platform_issue, policy_question, analytics_help, system_error
    
    Set needsHuman=true for: complex issues, complaints, refund requests, technical errors, policy violations.`

    if (!process.env.OPENAI_API_KEY) {
      return {
        category: 'general_inquiry',
        priority: 'medium',
        needsHuman: false,
        suggestedActions: ['Contact support if issue persists']
      };
    }
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 300
    })
    
    try {
      return JSON.parse(response.choices[0].message.content)
    } catch (error) {
      // Fallback categorization
      return {
        category: 'general_inquiry',
        priority: 'medium',
        needsHuman: false,
        suggestedActions: ['Contact support if issue persists']
      }
    }
  }

  /**
   * Enhanced logging with error tracking
   */
  static async logSupportInteraction(userId, userType, query, response, category, priority = 'medium', needsHuman = false, errorMessage = null) {
    try {
      const { data, error } = await supabase
        .from('support_interactions')
        .insert({
          user_id: userId,
          user_type: userType,
          query,
          ai_response: response,
          created_at: new Date().toISOString()
        })
        .select('id')
        .single()

      if (error) throw error

      // Log error details if this was an error interaction
      if (errorMessage) {
        console.error('Support interaction error logged:', {
          interactionId: data.id,
          error: errorMessage,
          userId,
          query
        })
      }

      return data.id
    } catch (error) {
      console.error('Error logging support interaction:', error)
      return null
    }
  }

  /**
   * Get user profile safely
   */
  static async getUserProfile(userId) {
    if (!userId) return null

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error fetching user profile:', error)
      return null
    }
  }

  /**
   * Get generic advice for fallback
   */
  static getGenericAdvice(userType) {
    const advice = {
      customer: [
        "Check your order history in your account dashboard",
        "Contact customer service for order-related issues",
        "Review our return and refund policy",
        "Browse our FAQ section for common questions"
      ],
      vendor: [
        "Review your shop analytics for business insights",
        "Update your product listings regularly",
        "Engage with the vendor community",
        "Check platform policies and guidelines"
      ],
      admin: [
        "Monitor platform metrics and user activity",
        "Review support ticket queues",
        "Check system status and alerts",
        "Update platform policies as needed"
      ]
    }

    return advice[userType] || advice.customer
  }
}
