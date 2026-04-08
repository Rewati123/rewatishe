import { supabase } from '@/lib/supabase'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export class AISupportService {
  static async getCustomerSupport(query, userContext = {}) {
    const prompt = `You are a customer support AI for SHEconomy, a women-focused e-commerce platform. 
    User query: "${query}"
    User context: ${JSON.stringify(userContext)}
    
    Provide helpful, empathetic support. If it's about orders, payments, returns, or technical issues, provide step-by-step guidance.
    Keep responses concise but thorough. Always be supportive and understanding.`
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 400
    })
    
    return response.choices[0].message.content
  }

  static async getVendorSupport(query, vendorContext = {}) {
    const prompt = `You are a vendor support AI for SHEconomy marketplace. Help women entrepreneurs with their business questions.
    Vendor query: "${query}"
    Vendor context: ${JSON.stringify(vendorContext)}
    
    Focus on: inventory management, order fulfillment, marketing tips, pricing strategies, customer service, and platform features.
    Provide actionable business advice and platform guidance.`
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: 500
    })
    
    return response.choices[0].message.content
  }

  static async getAdminSupport(query, adminContext = {}) {
    const prompt = `You are an admin support AI for SHEconomy platform management.
    Admin query: "${query}"
    Context: ${JSON.stringify(adminContext)}
    
    Help with: user management, platform analytics, policy enforcement, technical troubleshooting, and strategic decisions.
    Provide detailed technical and operational guidance.`
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 600
    })
    
    return response.choices[0].message.content
  }

  static async categorizeIssue(userType = 'customer') {
    const prompt = `Generate common issue categories for ${userType}s on SHEconomy platform.
    Return JSON with: { category: string, priority: "low"|"medium"|"high", needsHuman: boolean, suggestedActions: string[] }`

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 200
    })

    try {
      const content = response.choices[0]?.message?.content || ''
      return JSON.parse(content)
    } catch (err) {
      return { category: 'general', priority: 'low', needsHuman: false, suggestedActions: [] }
    }
  }

  static async generateFAQ(userType = 'customer') {
    const prompt = `Generate 10 common FAQ questions and answers for ${userType}s on SHEconomy platform.
    Return JSON array: [{ question: string, answer: string, category: string }]`
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 800
    })

    try {
      const content = response.choices[0]?.message?.content || ''
      const parsed = JSON.parse(content)
      return Array.isArray(parsed) ? parsed : []
    } catch (err) {
      return []
    }
  }

  static async logSupportInteraction(userId, userType, query, response, category) {
    try {
      await supabase.from('support_interactions').insert({
        user_id: userId,
        user_type: userType,
        query,
        ai_response: response,
        category,
        created_at: new Date().toISOString()
      })
    } catch (error) {
      console.error('Error logging support interaction:', error)
    }
  }
}
