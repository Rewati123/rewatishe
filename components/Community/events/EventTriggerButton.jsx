"use client"

import { useState } from "react"
import { Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import SHEconomyEventModal from "./SHEconomyEventModal"

export default function EventTriggerButton({ onEventCreated, className = "", ...props }) {
  const [showEventModal, setShowEventModal] = useState(false)

  const handleEventCreated = (eventData) => {
    if (onEventCreated) {
      onEventCreated(eventData)
    }
    setShowEventModal(false)
  }

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setShowEventModal(true)}
        className={`flex items-center space-x-2 text-orange-600 hover:bg-orange-50 ${className}`}
        {...props}
      >
        <Calendar className="w-5 h-5" />
        <span>Event</span>
      </Button>

      <SHEconomyEventModal
        isOpen={showEventModal}
        onClose={() => setShowEventModal(false)}
        onEventCreated={handleEventCreated}
      />
    </>
  )
}
