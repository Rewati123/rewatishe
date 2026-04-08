"use client"

import { useState } from "react"
import { Link, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { buildUrl } from "@/lib/utils/url-utils"

export default function CopyProfileLink({ 
  fullName, 
  className = "" 
}) {
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleCopyLink = async () => {
    if (!fullName || fullName.trim() === "") {
      toast({
        title: "Error",
        description: "User name is not available.",
        variant: "destructive"
      })
      return
    }

    // Convert fullName to URL-friendly format
    const profileSlug = fullName
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
    
    const profileUrl = buildUrl(`/profile/${profileSlug}`)
    
    try {
      await navigator.clipboard.writeText(profileUrl)
      setCopied(true)
      toast({
        title: "Profile link copied!",
        description: "The profile link has been copied to your clipboard."
      })
      
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy the profile link. Please try again.",
        variant: "destructive"
      })
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCopyLink}
      disabled={!fullName}
      className={`flex items-center space-x-2 ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-green-600" />
          <span>Copied!</span>
        </>
      ) : (
        <>
          <Link className="w-4 h-4" />
          <span>Copy profile link</span>
        </>
      )}
    </Button>
  )
}