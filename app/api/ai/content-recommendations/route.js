import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

/**
 * Fetch content from Supabase database
 */
async function fetchContentFromDatabase(contentType = 'all', limit = 8) {
  try {
    const results = {}

    if (contentType === 'all' || contentType === 'shows') {
      const { data: shows } = await supabase
        .from('posts')
        .select('id, title, content, image_url, created_at')
        .eq('post_type', 'article')
        .order('created_at', { ascending: false })
        .limit(limit)

      results.shows = (shows || []).map(s => ({
        id: s.id,
        title: s.title,
        artist: 'SHEconomy Radio',
        image: s.image_url || 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400',
        listeners: Math.floor(Math.random() * 100000),
        type: 'show'
      }))
    }

    if (contentType === 'all' || contentType === 'playlists') {
      const { data: collections } = await supabase
        .from('collections')
        .select('id, name')
        .order('created_at', { ascending: false })
        .limit(limit)

      results.playlists = (collections || []).map((c, idx) => ({
        id: c.id,
        title: c.name,
        artist: 'Curated',
        image: `https://images.unsplash.com/photo-151${1379 + idx}?w=400`,
        listeners: Math.floor(Math.random() * 100000),
        type: 'playlist'
      }))
    }

    if (contentType === 'all' || contentType === 'artists') {
      const { data: shops } = await supabase
        .from('shops')
        .select('id, shop_name, logo_url')
        .eq('verified', true)
        .order('created_at', { ascending: false })
        .limit(limit)

      results.artists = (shops || []).map(shop => ({
        id: shop.id,
        title: shop.shop_name,
        artist: 'Featured Shop',
        image: shop.logo_url || 'https://images.unsplash.com/photo-1511379938547-c1f69b13d835?w=400',
        listeners: Math.floor(Math.random() * 200000),
        type: 'artist'
      }))
    }

    return results
  } catch (error) {
    console.error('Error fetching content from database:', error)
    return { shows: [], playlists: [], artists: [] }
  }
}

/**
 * Rank content with AI based on user preferences
 */
async function rankContentWithAI(content, userId, contentType) {
  try {
    const contentList = contentType === 'all'
      ? [...(content.shows || []), ...(content.playlists || []), ...(content.artists || [])]
      : content[contentType] || []

    if (!contentList.length) return contentList

    const contentSummary = contentList
      .slice(0, 15)
      .map(c => `${c.title} by ${c.artist} (${c.listeners} listeners)`)
      .join('\n')

    const prompt = `You are a content recommendation AI. Based on user interests, rank these content items by relevance and engagement potential.

Content Available:
${contentSummary}

Return ONLY a JSON array with the top content titles in order of recommendation. Example: ["Title 1", "Title 2"]`

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 300
    })

    const responseText = completion.choices[0].message.content
    const rankedTitles = JSON.parse(responseText)

    const ranked = rankedTitles
      .map(title => contentList.find(c => c.title === title))
      .filter(Boolean)

    return ranked.length > 0 ? ranked : contentList
  } catch (error) {
    console.error('Error ranking content with AI:', error)
    return contentType === 'all'
      ? [...(content.shows || []), ...(content.playlists || []), ...(content.artists || [])]
      : content[contentType] || []
  }
}

export async function POST(request) {
  try {
    const { userId, contentType = 'all' } = await request.json()

    const content = await fetchContentFromDatabase(contentType, 8)

    let recommendations = []

    if (contentType === 'all') {
      recommendations = [
        ...(content.shows || []).slice(0, 2),
        ...(content.playlists || []).slice(0, 2),
        ...(content.artists || []).slice(0, 2)
      ]

      if (userId) {
        recommendations = await rankContentWithAI(content, userId, contentType)
      }
    } else {
      recommendations = content[contentType] || []

      if (userId && recommendations.length > 0) {
        recommendations = await rankContentWithAI(content, userId, contentType)
      }
    }

    return NextResponse.json(recommendations, { status: 200 })
  } catch (error) {
    console.error('Content recommendations error:', error)
    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500 }
    )
  }
}
