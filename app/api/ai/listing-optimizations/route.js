import { NextResponse } from 'next/server'

const OPTIMIZATION_RULES = {
  title: [
    'Add specific product benefits to your title',
    'Include material or material type in title',
    'Mention size, color, or key features',
    'Add quantity or pack size if applicable',
    'Use power words like "Organic", "Handmade", "Premium"'
  ],
  description: [
    'Add detailed product specifications',
    'Include care instructions or usage tips',
    'Highlight unique selling points',
    'Add health or environmental benefits',
    'Include shipping and return information'
  ],
  pricing: [
    'Your price is competitive with similar items',
    'Consider offering bundle discounts',
    'Add free shipping for orders above ₹500',
    'Highlight any special pricing for bulk orders'
  ],
  general: [
    'Add high-quality product images',
    'Include lifestyle or usage photos',
    'Write clear product specifications',
    'Add relevant product certifications',
    'Optimize tags for better searchability'
  ]
}

export async function POST(request) {
  try {
    const { title, description, category, price } = await request.json()

    const suggestions = []

    // Title suggestions
    if (title && title.length < 30) {
      suggestions.push(OPTIMIZATION_RULES.title[0])
    }
    if (title && !title.includes('Handmade') && !title.includes('Organic')) {
      suggestions.push(OPTIMIZATION_RULES.title[4])
    }

    // Description suggestions
    if (!description || description.length < 50) {
      suggestions.push(OPTIMIZATION_RULES.description[0])
    }
    if (description && !description.toLowerCase().includes('care') && !description.toLowerCase().includes('instruction')) {
      suggestions.push(OPTIMIZATION_RULES.description[1])
    }

    // Pricing suggestions
    if (price && price > 500) {
      suggestions.push(OPTIMIZATION_RULES.pricing[1])
    }

    // General suggestions
    suggestions.push(...OPTIMIZATION_RULES.general.slice(0, 2))

    return NextResponse.json(
      [...new Set(suggestions)].slice(0, 5),
      { status: 200 }
    )
  } catch (error) {
    console.error('Listing optimizations error:', error)
    return NextResponse.json(
      { error: 'Failed to generate optimizations' },
      { status: 500 }
    )
  }
}
