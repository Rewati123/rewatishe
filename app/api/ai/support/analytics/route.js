import { NextResponse } from 'next/server'

import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient()
    const { userType } = await request.json()

    const since30 = new Date(Date.now() - 30*24*60*60*1000).toISOString()
    const since1 = new Date(Date.now() - 24*60*60*1000).toISOString()

    const [aiAgg, recentResolved, ticketsAll, revenueAgg] = await Promise.all([
      supabase.from('ai_analytics').select('date, total_interactions, successful_resolutions, user_satisfaction_score').gte('date', since30).order('date'),
      supabase.from('support_tickets').select('created_at, status').gte('created_at', since1).eq('status', 'resolved'),
      supabase.from('support_tickets').select('id, subject, description, status, created_at').order('created_at', { ascending: false }).limit(10),
      supabase.from('sales_analytics').select('ordered_at, total_revenue').gte('ordered_at', since30).order('ordered_at')
    ])

    const totalTickets = ticketsAll.data?.length || 0
    const resolvedToday = recentResolved.data?.length || 0

    let avgMins = 0

    const satisfactionRate = Math.round((aiAgg.data || []).reduce((a, r) => a + (Number(r.user_satisfaction_score)||0), 0) / Math.max((aiAgg.data||[]).length, 1))

    const stats = {
      totalTickets,
      resolvedToday,
      avgResponseTime: `${avgMins}m`,
      satisfactionRate
    }

    const recentTickets = (ticketsAll.data || []).map(t => ({
      id: t.id,
      subject: t.subject,
      preview: (t.description || '').slice(0,120),
      status: t.status,
      timestamp: t.created_at
    }))

    const trends = {
      ai: (aiAgg.data || []).map(r => ({ date: r.date, interactions: r.total_interactions, resolutions: r.successful_resolutions })),
      revenue: (revenueAgg.data || []).map(r => ({ date: r.ordered_at, revenue: r.total_revenue }))
    }

    return Response.json({ success: true, stats, recentTickets, trends })
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 })
  }
}
