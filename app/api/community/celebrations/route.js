import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

function daysUntilNextMonthDay(month, day) {
  const now = new Date()
  const currentYear = now.getFullYear()
  let next = new Date(currentYear, month - 1, day)
  if (Number.isNaN(next.getTime())) return Infinity
  if (next < now) next = new Date(currentYear + 1, month - 1, day)
  const diffMs = next.getTime() - now.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

function withinDays(dateStr, windowDays = 7) {
  if (!dateStr) return false
  const d = new Date(dateStr)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
  return diff >= 0 && diff <= windowDays
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}))
    const { userId, windowDays = 7 } = body || {}
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Missing userId' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()

    // 1) Connections (accepted)
    const { data: conns, error: connErr } = await supabase
      .from('connections')
      .select('id, sender_id, receiver_id, status')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .eq('status', 'accepted')

    if (connErr) {
      console.error('celebrations connections error', connErr)
      return NextResponse.json({ success: true, events: [] })
    }

    const otherIds = Array.from(new Set((conns || []).map(c => c.sender_id === userId ? c.receiver_id : c.sender_id)))
    if (otherIds.length === 0) return NextResponse.json({ success: true, events: [] })

    // 2) Profiles (birthdays)
    const { data: profiles, error: profErr } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, headline, date_of_birth')
      .in('id', otherIds)

    if (profErr) {
      console.error('celebrations profiles error', profErr)
      return NextResponse.json({ success: true, events: [] })
    }

    // 3) Experiences (anniversaries, promotions/job changes)
    const { data: exps, error: expErr } = await supabase
      .from('experiences')
      .select('user_id, job_title, company_name, start_date, end_date, is_current, created_at, updated_at')
      .in('user_id', otherIds)

    if (expErr) {
      console.error('celebrations experiences error', expErr)
    }

    const byUserExp = new Map()
    ;(exps || []).forEach(e => {
      const list = byUserExp.get(e.user_id) || []
      list.push(e)
      byUserExp.set(e.user_id, list)
    })

    const events = []

    // Birthdays within windowDays
    for (const p of profiles || []) {
      if (p.date_of_birth) {
        const dob = new Date(p.date_of_birth)
        const m = dob.getMonth() + 1
        const d = dob.getDate()
        const days = daysUntilNextMonthDay(m, d)
        if (days !== Infinity && days <= windowDays) {
          events.push({
            type: 'birthday',
            user_id: p.id,
            name: p.full_name,
            avatar: p.avatar_url,
            days,
            title: 'Birthday',
            messageTemplate: `Happy Birthday, ${p.full_name?.split(' ')[0] || 'there'}! 🎉 Wishing you a wonderful year ahead.`
          })
        }
      }
    }

    // Work anniversaries and promotions/job changes
    const now = new Date()
    for (const p of profiles || []) {
      const list = (byUserExp.get(p.id) || []).filter(e => e.is_current)

      // Anniversary: upcoming start_date anniversary within windowDays
      for (const e of list) {
        if (e.start_date) {
          const sd = new Date(e.start_date)
          const days = daysUntilNextMonthDay(sd.getMonth() + 1, sd.getDate())
          if (days !== Infinity && days <= windowDays) {
            const years = Math.max(1, now.getFullYear() - sd.getFullYear() - (now < new Date(now.getFullYear(), sd.getMonth(), sd.getDate()) ? 1 : 0))
            events.push({
              type: 'work_anniversary',
              user_id: p.id,
              name: p.full_name,
              avatar: p.avatar_url,
              days,
              title: `${years} year${years>1?'s':''} at ${e.company_name}`,
              subtitle: e.job_title,
              messageTemplate: `Congratulations on your work anniversary, ${p.full_name?.split(' ')[0] || ''}! 🎉 ${years} year${years>1?'s':''} at ${e.company_name}—well done!`
            })
          }
        }
      }

      // Role changes: created/updated recently
      for (const e of list) {
        const recentCreate = withinDays(e.created_at, 30)
        const recentUpdate = withinDays(e.updated_at, 30)
        if (recentCreate) {
          events.push({
            type: 'job_change',
            user_id: p.id,
            name: p.full_name,
            avatar: p.avatar_url,
            days: 0,
            title: `New role at ${e.company_name}`,
            subtitle: e.job_title,
            messageTemplate: `Congrats on your new role at ${e.company_name}, ${p.full_name?.split(' ')[0] || ''}! 🎉 Wishing you great success.`
          })
        } else if (recentUpdate) {
          events.push({
            type: 'promotion',
            user_id: p.id,
            name: p.full_name,
            avatar: p.avatar_url,
            days: 0,
            title: `Promotion: ${e.job_title}`,
            subtitle: e.company_name,
            messageTemplate: `Big congrats on your promotion, ${p.full_name?.split(' ')[0] || ''}! 🎉 Keep shining at ${e.company_name}.`
          })
        }
      }
    }

    // Sort: soonest first, then birthdays/promotions first
    const priority = { promotion: 1, job_change: 2, birthday: 3, work_anniversary: 4 }
    events.sort((a,b)=>{
      const pa = priority[a.type] || 9
      const pb = priority[b.type] || 9
      if (pa !== pb) return pa - pb
      return (a.days||0) - (b.days||0)
    })

    return NextResponse.json({ success: true, events })
  } catch (e) {
    console.error('celebrations api error', e)
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 })
  }
}
