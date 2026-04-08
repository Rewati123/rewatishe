import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import OpenAI from 'openai'

const apiKey = process.env.OPENAI_API_KEY
const openai = apiKey ? new OpenAI({ apiKey }) : null

// LinkedIn-style AI hashtag suggestions based on content context
function generateContextualHashtags(query, postContent = '') {
  const lc = query.toLowerCase()
  const contentLc = postContent.toLowerCase()
  const combined = `${lc} ${contentLc}`.trim()
  
  // Industry-specific hashtag mapping
  const industryHashtags = {
    tech: ['#technology', '#innovation', '#digitaltransformation', '#AI', '#startup', '#coding', '#softwaredev'],
    business: ['#business', '#entrepreneurship', '#strategy', '#growth', '#leadership', '#success', '#marketing'],
    wellness: ['#wellness', '#health', '#selfcare', '#mindfulness', '#fitness', '#mentalhealth', '#lifestyle'],
    education: ['#education', '#learning', '#skills', '#development', '#knowledge', '#training', '#growth'],
    finance: ['#finance', '#investing', '#money', '#wealth', '#financial', '#economics', '#fintech'],
    career: ['#career', '#job', '#professional', '#networking', '#skills', '#workplace', '#opportunity'],
    women: ['#womenentrepreneurs', '#empowerment', '#femalefounder', '#womeninbusiness', '#sheconomy', '#girlboss'],
    social: ['#community', '#networking', '#connection', '#inspiration', '#motivation', '#support', '#collaboration']
  }
  
  const contextualSuggestions = []
  
  // Detect content themes
  if (/\b(tech|software|digital|AI|innovation|startup|app|code)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.tech)
  }
  if (/\b(business|entrepreneur|strategy|growth|leader|success|market)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.business)
  }
  if (/\b(health|wellness|self|care|mind|fit|mental|life)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.wellness)
  }
  if (/\b(learn|education|skill|develop|knowledge|train|course)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.education)
  }
  if (/\b(money|finance|invest|wealth|financial|economic|fund)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.finance)
  }
  if (/\b(career|job|work|professional|network|workplace|opportunity)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.career)
  }
  if (/\b(women|female|girl|empower|she)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.women)
  }
  if (/\b(community|network|connect|inspire|motivat|support|collaborat)\b/.test(combined)) {
    contextualSuggestions.push(...industryHashtags.social)
  }
  
  // Add trending and popular hashtags
  const trendingHashtags = [
    '#mondaymotivation', '#thoughtleadership', '#inspiration', '#goals', '#achievement',
    '#teamwork', '#productivity', '#innovation', '#future', '#change', '#impact'
  ]
  
  // Return contextual suggestions that match the query
  const matchingHashtags = [...contextualSuggestions, ...trendingHashtags]
    .filter(hashtag => hashtag.toLowerCase().includes(lc))
    .slice(0, 8)
  
  return [...new Set(matchingHashtags)]
}

// Generate AI-powered hashtag suggestions using OpenAI
async function generateAIHashtagSuggestions(query, postContent = '') {
  if (!openai) return []
  
  try {
    const prompt = `Based on this content: "${query} ${postContent}", suggest 5 relevant professional hashtags for a LinkedIn-style social platform for women entrepreneurs. Focus on business, entrepreneurship, and professional growth themes. Return only hashtags starting with #, one per line.`
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a social media expert helping create relevant hashtags for professional posts. Focus on business, entrepreneurship, and women empowerment themes.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 100
    })
    
    const content = response.choices[0]?.message?.content || ''
    const aiHashtags = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('#'))
      .slice(0, 5)
    
    return aiHashtags
  } catch (error) {
    console.error('AI hashtag generation error:', error)
    return []
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const postContent = searchParams.get('content') || '' // Optional post content for context
    
    if (!query || query.length < 1) {
      // Return trending hashtags when no query
      const trendingHashtags = [
        '#entrepreneurship', '#womenentrepreneurs', '#business', '#innovation', 
        '#leadership', '#success', '#empowerment', '#networking', '#growth'
      ]
      return NextResponse.json({ hashtags: trendingHashtags })
    }

    const supabase = await createServerSupabaseClient()
    const allHashtags = new Set()
    
    // 1. Get existing hashtags from database (quick response)
    try {
      const { data: posts } = await supabase
        .from('posts')
        .select('content, tags')
        .not('tags', 'is', null)
        .limit(50)

      if (posts) {
        posts.forEach(post => {
          // Add from tags array
          if (post.tags) {
            post.tags.forEach(tag => {
              const hashtag = tag.startsWith('#') ? tag : `#${tag}`
              if (hashtag.toLowerCase().includes(query.toLowerCase())) {
                allHashtags.add(hashtag)
              }
            })
          }
          
          // Extract from content
          const contentHashtags = post.content.match(/#\w+/g) || []
          contentHashtags.forEach(hashtag => {
            if (hashtag.toLowerCase().includes(query.toLowerCase())) {
              allHashtags.add(hashtag)
            }
          })
        })
      }
    } catch (dbError) {
      console.error('Database hashtag fetch error:', dbError)
    }
    
    // 2. Add contextual AI suggestions (LinkedIn-style)
    const contextualHashtags = generateContextualHashtags(query, postContent)
    contextualHashtags.forEach(hashtag => allHashtags.add(hashtag))
    
    // 3. Get AI-powered suggestions if available
    if (openai && query.length > 2) {
      try {
        const aiHashtags = await generateAIHashtagSuggestions(query, postContent)
        aiHashtags.forEach(hashtag => allHashtags.add(hashtag))
      } catch (aiError) {
        console.error('AI hashtag error:', aiError)
      }
    }
    
    // 4. Add popular platform-specific hashtags
    const platformHashtags = [
      '#sheconomy', '#femalefounder', '#womenentrepreneurs', '#girlboss',
      '#empowerment', '#businesswoman', '#entrepreneur', '#networking',
      '#success', '#inspiration', '#leadership', '#growth', '#innovation'
    ]
    
    platformHashtags.forEach(hashtag => {
      if (hashtag.toLowerCase().includes(query.toLowerCase())) {
        allHashtags.add(hashtag)
      }
    })
    
    // Sort by relevance and popularity
    const hashtags = Array.from(allHashtags)
      .sort((a, b) => {
        // Prioritize exact matches
        const aExact = a.toLowerCase().includes(query.toLowerCase())
        const bExact = b.toLowerCase().includes(query.toLowerCase())
        if (aExact && !bExact) return -1
        if (!aExact && bExact) return 1
        
        // Then by length (shorter = more popular)
        return a.length - b.length
      })
      .slice(0, 8) // LinkedIn typically shows 6-8 suggestions
    
    return NextResponse.json({ 
      hashtags,
      source: openai ? 'ai_enhanced' : 'contextual',
      total: hashtags.length
    })
  } catch (error) {
    console.error('Hashtags API error:', error)
    return NextResponse.json({ hashtags: [] })
  }
}