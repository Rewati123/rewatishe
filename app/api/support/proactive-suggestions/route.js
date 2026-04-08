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

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({
        success: true,
        suggestions: [],
        recentOrders: 0,
        openIssues: 0
      }, { status: 200 })
    }

    const { data: orders } = await supabase
      .from('orders')
      .select('id, order_status, created_at, order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)

    const { data: issues } = await supabase
      .from('order_issues')
      .select('id, issue_type, status')
      .eq('reported_by', userId)
      .limit(5)

    const orderSummary = orders?.map(o => ({
      status: o.order_status,
      age: Math.floor((Date.now() - new Date(o.created_at)) / (1000 * 60 * 60 * 24)) + ' days ago',
      itemCount: o.order_items?.length || 0
    })) || []

    let suggestions = 'Here are some helpful resources for you. Check your order history or contact support for assistance.'

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        success: true,
        suggestions,
        recentOrders: orders?.length || 0,
        openIssues: issues?.length || 0
      }, { status: 200 })
    }

    const prompt = `Based on this customer order history: ${JSON.stringify(orderSummary)} and issues: ${issues?.length || 0} open issues, what proactive support should we offer? Suggest 3 helpful topics or resources.`

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300
    })

    suggestions = completion.choices[0]?.message?.content || suggestions

    return NextResponse.json({
      success: true,
      suggestions,
      recentOrders: orders?.length || 0,
      openIssues: issues?.length || 0
    }, { status: 200 })
  } catch (error) {
    console.error('Proactive suggestions error:', error)
    return NextResponse.json(
      {
        success: false,
        suggestions: 'We recommend checking your order history or contacting our support team.',
        error: error.message,
        recentOrders: 0,
        openIssues: 0
      },
      { status: 200 }
    )
  }
}
