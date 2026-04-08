import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    
    console.log('Testing database connectivity...')
    
    // Test basic connection
    const { data: testData, error: testError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1)
    
    if (testError) {
      console.error('Database connection error:', testError)
      return NextResponse.json({
        success: false,
        error: 'Database connection failed',
        details: testError.message
      })
    }
    
    // Check if comments table exists and get sample data
    const { data: commentsTest, error: commentsError } = await supabase
      .from('comments')
      .select('id, content, user_id, post_id')
      .limit(3)
    
    // Check if posts table exists and get sample data
    const { data: postsTest, error: postsError } = await supabase
      .from('posts')
      .select('id, content, user_id')
      .limit(3)
    
    // Get some profiles
    const { data: profilesTest, error: profilesTestError } = await supabase
      .from('profiles')
      .select('id, full_name, username')
      .limit(3)
    
    return NextResponse.json({
      success: true,
      tables: {
        profiles: testError ? 'error' : 'exists',
        comments: commentsError ? 'error' : 'exists',
        posts: postsError ? 'error' : 'exists'
      },
      sampleData: {
        profiles: profilesTest || [],
        comments: commentsTest || [],
        posts: postsTest || []
      },
      counts: {
        profiles: profilesTest?.length || 0,
        comments: commentsTest?.length || 0,
        posts: postsTest?.length || 0
      },
      errors: {
        profiles: testError?.message,
        comments: commentsError?.message,
        posts: postsError?.message
      }
    })
    
  } catch (error) {
    console.error('Test API error:', error)
    return NextResponse.json({
      success: false,
      error: 'Test failed',
      details: error.message
    })
  }
}
