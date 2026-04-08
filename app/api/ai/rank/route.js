import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import { supabase } from '@/lib/supabase'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request) {
  try {
    const { userLocation, userPreferences, limit = 20 } = await request.json()

    // Fetch products with shop location data
    const { data: products, error } = await supabase
      .from('listings')
      .select(`
        id, title, description, price, category, tags, listing_type,
        shops (
          id, shop_name, shop_address_id,
          addresses (
            country, state, city, postal_code
          )
        )
      `)
      .eq('is_active', true)
      .eq('listing_status', 'active')
      .limit(100)

    if (error) throw error

    // Get user order history for personalization
    const { data: orderHistory } = await supabase
      .from('orders')
      .select('id, order_number, created_at')
      .eq('user_id', userPreferences?.userId)
      .limit(50)

    // Prepare data for AI ranking
    const rankingData = {
      userLocation: userLocation || { country: 'IN', state: '', city: '' },
      userOrderHistory: orderHistory || [],
      userPreferences: userPreferences || {},
      products: products.map(p => ({
        id: p.id,
        title: p.title,
        price: p.price,
        category: p.category,
        tags: p.tags,
        listing_type: p.listing_type,
        shopLocation: p.shops?.addresses || {},
        avgRating: p.shops?.average_rating || 0, // Use real rating from database
        reviewCount: p.shops?.total_reviews || 0
      }))
    }

    // Use OpenAI to rank products
    const rankedProducts = await rankProductsWithAI(rankingData)
    
    // Fetch full product details for top ranked items
    const topProductIds = rankedProducts.slice(0, limit).map(p => p.id)
    const { data: fullProducts } = await supabase
      .from('listings')
      .select(`
        id, shop_id, title, description, listing_type, price, quantity,
        is_featured, category, tags, created_at,
        shops (
          id, shop_name, shop_description
        ),
        listing_images (
          image_url, alt_text, is_primary
        )
      `)
      .in('id', topProductIds)

    // Sort by AI ranking order
    const sortedProducts = topProductIds.map(id => 
      fullProducts.find(p => p.id === id)
    ).filter(Boolean)

    return NextResponse.json({
      success: true,
      data: sortedProducts,
      ranking_applied: true
    })

  } catch (error) {
    console.error('AI Ranking Error:', error)
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}

async function rankProductsWithAI(data) {
  if (!process.env.OPENAI_API_KEY) {
    return data.products.sort((a, b) => {
      const scoreA = calculateSimpleScore(a, data.userLocation, data.userOrderHistory)
      const scoreB = calculateSimpleScore(b, data.userLocation, data.userOrderHistory)
      return scoreB - scoreA
    })
  }
  const prompt = `
You are an AI product ranking system for an e-commerce platform. Rank products based on:

1. Geographic proximity (closer locations get higher scores)
2. Product ratings and reviews (higher ratings preferred)
3. User order history and preferences
4. Product popularity and relevance

User Location: ${JSON.stringify(data.userLocation)}
User Order History: ${JSON.stringify(data.userOrderHistory.slice(0, 10))}

Products to rank: ${JSON.stringify(data.products.slice(0, 50))}

Return ONLY a JSON array of product IDs in ranked order (best first):
["product-id-1", "product-id-2", ...]

Consider:
- Same city/state products get 40% boost
- Same country products get 20% boost  
- Products with 4+ rating get 30% boost
- Categories from user history get 25% boost
- Recent orders influence preferences
`

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 1000
  })

  try {
    const rankedIds = JSON.parse(response.choices[0].message.content)
    return rankedIds.map(id => ({ id }))
  } catch {
    // Fallback to simple distance-based ranking
    return data.products.sort((a, b) => {
      const scoreA = calculateSimpleScore(a, data.userLocation, data.userOrderHistory)
      const scoreB = calculateSimpleScore(b, data.userLocation, data.userOrderHistory)
      return scoreB - scoreA
    })
  }
}

function calculateAvgRating(reviews) {
  if (!reviews?.length) return 0
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0)
  return sum / reviews.length
}

function calculateSimpleScore(product, userLocation, orderHistory) {
  let score = 0
  
  // Location proximity
  if (product.shopLocation.city === userLocation.city) score += 40
  else if (product.shopLocation.state === userLocation.state) score += 20
  else if (product.shopLocation.country === userLocation.country) score += 10
  
  // Rating boost
  if (product.avgRating >= 4) score += 30
  else if (product.avgRating >= 3) score += 15
  
  // Category preference from history
  const userCategories = orderHistory.map(o => o.category)
  if (userCategories.includes(product.category)) score += 25
  
  // Review count (social proof)
  score += Math.min(product.reviewCount * 2, 20)
  
  return score
}
