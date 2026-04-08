import { NextResponse } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase-server'

export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient()
    const { user } = await getServerUser()

    const {
      interactionId,
      subject,
      description,
      category,
      priority = 'medium',
      userType = 'customer',
      userId: bodyUserId,
      context = {}
    } = await request.json()

    const userId = bodyUserId || user?.id

    if (!userId || !subject || !description) {
      return Response.json({ success: false, error: 'Missing required fields: userId, subject, description' }, { status: 400 })
    }

    const { data: ticket, error: ticketError } = await supabase
      .from('support_tickets')
      .insert({
        user_id: userId,
        interaction_id: interactionId,
        subject: subject.substring(0, 200),
        description,
        category: category || 'general',
        priority,
        status: 'open',
        created_at: new Date().toISOString()
      })
      .select('*')
      .single()

    if (ticketError) throw ticketError

    if (interactionId) {
      await supabase
        .from('support_interactions')
        .update({ status: 'escalated', updated_at: new Date().toISOString() })
        .eq('id', interactionId)
    }

    const assignedAgent = await autoAssignTicket(supabase, ticket, userType)
    await notifySupportTeam(supabase, { ...ticket, assigned_to: assignedAgent?.id }, userType, context)

    const sla = computeSla(priority)

    return Response.json({ success: true, ticket: { ...ticket, assigned_to: assignedAgent?.id, sla }, message: 'Support ticket created successfully. A human agent will contact you shortly.' })

  } catch (error) {
    return Response.json({ success: false, error: error.message || 'Failed to create support ticket' }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const supabase = await createServerSupabaseClient()
    const { user } = await getServerUser()

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const status = searchParams.get('status')
    const role = searchParams.get('role')
    const limit = parseInt(searchParams.get('limit')) || 10
    const offset = parseInt(searchParams.get('offset')) || 0

    if (action === 'stats') {
      return await getTicketStats(supabase)
    }

    if (!user?.id && role !== 'admin') {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    let query = supabase
      .from('support_tickets')
      .select(`
        *,
        interaction:support_interactions(query, ai_response, category),
        assigned_agent:profiles!support_tickets_assigned_to_fkey(full_name, avatar_url)
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (role === 'admin') {
      if (status) query = query.eq('status', status)
    } else if (role === 'vendor') {
      query = query.eq('assigned_to', user.id)
      if (status) query = query.eq('status', status)
    } else {
      query = query.eq('user_id', user.id)
      if (status) query = query.eq('status', status)
    }

    const { data: tickets, error } = await query
    if (error) throw error

    return Response.json({ success: true, tickets: tickets || [], pagination: { limit, offset, hasMore: (tickets?.length || 0) === limit } })

  } catch (error) {
    return Response.json({ success: false, error: error.message || 'Failed to fetch support tickets' }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const supabase = await createServerSupabaseClient()
    const { ticketId, status, resolution, assignedTo, priority } = await request.json()

    if (!ticketId) {
      return Response.json({ success: false, error: 'ticketId is required' }, { status: 400 })
    }

    const updates = { updated_at: new Date().toISOString() }
    if (status) updates.status = status
    if (resolution) updates.resolution = resolution
    if (assignedTo) updates.assigned_to = assignedTo
    if (priority) updates.priority = priority
    if (status === 'resolved' || status === 'closed') updates.resolved_at = new Date().toISOString()

    const { data: ticket, error } = await supabase
      .from('support_tickets')
      .update(updates)
      .eq('id', ticketId)
      .select('*')
      .single()

    if (error) throw error

    await notifyUserOfUpdate(supabase, ticket)
    return Response.json({ success: true, ticket, message: 'Support ticket updated successfully' })

  } catch (error) {
    return Response.json({ success: false, error: error.message || 'Failed to update support ticket' }, { status: 500 })
  }
}

/**
 * Notify support team of new ticket via Supabase realtime
 */
async function notifySupportTeam(supabase, ticket, userType, context) {
  try {
    const channel = supabase.channel('support_notifications')
    await channel.send({ type: 'broadcast', event: 'new_ticket', payload: { ticket, userType, context, timestamp: new Date().toISOString() } })
  } catch {}
}

/**
 * SLA helper
 */
function computeSla(priority) {
  const hours = priority === 'high' ? 8 : priority === 'low' ? 72 : 24
  const due_at = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
  return { target_hours: hours, due_at }
}

/**
 * Auto-assign ticket based on category and agent availability
 */
async function autoAssignTicket(supabase, ticket, userType) {
  try {
    const { data: rules } = await supabase
      .from('chat_routing_rules')
      .select('id, priority, conditions, agent_criteria, is_active')
      .eq('is_active', true)
      .order('priority', { ascending: true })

    let agent = null
    if (rules && rules.length) {
      const match = rules.find(r => {
        const c = r.conditions || {}
        const byType = !c.user_type || c.user_type === userType
        const byCat = !c.category || c.category === (ticket.category || 'general')
        return byType && byCat
      })
      if (match) {
        const { data: agents } = await supabase
          .from('profiles')
          .select('id, full_name')
          .eq('role', 'A')
          .eq('is_active', true)
          .limit(10)
        if (agents && agents.length) agent = agents[0]
      }
    }

    if (!agent) {
      const { data: fallback } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'A')
        .eq('is_active', true)
        .limit(10)
      if (fallback && fallback.length) agent = fallback[Math.floor(Math.random() * fallback.length)]
    }

    if (agent) {
      await supabase.from('support_tickets').update({ assigned_to: agent.id, status: 'in_progress' }).eq('id', ticket.id)
    }
    return agent
  } catch {
    return null
  }
}

/**
 * Get ticket statistics for admin dashboard
 */
async function getTicketStats(supabase) {
  try {
    const { data: tickets, error } = await supabase
      .from('support_tickets')
      .select('status, priority, created_at')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())

    if (error) throw error

    const stats = {
      totalTickets: tickets.length,
      openTickets: tickets.filter(t => t.status === 'open').length,
      inProgressTickets: tickets.filter(t => t.status === 'in_progress').length,
      resolvedTickets: tickets.filter(t => t.status === 'resolved').length,
      closedTickets: tickets.filter(t => t.status === 'closed').length,
      highPriorityTickets: tickets.filter(t => t.priority === 'high').length,
      ticketsByStatus: {
        open: tickets.filter(t => t.status === 'open').length,
        in_progress: tickets.filter(t => t.status === 'in_progress').length,
        resolved: tickets.filter(t => t.status === 'resolved').length,
        closed: tickets.filter(t => t.status === 'closed').length
      }
    }

    return Response.json({ success: true, stats })
  } catch (error) {
    return Response.json({ success: false, error: error.message || 'Failed to get ticket stats' }, { status: 500 })
  }
}

/**
 * Notify user of ticket updates via realtime
 */
async function notifyUserOfUpdate(supabase, ticket) {
  try {
    const channel = supabase.channel(`user_${ticket.user_id}`)
    await channel.send({ type: 'broadcast', event: 'ticket_updated', payload: { ticketId: ticket.id, status: ticket.status, resolution: ticket.resolution, timestamp: new Date().toISOString() } })
  } catch {}
}
