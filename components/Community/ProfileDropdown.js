"use client"
import { User, Settings, LogOut, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import useAuthStore from "@/stores/authStore"

export default function ProfileDropdown() {
  const router = useRouter()
  const { 
    isAuthenticated, 
    user, 
    profile, 
    signOut, 
    isLoading 
  } = useAuthStore()

  const handleSignOut = async () => {
    await signOut()
    router.push("/")
  }

  // Create SEO-friendly profile URL
  const getProfileUrl = () => {
    if (!profile) return "/community/profile"
  
    const cleanName = profile.full_name
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') // Replace special characters with hyphens
      .replace(/(^-|-$)/g, '') // Remove leading/trailing hyphens
      || 'user'
  
    return `/community/profile/${cleanName}-${profile.id}`
  }
  

  if (!isAuthenticated || isLoading) {
    return (
      <Button variant="ghost" size="sm" className="gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} />
            <AvatarFallback>
              {profile?.full_name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <span className="hidden md:inline text-xs">
            {profile?.full_name?.split(" ")[0] || "Me"}
          </span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} />
                <AvatarFallback>
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{profile?.full_name || "User"}</p>
                <p className="text-sm text-gray-500">
                  {profile?.headline }
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full text-sm"
              onClick={() => router.push(getProfileUrl())}
            >
              View Profile
            </Button>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(getProfileUrl())}>
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/settings")}>
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}