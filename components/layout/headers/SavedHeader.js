'use client'

import { Button } from '@/components/ui/button'
import { Search, Filter, FolderOpen } from 'lucide-react'
import GoBackHeader from './GoBackHeader'
import { useRouter } from 'next/navigation'


const SavedHeader = () => {
  const router = useRouter()

  const customActions = (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Search className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Filter className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/saved/collections')}
        className="gap-2"
      >
        <FolderOpen className="w-4 h-4" />
        Collections
      </Button>
    </div>
  )

  return (
    <>
      <GoBackHeader
        title="Saved Items"
        subtitle="Your bookmarked posts and content"
        customActions={customActions}
        showShare={false}
      />

    </>
  )
}

export default SavedHeader
