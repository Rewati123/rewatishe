import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function POST(request) {
  try {
    const { query, template, profileData } = await request.json()
    
    const cookieStore = cookies()
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    // Generate AI-powered suggestions based on context
    const suggestions = await generateJobTitleSuggestions(query, template, profileData)

    return NextResponse.json({
      success: true,
      suggestions
    })

  } catch (error) {
    console.error('AI job title suggestions error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function generateJobTitleSuggestions(query, template, profileData) {
  // Base suggestions by category
  const baseSuggestions = {
    technology: [
      'Software Engineer', 'Senior Developer', 'Tech Lead', 'Engineering Manager',
      'Product Manager', 'Data Scientist', 'DevOps Engineer', 'Full Stack Developer',
      'Frontend Developer', 'Backend Developer', 'Mobile Developer', 'QA Engineer',
      'System Architect', 'CTO', 'VP Engineering', 'Principal Engineer'
    ],
    business: [
      'Business Analyst', 'Operations Manager', 'Project Manager', 'Account Manager',
      'Sales Manager', 'Marketing Manager', 'HR Manager', 'Finance Manager',
      'Strategy Consultant', 'Business Development Manager', 'Program Manager',
      'Director of Operations', 'VP Business Development', 'Chief Operating Officer'
    ],
    design: [
      'UX Designer', 'UI Designer', 'Product Designer', 'Graphic Designer',
      'Creative Director', 'Design Lead', 'Visual Designer', 'Interaction Designer',
      'User Researcher', 'Brand Designer', 'Art Director', 'Design Manager'
    ],
    healthcare: [
      'Nurse', 'Doctor', 'Physician', 'Healthcare Administrator', 'Medical Assistant',
      'Physical Therapist', 'Pharmacist', 'Healthcare Consultant', 'Medical Director',
      'Clinical Research Coordinator', 'Healthcare Manager', 'Medical Writer'
    ],
    education: [
      'Teacher', 'Professor', 'Academic Advisor', 'Curriculum Developer',
      'Education Administrator', 'Principal', 'Dean', 'Training Manager',
      'Instructional Designer', 'Education Consultant', 'School Counselor'
    ],
    finance: [
      'Financial Analyst', 'Investment Banker', 'Portfolio Manager', 'Risk Manager',
      'CFO', 'Controller', 'Accountant', 'Financial Advisor', 'Credit Analyst',
      'Treasury Manager', 'Finance Director', 'Investment Advisor'
    ]
  }

  // Smart matching based on query
  let suggestions = []
  
  if (!query || query.length < 2) {
    // If no query, provide suggestions based on profile
    if (profileData?.currentPosition) {
      suggestions.push(profileData.currentPosition)
    }
    
    if (profileData?.occupation) {
      suggestions.push(profileData.occupation)
    }
    
    // Add general popular titles
    suggestions.push(
      'Software Engineer',
      'Product Manager', 
      'Marketing Manager',
      'Business Analyst',
      'Project Manager',
      'Sales Manager'
    )
  } else {
    // AI-like matching based on query
    const queryLower = query.toLowerCase()
    
    // Exact matches first
    Object.values(baseSuggestions).flat().forEach(title => {
      if (title.toLowerCase().includes(queryLower)) {
        suggestions.push(title)
      }
    })
    
    // Fuzzy matching for partial words
    if (suggestions.length < 5) {
      const fuzzyMatches = getFuzzyMatches(queryLower, Object.values(baseSuggestions).flat())
      suggestions.push(...fuzzyMatches)
    }
    
    // Template-specific suggestions
    if (template && suggestions.length < 8) {
      const templateSuggestions = getTemplateSuggestions(template, queryLower)
      suggestions.push(...templateSuggestions)
    }
  }
  
  // Remove duplicates and limit results
  suggestions = [...new Set(suggestions)].slice(0, 8)
  
  // Add context-aware suggestions based on profile
  if (profileData && suggestions.length < 6) {
    const contextSuggestions = getContextSuggestions(profileData, queryLower)
    suggestions.push(...contextSuggestions)
  }
  
  // Final cleanup and formatting
  return [...new Set(suggestions)]
    .slice(0, 8)
    .map(title => ({
      title,
      category: getCategoryForTitle(title, baseSuggestions),
      relevanceScore: calculateRelevance(title, query, profileData)
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
}

function getFuzzyMatches(query, titles) {
  const matches = []
  const queryWords = query.split(' ')
  
  titles.forEach(title => {
    const titleLower = title.toLowerCase()
    let score = 0
    
    queryWords.forEach(word => {
      if (word.length > 2) {
        // Partial word matching
        if (titleLower.includes(word)) score += 2
        
        // Starting with word
        if (titleLower.startsWith(word)) score += 3
        
        // Word boundary matching  
        const wordBoundary = new RegExp(`\\b${word}`, 'i')
        if (wordBoundary.test(title)) score += 4
      }
    })
    
    if (score > 0) {
      matches.push({ title, score })
    }
  })
  
  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(m => m.title)
}

function getTemplateSuggestions(template, query) {
  const templateTitles = {
    'new-job': [
      'Senior ' + query, 
      'Lead ' + query,
      query + ' Manager',
      'Principal ' + query,
      query + ' Director'
    ],
    'promotion': [
      'Senior ' + query,
      query + ' Manager', 
      query + ' Director',
      'Head of ' + query,
      'VP ' + query
    ],
    'work-anniversary': [
      query + ' Specialist',
      query + ' Expert', 
      query + ' Lead',
      'Senior ' + query
    ]
  }
  
  return templateTitles[template] || []
}

function getContextSuggestions(profileData, query) {
  const suggestions = []
  
  // Industry-based suggestions
  if (profileData.currentCompany) {
    const company = profileData.currentCompany.toLowerCase()
    
    if (company.includes('tech') || company.includes('software')) {
      suggestions.push('Software Engineer', 'Product Manager', 'Tech Lead')
    } else if (company.includes('consulting')) {
      suggestions.push('Consultant', 'Principal Consultant', 'Managing Director')  
    } else if (company.includes('finance') || company.includes('bank')) {
      suggestions.push('Financial Analyst', 'Investment Manager', 'Risk Manager')
    }
  }
  
  // Location-based suggestions
  if (profileData.location) {
    const location = profileData.location.toLowerCase()
    
    if (location.includes('san francisco') || location.includes('silicon valley')) {
      suggestions.push('Software Engineer', 'Product Manager', 'Data Scientist')
    } else if (location.includes('new york')) {
      suggestions.push('Investment Banker', 'Marketing Manager', 'Business Analyst')
    }
  }
  
  return suggestions
}

function getCategoryForTitle(title, baseSuggestions) {
  for (const [category, titles] of Object.entries(baseSuggestions)) {
    if (titles.includes(title)) {
      return category
    }
  }
  return 'general'
}

function calculateRelevance(title, query, profileData) {
  let score = 0
  
  if (!query) return score
  
  const titleLower = title.toLowerCase()
  const queryLower = query.toLowerCase()
  
  // Exact match bonus
  if (titleLower === queryLower) score += 10
  
  // Contains query bonus
  if (titleLower.includes(queryLower)) score += 5
  
  // Starts with query bonus  
  if (titleLower.startsWith(queryLower)) score += 7
  
  // Profile relevance bonus
  if (profileData?.currentPosition && 
      titleLower.includes(profileData.currentPosition.toLowerCase())) {
    score += 3
  }
  
  if (profileData?.occupation && 
      titleLower.includes(profileData.occupation.toLowerCase())) {
    score += 2
  }
  
  return score
}