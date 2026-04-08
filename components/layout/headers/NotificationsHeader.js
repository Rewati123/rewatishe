'use client'

import { Button } from '@/components/ui/button'
import { Settings, Filter, CheckCheck } from 'lucide-react'
import GoBackHeader from './GoBackHeader'
import { useRouter } from 'next/navigation'


const NotificationsHeader = () => {
  const router = useRouter()

  const customActions = (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Filter className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <CheckCheck className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => router.push('/settings/notifications')}
      >
        <Settings className="h-4 w-4" />
      </Button>
    </div>
  )

  return (
    <>
      <GoBackHeader
        title="Notifications"
        subtitle="Stay updated with your activity"
        customActions={customActions}
        showShare={false}
      />

    </>
  )
}

export default NotificationsHeader
