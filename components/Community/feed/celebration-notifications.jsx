"use client"

import useCelebrations from '@/hooks/useCelebrations'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'

export default function CelebrationNotifications() {
  const { events, loading } = useCelebrations(7)
  const { toast } = useToast()

  const items = (events || []).slice(0, 5)
  if (loading || items.length === 0) return null

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
      <CardHeader className="py-3">
        <h4 className="text-sm font-semibold text-gray-900">Notifications</h4>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((ev, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={ev.avatar || '/placeholder.svg'} alt={ev.name} />
              <AvatarFallback>{(ev.name || 'U').charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-800 truncate">{textFor(ev)}</div>
              {typeof ev.days === 'number' && ev.days > 0 && (
                <div className="text-xs text-gray-500">in {ev.days} day{ev.days>1?'s':''}</div>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={async ()=>{
              const msg = ev.messageTemplate || defaultMsg(ev)
              try {
                await navigator.clipboard.writeText(msg)
                toast({ title: 'Message copied', description: `Paste to wish ${ev.name.split(' ')[0]}` })
              } catch {
                toast({ title: 'Copy failed', description: msg })
              }
            }}>Say it</Button>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function textFor(ev){
  if (ev.type === 'birthday') return `Wish ${ev.name} a happy birthday`
  if (ev.type === 'promotion') return `Congratulate ${ev.name} on a promotion`
  if (ev.type === 'job_change') return `Congratulate ${ev.name} on the new role`
  if (ev.type === 'work_anniversary') return `Celebrate ${ev.name}'s work anniversary`
  return `${ev.name} has a milestone`
}

function defaultMsg(ev){
  const first = (ev.name||'').split(' ')[0] || ''
  if (ev.type === 'birthday') return `Happy Birthday, ${first}! 🎉`
  if (ev.type === 'promotion') return `Congrats on your promotion, ${first}! 🎉`
  if (ev.type === 'job_change') return `Congrats on the new role, ${first}! 🎉`
  if (ev.type === 'work_anniversary') return `Happy work anniversary, ${first}! 🎉`
  return `Congratulations, ${first}! 🎉`
}
