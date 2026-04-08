import { NextResponse } from 'next/server'
import { AISupportService } from '@/lib/services/ai-support-service'

export async function POST(request) {
  try {
    const { userType } = await request.json()
    const faq = await AISupportService.generateFAQ(userType)
    return NextResponse.json({ success: true, faq })
  } catch (error) {
    const fallbackFAQ = [
      {
        question: "How do I track my order?",
        answer: "You can track your order by logging into your account and visiting the 'My Orders' section.",
        category: "orders"
      },
      {
        question: "What payment methods do you accept?",
        answer: "We accept all major credit cards, debit cards, and digital wallets.",
        category: "payments"
      },
      {
        question: "How do I return an item?",
        answer: "Visit your order history and click 'Return Item' next to the product you want to return.",
        category: "returns"
      }
    ]
    return NextResponse.json({ success: true, faq: fallbackFAQ })
  }
}