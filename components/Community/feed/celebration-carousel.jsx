"use client"

import { useMemo } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import useCelebrations from '@/hooks/useCelebrations'

function messageFor(type, name) {
  const first = (name || '').split(' ')[0] || ''
  switch (type) {
    case 'birthday': return `Happy Birthday, ${first}! 🎉 Wishing you a fantastic year ahead.`
    case 'promotion': return `Congrats on your promotion, ${first}! 🎉`
    case 'job_change': return `Congrats on the new role, ${first}! 🎉`
    case 'work_anniversary': return `Happy work anniversary, ${first}! 🎉`
    default: return `Congratulations, ${first}! 🎉`
  }
}

export default function CelebrationCarousel() {
  const { events, loading } = useCelebrations(14)
  const { toast } = useToast()

  const slideEvents = useMemo(() => (events || []).slice(0, 12), [events])
  if (loading || slideEvents.length === 0) return null

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
      <CardHeader className="py-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-gray-900">Celebrate your network</h4>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex overflow-x-auto gap-3 pb-2">
          {slideEvents.map((ev, idx) => (
            <div key={idx} className="flex-shrink-0 w-48">
              <div className="p-3 border rounded-lg h-full flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={ev.avatar || '/placeholder.svg'} alt={ev.name} />
                    <AvatarFallback>{(ev.name || 'U').charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{ev.name}</div>
                    <div className="text-xs text-gray-600 truncate">{labelFor(ev)}</div>
                  </div>
                </div>
                <Button size="sm" className="w-full" onClick={async ()=>{
                  const text = ev.messageTemplate || messageFor(ev.type, ev.name)
                  try {
                    await navigator.clipboard.writeText(text)
                    toast({ title: 'Message copied', description: `Paste to wish ${ev.name.split(' ')[0]}` })
                  } catch {
                    toast({ title: 'Copy failed', description: text })
                  }
                }}>Send wish</Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function labelFor(ev){
  if (ev.type === 'birthday') return 'Birthday'
  if (ev.type === 'promotion') return ev.title || 'Promotion'
  if (ev.type === 'job_change') return ev.title || 'New role'
  if (ev.type === 'work_anniversary') return ev.title || 'Work anniversary'
  return 'Milestone'
}
