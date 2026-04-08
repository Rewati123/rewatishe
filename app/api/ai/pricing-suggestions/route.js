import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { category, competitorPrices } = await request.json()

    // Calculate pricing insights
    let priceRange = { min: 199, max: 999 }
    let recommendedPrice = 499
    let competitivenessScore = 75

    if (competitorPrices && competitorPrices.length > 0) {
      const prices = competitorPrices.filter(p => typeof p === 'number')
      if (prices.length > 0) {
        const minPrice = Math.min(...prices)
        const maxPrice = Math.max(...prices)
        const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length

        priceRange = { min: minPrice, max: maxPrice }
        recommendedPrice = Math.round(avgPrice * 0.95) // 5% below average
        competitivenessScore = 85
      }
    }

    // Adjust based on category
    const categoryMultipliers = {
      beauty: 1.2,
      fashion: 1.3,
      electronics: 2.0,
      home: 1.1,
      services: 1.0,
    }

    const multiplier = categoryMultipliers[category?.toLowerCase()] || 1.0
    recommendedPrice = Math.round(recommendedPrice * multiplier)

    return NextResponse.json(
      {
        recommendedPrice,
        priceRange,
        competitivenessScore,
        demandLevel: competitivenessScore > 80 ? 'high' : 'medium',
        suggestion: `Pricing at ₹${recommendedPrice} will position you competitively in the market`
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Pricing suggestions error:', error)
    return NextResponse.json(
      { error: 'Failed to generate pricing suggestions' },
      { status: 500 }
    )
  }
}
