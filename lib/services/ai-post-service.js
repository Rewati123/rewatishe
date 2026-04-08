/**
 * AI Post Generation Service
 * Handles AI-powered content creation for posts
 */

class AIPostService {
  constructor() {
    this.apiEndpoint = process.env.NEXT_PUBLIC_AI_API_ENDPOINT || null
    this.apiKey = process.env.NEXT_PUBLIC_AI_API_KEY || null
  }

  /**
   * Generate post content based on prompt and parameters
   */
  async generateContent(prompt, options = {}) {
    const {
      tone = 'professional',
      length = 'medium',
      includeHashtags = true,
      includeEmojis = true,
      userProfile = null
    } = options

    // If no API configured, use mock generation
    if (!this.apiEndpoint || !this.apiKey) {
      return this.mockGenerate(prompt, options)
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          prompt: this.buildPrompt(prompt, options),
          max_tokens: this.getMaxTokens(length),
          temperature: this.getTemperature(tone),
          model: 'gpt-3.5-turbo'
        })
      })

      if (!response.ok) {
        throw new Error(`AI API error: ${response.status}`)
      }

      const data = await response.json()
      return {
        success: true,
        content: data.choices[0].message.content,
        usage: data.usage
      }
    } catch (error) {
      console.error('AI generation error:', error)
      return this.mockGenerate(prompt, options)
    }
  }

  /**
   * Build AI prompt with context and instructions
   */
  buildPrompt(userPrompt, options) {
    const { tone, userProfile } = options
    
    let systemPrompt = `You are a professional LinkedIn post writer. Create engaging, authentic posts that drive meaningful engagement.

Guidelines:
- Write in ${tone} tone
- Keep it conversational and authentic
- Include relevant emojis naturally
- Add 3-5 relevant hashtags at the end
- Structure with clear paragraphs
- Include a call-to-action or question to encourage engagement
- Make it personal and relatable`

    if (userProfile) {
      systemPrompt += `\n\nUser context:
- Industry: ${userProfile.industry || 'Professional'}
- Role: ${userProfile.headline || 'Professional'}
- Company: ${userProfile.company || 'Current workplace'}`
    }

    return `${systemPrompt}\n\nUser request: ${userPrompt}\n\nGenerate a LinkedIn post:`
  }

  /**
   * Get max tokens based on desired length
   */
  getMaxTokens(length) {
    const tokenLimits = {
      short: 150,
      medium: 300,
      long: 500
    }
    return tokenLimits[length] || tokenLimits.medium
  }

  /**
   * Get temperature based on tone
   */
  getTemperature(tone) {
    const temperatures = {
      professional: 0.3,
      casual: 0.7,
      inspiring: 0.8,
      educational: 0.4,
      personal: 0.6
    }
    return temperatures[tone] || temperatures.professional
  }

  /**
   * Mock content generation for development/fallback
   */
  async mockGenerate(prompt, options) {
    const { tone, userProfile } = options
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000))

    const templates = this.getMockTemplates(tone, userProfile)
    const randomTemplate = templates[Math.floor(Math.random() * templates.length)]
    
    // Replace placeholder with user prompt
    const content = randomTemplate.replace('[PROMPT]', prompt)
    
    return {
      success: true,
      content,
      mock: true
    }
  }

  /**
   * Get mock templates based on tone
   */
  getMockTemplates(tone, userProfile) {
    const industry = userProfile?.industry || 'technology'
    
    const templates = {
      professional: [
        `💼 [PROMPT]

This experience has taught me valuable lessons about:
• The importance of continuous learning
• Building strong professional relationships  
• Adapting to change in today's fast-paced environment

What strategies have worked best for you in similar situations?

#ProfessionalGrowth #Leadership #${industry}`,

        `🎯 Reflecting on [PROMPT]...

Key takeaways from this journey:
→ Persistence pays off in the long run
→ Collaboration drives better outcomes
→ Every challenge is a growth opportunity

I'm curious to hear your thoughts and experiences!

#Innovation #TeamWork #${industry} #ProfessionalDevelopment`,

        `📈 [PROMPT]

Here's what I've learned along the way:

✅ Focus on value creation
✅ Listen more than you speak  
✅ Embrace feedback as a gift
✅ Stay curious and keep learning

What would you add to this list?

#Growth #Success #${industry} #Leadership`
      ],

      casual: [
        `Hey LinkedIn! 👋

So, [PROMPT] and honestly, it's been quite the journey!

Here's the real talk:
• It wasn't as easy as I thought it would be
• I made mistakes (lots of them! 😅)
• But every setback taught me something new
• The support from my network has been incredible

Anyone else been through something similar? Would love to hear your stories!

#RealTalk #Journey #Learning #${industry}`,

        `🌟 Quick story time...

[PROMPT] and it completely changed my perspective!

The biggest surprises:
→ Things rarely go as planned (and that's okay!)
→ The best insights come from unexpected places
→ Community support makes all the difference

What's been your biggest "aha!" moment recently?

#StoryTime #Growth #Community #${industry}`,

        `Coffee thoughts ☕️

[PROMPT] and I can't stop thinking about it...

Random observations:
• We often overcomplicate simple things
• The best solutions are usually the obvious ones
• Asking "why" more often leads to better answers

What's on your mind today?

#CoffeeThoughts #Simplicity #${industry} #MondayMotivation`
      ],

      inspiring: [
        `✨ [PROMPT]

Remember:
🌟 Every expert was once a beginner
🌟 Your unique perspective matters
🌟 Small steps lead to big changes
🌟 Progress > Perfection

Whatever you're working on today, you're capable of more than you think.

Keep pushing forward. The world needs what you have to offer! 💪

#Motivation #BelieveInYourself #KeepGoing #${industry} #Inspiration`,

        `🚀 [PROMPT]

Here's your reminder that:

💫 Challenges are opportunities in disguise
💫 Your journey is uniquely yours
💫 Every setback is a setup for a comeback
💫 You're stronger than you realize

Don't let anyone dim your light. Shine bright! ✨

#Inspiration #Resilience #YouGotThis #${industry} #Motivation`,

        `🌈 [PROMPT]

Life lesson: 

The magic happens when you:
→ Believe in yourself even when others don't
→ Take action despite the fear
→ Learn from every experience
→ Celebrate small wins along the way

Your dreams are valid. Go chase them! 🎯

#DreamBig #TakeAction #${industry} #Inspiration #Success`
      ],

      educational: [
        `📚 [PROMPT]

Let me break this down:

🔍 The Problem:
[Brief explanation of the challenge or topic]

💡 The Solution:
• Step 1: [Key action item]
• Step 2: [Key action item]  
• Step 3: [Key action item]

📊 The Result:
[Expected outcome or benefit]

Have you tried this approach? What's worked for you?

#Education #Learning #${industry} #Tips #Knowledge`,

        `🎓 Today I learned about [PROMPT]...

Here are the key insights:

1️⃣ [First key point]
2️⃣ [Second key point]
3️⃣ [Third key point]

Why this matters:
→ [Practical application]
→ [Industry relevance]
→ [Future implications]

What's the most valuable thing you've learned recently?

#TodayILearned #${industry} #Knowledge #Growth #Learning`,

        `🧠 Deep dive: [PROMPT]

The fundamentals:
✓ [Core concept 1]
✓ [Core concept 2]
✓ [Core concept 3]

Common mistakes to avoid:
❌ [Mistake 1]
❌ [Mistake 2]

Pro tips:
💡 [Tip 1]
💡 [Tip 2]

Questions? Drop them in the comments!

#DeepDive #${industry} #Education #Tips #Learning`
      ],

      personal: [
        `💭 [PROMPT]

Being vulnerable here...

This journey has been:
• Harder than I expected
• More rewarding than I imagined
• Full of unexpected lessons
• Worth every challenge

The biggest lesson? It's okay to not have all the answers.

What's something you're learning about yourself lately?

#Vulnerability #Growth #RealTalk #${industry} #PersonalJourney`,

        `❤️ [PROMPT]

Honestly, I used to think [common misconception].

But here's what I've realized:
→ [Personal insight 1]
→ [Personal insight 2]  
→ [Personal insight 3]

It's funny how life teaches us exactly what we need to know, when we need to know it.

What belief have you changed your mind about?

#PersonalGrowth #Mindset #${industry} #Reflection #Life`,

        `🌱 [PROMPT]

A year ago, I never would have imagined...

The journey taught me:
• Courage isn't the absence of fear
• Growth happens outside comfort zones
• Support systems are everything
• Celebrating small wins matters

Still learning, still growing, still grateful.

What's your biggest growth moment this year?

#PersonalJourney #Growth #Gratitude #${industry} #Reflection`
      ]
    }

    return templates[tone] || templates.professional
  }

  /**
   * Generate content variations
   */
  async generateVariations(originalContent, count = 3) {
    const variations = []
    
    for (let i = 0; i < count; i++) {
      // Simple variation logic - in real implementation, use AI
      const variation = await this.mockGenerate(
        "Create a variation of this content", 
        { tone: 'professional' }
      )
      variations.push(variation.content)
    }
    
    return variations
  }

  /**
   * Improve existing content
   */
  async improveContent(content, improvements = []) {
    // Mock improvement - in real implementation, use AI
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    let improved = content
    
    if (improvements.includes('add_emojis')) {
      improved = this.addEmojis(improved)
    }
    
    if (improvements.includes('add_hashtags')) {
      improved = this.addHashtags(improved)
    }
    
    if (improvements.includes('improve_engagement')) {
      improved += "\n\nWhat's your experience with this? I'd love to hear your thoughts!"
    }
    
    return {
      success: true,
      content: improved,
      improvements: improvements
    }
  }

  /**
   * Add emojis to content
   */
  addEmojis(content) {
    const emojiMap = {
      'success': '🎉',
      'learning': '📚',
      'growth': '🌱',
      'team': '👥',
      'innovation': '💡',
      'challenge': '🎯',
      'achievement': '🏆'
    }
    
    let result = content
    Object.entries(emojiMap).forEach(([word, emoji]) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi')
      result = result.replace(regex, `${emoji} ${word}`)
    })
    
    return result
  }

  /**
   * Add relevant hashtags
   */
  addHashtags(content) {
    const commonHashtags = [
      '#ProfessionalGrowth',
      '#Leadership', 
      '#Innovation',
      '#TeamWork',
      '#Learning',
      '#Success'
    ]
    
    const selectedTags = commonHashtags.slice(0, 3).join(' ')
    return content + '\n\n' + selectedTags
  }
}

export default new AIPostService()