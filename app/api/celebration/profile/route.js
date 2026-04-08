import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    const cookieStore = await cookies()
    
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
      console.log('Celebration profile API - authentication failed:', { authError, hasUser: !!user })
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }



    // Get user profile first
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('Profile fetch error:', {
        error: profileError,
        message: profileError.message,
        details: profileError.details,
        hint: profileError.hint,
        code: profileError.code,
        userId: user.id
      })
      return NextResponse.json(
        { success: false, error: `Database error: ${profileError.message}` },
        { status: 500 }
      )
    }

    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Profile not found for user' },
        { status: 404 }
      )
    }

    // Get user experiences separately
    const { data: experiences, error: experiencesError } = await supabase
      .from('experiences')
      .select(`
        id,
        job_title,
        company_name,
        start_date,
        end_date,
        is_current,
        description
      `)
      .eq('user_id', user.id)
      .order('is_current', { ascending: false })
      .order('start_date', { ascending: false })

    if (experiencesError) {
      console.error('Experiences fetch error:', experiencesError)
      // Don't fail the whole request if experiences can't be fetched
    }

    // Attach experiences to profile for consistency
    profile.experiences = experiences || []

    // Get current job (most recent experience)
    const currentJob = profile.experiences?.find(exp => exp.is_current) || 
                       profile.experiences?.[0] || null

    // Format the response data for celebrations
    const celebrationData = {
      // Basic profile info
      fullName: profile.full_name || '',
      occupation: profile.occupation || currentJob?.job_title || '',
      location: profile.location || currentJob?.location || '',
      headline: profile.headline || '',
      avatarUrl: profile.avatar_url || '',
      
      // Current job information
      currentPosition: currentJob?.job_title || '',
      currentCompany: currentJob?.company_name || '',
      currentLocation: profile.location || '',
      
      // Work experience for calculations
      totalExperience: profile.experiences?.length || 0,
      workAnniversaryDates: profile.experiences
        ?.filter(exp => exp.is_current && exp.start_date)
        ?.map(exp => ({
          company: exp.company_name,
          startDate: exp.start_date,
          position: exp.job_title
        })) || [],
      
      // Education info
      education: profile.education || '',
      
      // Additional profile data
      bio: profile.bio || '',
      businessName: profile.business_name || '',
      website: profile.website || '',
      
      // Profile completion for better suggestions
      profileCompletion: calculateProfileCompletion(profile)
    }

    return NextResponse.json({
      success: true,
      data: celebrationData
    })

  } catch (error) {
    console.error('Celebration profile API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to calculate profile completion
function calculateProfileCompletion(profile) {
  const fields = [
    'full_name',
    'occupation',
    'location',
    'bio',
    'avatar_url',
    'headline'
  ]
  
  const completed = fields.filter(field => profile[field]?.trim()).length
  return Math.round((completed / fields.length) * 100)
}