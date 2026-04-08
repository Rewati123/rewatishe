import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request) {
  try {
    const { 
      action,
      ticketId,
      agentId,
      userId,
      sessionId,
      rating,
      feedback,
      category,
      priority
    } = await request.json()

    switch (action) {
      case 'start_session':
        return await startChatSession(ticketId, userId, category, priority)
      
      case 'assign_agent':
        return await assignAgentToSession(ticketId, agentId)
      
      case 'end_session':
        return await endChatSession(sessionId, rating, feedback)
      
      case 'update_agent_status':
        return await updateAgentStatus(agentId, request)
      
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action'
        }, { status: 400 })
    }

  } catch (error) {
    console.error('Live chat API error:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Internal server error'
    }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const agentId = searchParams.get('agentId')
    const userId = searchParams.get('userId')
    const category = searchParams.get('category')

    switch (action) {
      case 'available_agents':
        return await getAvailableAgents(category)
      
      case 'agent_sessions':
        return await getAgentActiveSessions(agentId)
      
      case 'user_sessions':
        return await getUserSessions(userId)
      
      case 'session_metrics':
        return await getSessionMetrics()
      
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action'
        }, { status: 400 })
    }

  } catch (error) {
    console.error('Live chat API error:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Internal server error'
    }, { status: 500 })
  }
}

/**
 * Start a new chat session
 */
async function startChatSession(ticketId, userId, category = null, priority = 'medium') {
  try {
    // Auto-assign an agent using the database function
    const { data: assignedAgentId, error: assignError } = await supabase
      .rpc('auto_assign_chat_agent', {
        ticket_id: ticketId,
        category: category,
        priority: priority
      })

    if (assignError) {
      console.error('Error auto-assigning agent:', assignError)
    }

    // Get the created/updated session
    const { data: session, error: sessionError } = await supabase
      .from('chat_sessions')
      .select(`
        *,
        ticket:support_tickets(*),
        agent:profiles!chat_sessions_agent_id_fkey(
          id,
          full_name,
          avatar_url
        )
      `)
      .eq('ticket_id', ticketId)
      .single()

    if (sessionError) {
      throw sessionError
    }

    // Notify the assigned agent via realtime
    if (assignedAgentId) {
      await notifyAgentOfNewChat(assignedAgentId, session)
    }

    return NextResponse.json({
      success: true,
      session,
      assignedAgent: assignedAgentId,
      message: assignedAgentId 
        ? 'Agent assigned and notified. Chat session started.'
        : 'Chat session created. Waiting for available agent.'
    })

  } catch (error) {
    console.error('Error starting chat session:', error)
    throw error
  }
}

/**
 * Manually assign an agent to a session
 */
async function assignAgentToSession(ticketId, agentId) {
  try {
    // Update the support ticket
    const { error: ticketError } = await supabase
      .from('support_tickets')
      .update({
        assigned_to: agentId,
        status: 'in_progress',
        updated_at: new Date().toISOString()
      })
      .eq('id', ticketId)

    if (ticketError) throw ticketError

    // Update or create chat session
    const { data: session, error: sessionError } = await supabase
      .from('chat_sessions')
      .upsert({
        ticket_id: ticketId,
        agent_id: agentId,
        session_status: 'active',
        started_at: new Date().toISOString()
      }, {
        onConflict: 'ticket_id'
      })
      .select(`
        *,
        agent:profiles!chat_sessions_agent_id_fkey(
          id,
          full_name,
          avatar_url
        )
      `)
      .single()

    if (sessionError) throw sessionError

    // Update agent availability
    await supabase
      .from('agent_availability')
      .upsert({
        agent_id: agentId,
        current_chat_count: 1, // This should be incremented properly
        last_activity: new Date().toISOString()
      }, {
        onConflict: 'agent_id'
      })

    // Notify agent
    await notifyAgentOfNewChat(agentId, session)

    return NextResponse.json({
      success: true,
      session,
      message: 'Agent assigned successfully'
    })

  } catch (error) {
    console.error('Error assigning agent:', error)
    throw error
  }
}

/**
 * End a chat session
 */
async function endChatSession(sessionId, rating = null, feedback = null) {
  try {
    // Use the database function to end the session
    const { data: success, error } = await supabase
      .rpc('end_chat_session', {
        session_id: sessionId,
        rating: rating,
        feedback: feedback
      })

    if (error) throw error

    if (!success) {
      return NextResponse.json({
        success: false,
        error: 'Session not found or already ended'
      }, { status: 404 })
    }

    // Get the updated session for response
    const { data: session } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('id', sessionId)
      .single()

    // Notify participants that chat ended
    await notifyChatEnded(session)

    return NextResponse.json({
      success: true,
      session,
      message: 'Chat session ended successfully'
    })

  } catch (error) {
    console.error('Error ending chat session:', error)
    throw error
  }
}

/**
 * Update agent availability status
 */
async function updateAgentStatus(agentId, request) {
  try {
    const { status, maxConcurrentChats, specializations } = await request.json()

    const updates = {
      agent_id: agentId,
      last_activity: new Date().toISOString()
    }

    if (status) updates.status = status
    if (maxConcurrentChats) updates.max_concurrent_chats = maxConcurrentChats
    if (specializations) updates.specializations = specializations

    const { data: availability, error } = await supabase
      .from('agent_availability')
      .upsert(updates, {
        onConflict: 'agent_id'
      })
      .select('*')
      .single()

    if (error) throw error

    return NextResponse.json({
      success: true,
      availability,
      message: 'Agent status updated successfully'
    })

  } catch (error) {
    console.error('Error updating agent status:', error)
    throw error
  }
}

/**
 * Get available agents
 */
async function getAvailableAgents(category = null) {
  try {
    const { data: agents, error } = await supabase
      .rpc('get_available_agents', {
        category: category,
        max_results: 20
      })

    if (error) throw error

    return NextResponse.json({
      success: true,
      agents: agents || []
    })

  } catch (error) {
    console.error('Error getting available agents:', error)
    throw error
  }
}

/**
 * Get agent's active sessions
 */
async function getAgentActiveSessions(agentId) {
  try {
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select(`
        *,
        ticket:support_tickets(
          id,
          subject,
          category,
          priority,
          created_at
        ),
        customer:profiles!chat_sessions_customer_id_fkey(
          id,
          full_name,
          username,
          avatar_url
        )
      `)
      .eq('agent_id', agentId)
      .eq('session_status', 'active')
      .order('started_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({
      success: true,
      sessions: sessions || []
    })

  } catch (error) {
    console.error('Error getting agent sessions:', error)
    throw error
  }
}

/**
 * Get user's chat sessions
 */
async function getUserSessions(userId) {
  try {
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select(`
        *,
        ticket:support_tickets(*),
        agent:profiles!chat_sessions_agent_id_fkey(
          id,
          full_name,
          avatar_url
        )
      `)
      .eq('customer_id', userId)
      .order('started_at', { ascending: false })
      .limit(10)

    if (error) throw error

    return NextResponse.json({
      success: true,
      sessions: sessions || []
    })

  } catch (error) {
    console.error('Error getting user sessions:', error)
    throw error
  }
}

/**
 * Get session metrics for admin dashboard
 */
async function getSessionMetrics() {
  try {
    const { data: metrics, error } = await supabase
      .from('chat_sessions')
      .select(`
        session_status,
        duration_seconds,
        customer_rating,
        created_at
      `)
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()) // Last 30 days

    if (error) throw error

    // Calculate metrics
    const totalSessions = metrics.length
    const activeSessions = metrics.filter(s => s.session_status === 'active').length
    const completedSessions = metrics.filter(s => s.session_status === 'ended').length
    const averageDuration = completedSessions > 0 
      ? Math.round(metrics
          .filter(s => s.duration_seconds)
          .reduce((sum, s) => sum + s.duration_seconds, 0) / completedSessions)
      : 0
    const averageRating = metrics
      .filter(s => s.customer_rating)
      .reduce((sum, s, _, arr) => sum + s.customer_rating / arr.length, 0)

    return NextResponse.json({
      success: true,
      metrics: {
        totalSessions,
        activeSessions,
        completedSessions,
        averageDurationSeconds: averageDuration,
        averageRating: Math.round(averageRating * 10) / 10
      }
    })

  } catch (error) {
    console.error('Error getting session metrics:', error)
    throw error
  }
}

/**
 * Notify agent of new chat assignment
 */
async function notifyAgentOfNewChat(agentId, session) {
  try {
    const channel = supabase.channel('agent_notifications')
    
    await channel.send({
      type: 'broadcast',
      event: 'new_chat_assigned',
      payload: {
        agentId,
        session,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Error notifying agent:', error)
  }
}

/**
 * Notify participants that chat ended
 */
async function notifyChatEnded(session) {
  try {
    const channel = supabase.channel(`live_chat_${session.ticket_id}`)
    
    await channel.send({
      type: 'broadcast',
      event: 'chat_ended',
      payload: {
        sessionId: session.id,
        endedAt: session.ended_at,
        duration: session.duration_seconds,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Error notifying chat ended:', error)
  }
}
