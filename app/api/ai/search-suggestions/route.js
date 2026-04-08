import { NextResponse } from 'next/server'

const SAMPLE_SUGGESTIONS = {
  products: [
    { text: 'Organic handmade soap', category: 'Beauty', trending: true },
    { text: 'Organic soap bar set', category: 'Beauty', trending: false },
    { text: 'Organic soap for sensitive skin', category: 'Beauty', trending: true },
    { text: 'Organic soap bulk', category: 'Beauty', trending: false },
    { text: 'Organic soap making supplies', category: 'Supplies', trending: false },
  ],
  services: [
    { text: 'Organic skincare consultation', category: 'Services', trending: true },
    { text: 'Organic product training', category: 'Services', trending: false },
  ],
  shops: [
    { text: 'Organic Beauty Hub', category: 'Shops', trending: true },
    { text: 'Organic Living Store', category: 'Shops', trending: false },
  ],
  people: [
    { text: 'Organic product experts', category: 'People', trending: false },
  ]
}

export async function POST(request) {
  try {
    const { query, context = 'all' } = await request.json()

    if (!query || query.length < 2) {
      return NextResponse.json([], { status: 400 })
    }

    // Simulate AI suggestion generation
    let suggestions = []
    
    if (context === 'all') {
      Object.values(SAMPLE_SUGGESTIONS).forEach(items => {
        suggestions.push(...items)
      })
    } else if (SAMPLE_SUGGESTIONS[context]) {
      suggestions = SAMPLE_SUGGESTIONS[context]
    }

    // Filter by query
    const filteredSuggestions = suggestions.filter(s =>
      s.text.toLowerCase().includes(query.toLowerCase())
    )

    // Return top 5 results
    return NextResponse.json(
      filteredSuggestions.slice(0, 5),
      { status: 200 }
    )
  } catch (error) {
    console.error('Search suggestions error:', error)
    return NextResponse.json(
      { error: 'Failed to generate suggestions' },
      { status: 500 }
    )
  }
}
