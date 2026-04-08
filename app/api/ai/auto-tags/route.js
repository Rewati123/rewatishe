import { NextResponse } from 'next/server'

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'should', 'could', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those',
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which', 'who', 'why', 'how', 'all', 'each',
  'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'same',
  'so', 'than', 'too', 'very', 'as', 'also', 'just', 'now', 'such', 'your', 'his', 'her', 'its'
])

function extractTags(text, type = 'listing') {
  if (!text || text.length < 5) return []

  // Convert to lowercase and split into words
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove special characters
    .split(/\s+/)
    .filter(word => word.length > 3 && !STOP_WORDS.has(word))

  // Count word frequencies
  const wordFreq = {}
  words.forEach(word => {
    wordFreq[word] = (wordFreq[word] || 0) + 1
  })

  // Sort by frequency and get top 5
  const topWords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word)

  // Add category-specific tags
  const categoryTags = {
    listing: ['handmade', 'organic', 'natural', 'eco-friendly', 'sustainable'],
    post: ['inspiration', 'story', 'tips', 'guide', 'interview'],
    product: ['bestseller', 'limited', 'exclusive', 'new', 'popular']
  }

  const relevantCategoryTags = (categoryTags[type] || [])
    .filter(tag => text.toLowerCase().includes(tag.split('-')[0]))
    .slice(0, 2)

  // Combine extracted and category tags
  const tags = [...new Set([...topWords, ...relevantCategoryTags])]
    .slice(0, 5)

  return tags.length > 0 ? tags : ['product', 'quality', 'recommended']
}

export async function POST(request) {
  try {
    const { content, type = 'listing' } = await request.json()

    if (!content || content.length < 5) {
      return NextResponse.json([], { status: 400 })
    }

    const tags = extractTags(content, type)

    return NextResponse.json(tags, { status: 200 })
  } catch (error) {
    console.error('Auto tags error:', error)
    return NextResponse.json(
      { error: 'Failed to generate tags' },
      { status: 500 }
    )
  }
}
