'use client'

import  GoBackHeader  from './GoBackHeader'
import { Button } from '@/components/ui/button'
import { UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'


const MyNetworkHeader = () => {
  const router = useRouter()

  const customActions = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => router.push('/network/suggestions')}
      className="gap-2"
    >
      <UserPlus className="w-4 h-4" />
      Find People
    </Button>
  )

  return (
    <>
      <GoBackHeader
        title="My Network"
        subtitle="Manage your professional connections"
        customActions={customActions}
      />

    </>
  )
}

export default MyNetworkHeader
