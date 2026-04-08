import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'

export async function POST(request) {
  try {
    const { type, userId, context, content, postContent } = await request.json()

    console.log('AI suggestions request:', { type, userId, context, content })

    if (!type || !userId) {
      return NextResponse.json({ success: false, error: 'Type and userId are required' })
    }

    // Handle different suggestion types
    if (type === 'comment' || type === 'community') {
      return await handleCommentSuggestions(request, { userId, context, content, postContent })
    } else if (type === 'reply') {
      return await handleReplySuggestions(request, { userId, context })
    } else if (type === 'profile') {
      return await handleProfileSuggestions(request, { userId })
    } else {
      return NextResponse.json({ success: false, error: 'Invalid suggestion type' })
    }
  } catch (error) {
    console.error('AI suggestions error:', error)
    return NextResponse.json({ success: false, error: 'Failed to generate suggestions' })
  }
}

async function handleCommentSuggestions(request, { userId, context, content, postContent }) {
  try {
    // Extract context data
    const draft = context?.draft || content || ''
    const mode = context?.mode || 'comment'
    const replyingTo = context?.replyingTo
    const postId = context?.postId
    
    console.log('Comment suggestions context:', { draft, mode, replyingTo, postId })
    
    // Import the dynamic comment suggestion service
    const dynamicCommentService = (await import('@/lib/services/dynamic-comment-suggestion-service')).default
    
    // Get user profile for better context
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    // Generate truly dynamic suggestions based on current input and context
    const suggestions = await dynamicCommentService.getDynamicCommentSuggestions(
      postContent || '',
      'general',
      null, // postAuthor - can be enhanced later
      userProfile,
      draft
    )

    // Filter and format suggestions to return only text
    const formattedSuggestions = suggestions
      .filter(suggestion => suggestion && (suggestion.text || suggestion))
      .map(suggestion => {
        if (typeof suggestion === 'string') return suggestion
        return suggestion.text || suggestion.content || ''
      })
      .filter(text => text.length > 0)
      .slice(0, 3) // Limit to 3 suggestions

    // Only return suggestions if we have dynamic ones
    if (formattedSuggestions.length === 0) {
      return NextResponse.json({ 
        success: true, 
        suggestions: [] // Return empty array instead of static fallbacks
      })
    }

    return NextResponse.json({ 
      success: true, 
      suggestions: formattedSuggestions
    })
  } catch (error) {
    console.error('Comment suggestions error:', error)
    
    // Return empty array instead of static fallbacks
    return NextResponse.json({ 
      success: true, 
      suggestions: []
    })
  }
}

async function handleReplySuggestions(request, { userId, context }) {
  try {
    console.log('Reply suggestions context:', { userId, context })
    
    // Extract reply context data
    const parentComment = context?.parentComment || ''
    const parentAuthor = context?.parentAuthor
    const replyText = context?.replyText || ''
    
    console.log('Reply data extracted:', { parentComment, parentAuthor, replyText })
    
    if (!parentComment || parentComment.trim().length === 0) {
      console.log('No parent comment found, returning empty suggestions')
      return NextResponse.json({ 
        success: true, 
        suggestions: []
      })
    }
    
    // Import the dynamic comment suggestion service
    const dynamicCommentService = (await import('@/lib/services/dynamic-comment-suggestion-service')).default
    
    // Get user profile for better context
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    // Generate dynamic reply suggestions based on parent comment
    const suggestions = await dynamicCommentService.getDynamicReplySuggestions(
      parentComment,
      parentAuthor,
      userProfile,
      replyText
    )

    console.log('Raw reply suggestions:', suggestions)

    // Filter and format suggestions
    const formattedSuggestions = suggestions
      .filter(suggestion => suggestion && (suggestion.text || suggestion))
      .map(suggestion => {
        if (typeof suggestion === 'string') return suggestion
        return suggestion.text || suggestion.content || ''
      })
      .filter(text => text.length > 0)
      .slice(0, 3) // Limit to 3 suggestions

    console.log('Formatted reply suggestions:', formattedSuggestions)

    return NextResponse.json({ 
      success: true, 
      suggestions: formattedSuggestions
    })
  } catch (error) {
    console.error('Reply suggestions error:', error)
    
    // Return empty array instead of static fallbacks
    return NextResponse.json({ 
      success: true, 
      suggestions: []
    })
  }
}

async function handleProfileSuggestions(request, { userId }) {
  try {
    // Get user profile data
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    console.log('Profile lookup result:', { profile: !!profile, error: error?.message, errorCode: error?.code })

    if (error || !profile) {
      // Try to get user from auth.users table and create profile
      const { data: authUser } = await supabase.auth.admin.getUserById(userId)
      
      if (authUser?.user) {
        // Create profile in database
        const profileData = {
          id: authUser.user.id,
          email: authUser.user.email,
          full_name: authUser.user.user_metadata?.full_name || authUser.user.email?.split('@')[0] || 'User',
          occupation: 'Professional',
          location: 'Global',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
        
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert(profileData)
          .select()
          .single()
        
        if (!createError && newProfile) {
          console.log('Created new profile for user')
          const suggestions = generateProfileSuggestions(newProfile, [], [])
          return NextResponse.json({ success: true, suggestions })
        } else {
          console.log('Failed to create profile:', createError?.message)
          // Use fallback profile for suggestions
          const suggestions = generateProfileSuggestions(profileData, [], [])
          return NextResponse.json({ success: true, suggestions })
        }
      }
      
      console.log('No profile or auth user found')
      return NextResponse.json({ success: false, error: 'Profile not found' })
    }

    // Get user's experience and skills
    const [experienceRes, skillsRes] = await Promise.all([
      supabase.from('experiences').select('*').eq('user_id', userId),
      supabase.from('skills').select('*').eq('user_id', userId)
    ])

    const experiences = experienceRes.data || []
    const skills = skillsRes.data || []

    // Generate AI suggestions based on profile data
    const suggestions = generateProfileSuggestions(profile, experiences, skills)

    return NextResponse.json({ success: true, suggestions })
  } catch (error) {
    console.error('Profile suggestions error:', error)
    return NextResponse.json({ success: false, error: 'Failed to generate profile suggestions' })
  }
}



function generateProfileSuggestions(profile, experiences, skills) {
  const suggestions = {}

  // Generate headline suggestions
  if (experiences.length > 0) {
    const latestJob = experiences[0]
    const jobTitle = latestJob.job_title || 'Professional'
    const company = latestJob.company_name || ''
    
    suggestions.headline = `${jobTitle}${company ? ` at ${company}` : ''} | Empowering Women in Business`
  } else {
    suggestions.headline = `${profile.occupation || 'Professional'} | Building the Future of Women's Economy`
  }

  // Generate bio suggestions
  const skillNames = skills.map(s => s.skill_name).slice(0, 3)
  const location = profile.location || 'Global'
  
  suggestions.bio = `Passionate ${profile.occupation || 'professional'} based in ${location}. ` +
    `${skillNames.length > 0 ? `Specialized in ${skillNames.join(', ')}. ` : ''}` +
    `Committed to empowering women entrepreneurs and driving innovation in the SHEconomy. ` +
    `Always open to connecting with like-minded professionals and exploring new opportunities.`

  // Generate skill suggestions based on profile
  const suggestedSkills = generateSkillSuggestions(profile, experiences, skills)
  suggestions.skills = suggestedSkills

  return suggestions
}

function generateSkillSuggestions(profile, experiences, skills) {
  const existingSkills = new Set(skills.map(s => s.skill_name.toLowerCase()))
  const suggestions = []

  // Industry-specific skills
  const occupation = (profile.occupation || '').toLowerCase()
  
  if (occupation.includes('engineer') || occupation.includes('developer')) {
    const techSkills = ['JavaScript', 'Python', 'React', 'Node.js', 'SQL', 'Git', 'AWS']
    suggestions.push(...techSkills.filter(s => !existingSkills.has(s.toLowerCase())))
  } else if (occupation.includes('marketing')) {
    const marketingSkills = ['Digital Marketing', 'SEO', 'Content Strategy', 'Social Media', 'Analytics']
    suggestions.push(...marketingSkills.filter(s => !existingSkills.has(s.toLowerCase())))
  } else if (occupation.includes('design')) {
    const designSkills = ['UI/UX Design', 'Figma', 'Adobe Creative Suite', 'Prototyping', 'User Research']
    suggestions.push(...designSkills.filter(s => !existingSkills.has(s.toLowerCase())))
  } else if (occupation.includes('business') || occupation.includes('entrepreneur')) {
    const businessSkills = ['Strategic Planning', 'Business Development', 'Project Management', 'Leadership']
    suggestions.push(...businessSkills.filter(s => !existingSkills.has(s.toLowerCase())))
  }

  // Universal professional skills
  const universalSkills = ['Communication', 'Leadership', 'Problem Solving', 'Team Collaboration', 'Time Management']
  suggestions.push(...universalSkills.filter(s => !existingSkills.has(s.toLowerCase())))

  return suggestions.slice(0, 8)
}