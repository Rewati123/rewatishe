"use client"

import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function AuthButton({ 
  children, 
  loading = false, 
  disabled = false, 
  className,
  ...props 
}) {
  return (
    <Button
      disabled={loading || disabled}
      className={cn(
        "bg-pink-600 hover:bg-pink-700 text-white",
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </Button>
  )
}