import { useState} from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
const Schedulemodel = ({ open, onClose, onSave, initialValue }) => {
    const [date, setDate] = useState(initialValue ? initialValue.toISOString().split("T")[0] : "")
  const [time, setTime] = useState(initialValue ? initialValue.toTimeString().slice(0,5) : "")

  const handleNext = () => {
    if (date && time) {
      const dt = new Date(`${date}T${time}:00`)
      onSave(dt)
      onClose()
    }
  }
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule post</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Time</Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="flex justify-between mt-4">
            <Button variant="outline" onClick={onClose}>Back</Button>
            <Button onClick={handleNext}>Next</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default Schedulemodel


