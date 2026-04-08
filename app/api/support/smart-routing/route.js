import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

const DEPARTMENTS = {
  orders: { name: 'Orders & Tracking', avgWaitTime: '2 min', available: true },
  returns: { name: 'Returns & Refunds', avgWaitTime: '3 min', available: true },
  payments: { name: 'Payments', avgWaitTime: '1 min', available: true },
  products: { name: 'Product Info', avgWaitTime: '1 min', available: true },
  account: { name: 'Account Issues', avgWaitTime: '2 min', available: true },
  shipping: { name: 'Shipping', avgWaitTime: '2 min', available: true }
}

export async function POST(request) {
  try {
    const { message, department } = await request.json()

    if (!message) {
      return NextResponse.json({
        success: false,
        error: 'Message is required'
      }, { status: 400 })
    }

    if (department && DEPARTMENTS[department]) {
      return NextResponse.json({
        success: true,
        routed: true,
        department: DEPARTMENTS[department],
        departmentId: department,
        confidence: 1.0
      }, { status: 200 })
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        success: true,
        routed: true,
        department: DEPARTMENTS.account,
        departmentId: 'account',
        confidence: 0.5
      }, { status: 200 })
    }

    const routingPrompt = `Analyze this customer message and suggest the best support department: "${message}"

Available departments: orders, returns, payments, products, account, shipping

Return ONLY the department ID (e.g., "orders")`

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: routingPrompt }],
      max_tokens: 10,
      temperature: 0.3
    })

    const suggestedDept = completion.choices[0]?.message?.content?.toLowerCase().trim()
    const deptId = Object.keys(DEPARTMENTS).find(d => suggestedDept?.includes(d)) || 'account'

    return NextResponse.json({
      success: true,
      routed: true,
      department: DEPARTMENTS[deptId],
      departmentId: deptId,
      confidence: 0.85
    }, { status: 200 })
  } catch (error) {
    console.error('Smart routing error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Routing failed',
        department: DEPARTMENTS.account,
        departmentId: 'account',
        routed: true
      },
      { status: 200 }
    )
  }
}
