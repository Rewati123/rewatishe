"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function FloatingActionButton({ onPostCreated, onClick }) {
  return (
    <Button
      onClick={onClick || onPostCreated}
      className="fixed bottom-20 right-4 z-50 h-14 w-14 rounded-full bg-pink-600 hover:bg-pink-700 shadow-lg md:hidden"
      size="icon"
    >
      <Plus className="h-6 w-6" />
    </Button>
  )
}