'use client'

import { Button } from '@/components/ui/button'
import { Search, UserPlus, Bell } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import GlobalSearchBar from '@/components/search/GlobalSearchBar'


const NetworkHeader = () => {
  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-8 w-8">
            <AvatarImage src="/placeholder-avatar.jpg" />
            <AvatarFallback>U</AvatarFallback>
          </Avatar>
          <h1 className="text-lg font-semibold">My Network</h1>
        </div>

        <div className="flex-1 mx-3 hidden md:block">
          <GlobalSearchBar compact placeholder="Search people, shops, posts..." showDropdownOnEmpty={false} />
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <UserPlus className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Bell className="h-4 w-4" />
          </Button>
        </div>
      </div>
      

    </header>
  )
}

export default NetworkHeader
